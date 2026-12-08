import type { ConnectorCompany, TallyOutboxItem, TallyOutboxResult } from '@cz/contracts';
import type { ApiClient } from './api-client.js';
import { type ConnectorConfig, home } from './config.ts';
import { validateVoucherMasters } from './preflight.ts';
import { DEFAULT_ITEM_LABELS, type ItemLabels, readLabelled, ShapeStore } from './item-labels.ts';
import {
  alterIdOf,
  invoiceDeliveryNoteRefs,
  isoDate,
  type MasterType,
  masterIdentity,
  numberOf,
  periodSlices,
  stockHsnByName,
  type TallyClient,
  toDeliveryNote,
  toInvoice,
  toLedger,
  toReceipt,
  toSalesOrder,
  toStock,
  toStockCategory,
  toStockGroup,
  toStockMaster,
  type VoucherKind,
} from './tally-client.ts';
import { deliveryNoteCancelXml, deliveryNoteXml, ledgerXml, type MasterAction, missingLedgers, receiptXml, salesOrderCancelXml, salesOrderXml, setEduMode, simpleLedgerXml, stockCategoryXml, stockGroupXml, stockItemXml, unitXml } from './tally-xml.ts';
import { text, type XmlNode } from './xml.ts';

export type Log = (message: string) => void;

const PUSH_BATCH = 50;
// How each company's Tally stores the Sort No. and Dimension, learnt on a read and used on a write.
const shapes = ShapeStore.in(home);
// A run writes at most this many batches, so changes made faster than Tally takes them never keep it going for ever.
const PUSH_ROUNDS = 20;
const TALLY_UNITS = [
  ['Mtr', 'Metre'],
  ['Kgs', 'Kilograms'],
  ['Pcs', 'Pieces'],
  ['PAIR', 'Pairs'],
  ['Bdl', 'Bundles'],
] as const;

const chunks = <T>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
const messageOf = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

// A voucher kind's generation: bumping it gives the kind a new key, which starts a window back at the company's books, so
// every voucher of that kind is read once more. Generation 3 of Sales Orders read the Order No. and tax rows; 4, and 2 of
// invoices and receipts, read again what a check-in's watch moved the shared cursor past before the watch had its own.
// The platform's sweep names the same keys (VOUCHER_KEYS in the API's tally.service.ts).
const READ_GENERATION: Record<string, number> = { sales_order: 4, sales: 2, receipt: 2, ledger: 3 };
const cursorKey = (company: ConnectorCompany, kind: string) => {
  const gen = READ_GENERATION[kind] ? `@${READ_GENERATION[kind]}` : '';
  return `${company.tallyName}:${kind}${gen}`;
};
// A check-in's watch reads only recent dates, so it keeps its own cursor: moving the full sync's past an old-dated voucher
// edited earlier would hide that edit from the full sync for good.
const watchKey = (company: ConnectorCompany, kind: string) => `${cursorKey(company, kind)}#watch`;

// Nothing is known about a kind's vouchers yet, so its first read reaches back to the company's first day rather than the platform's first order.
// That is how a company with years of bookkeeping behind it brings its old orders, invoices and payments onto the platform in one pass.
const BACKFILL_KEY = 'dn_sales_ledger_backfill_1264';

const toListLedger = (node: XmlNode) => {
  const ledger = toLedger(node);
  return {
    ...ledger,
    deliveryPlace: ledger.deliveryPlace ?? '',
    transportName: ledger.transportName ?? '',
  };
};

const normKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

function buildDnToOrderMap(salesNodes: XmlNode[], config: ConnectorConfig): Map<string, string> {
  const map = new Map<string, string>();
  for (const node of salesNodes) {
    try {
      const inv = toInvoice(node, config);
      if (inv.isProforma || !inv.orderRef || !inv.party) continue;
      for (const dnRef of invoiceDeliveryNoteRefs(node)) {
        const key = `${normKey(inv.party)}|${normKey(dnRef)}`;
        if (!map.has(key)) map.set(key, inv.orderRef);
      }
    } catch {
      // Unreadable invoice skipped for cross-link lookup; main post loop reports it.
    }
  }
  return map;
}

const mapDeliveryNoteWithSalesLink = (dnToOrderRef: Map<string, string>, config: ConnectorConfig) => (node: XmlNode) => {
  const dn = toDeliveryNote(node, config);
  if (dn.orderRef) return dn;
  const key = `${normKey(dn.party)}|${normKey(dn.number)}`;
  return { ...dn, orderRef: dnToOrderRef.get(key) ?? '' };
};

async function sinceFor(tally: TallyClient, company: ConnectorCompany, kind: string, fromBooks = false) {
  if (!fromBooks && company.cursors[cursorKey(company, kind)]) return company.since;
  const books = await tally.booksFrom().catch(() => '');
  const booksSince = /^\d{8}$/.test(books) ? `${books.slice(0, 4)}-${books.slice(4, 6)}-${books.slice(6, 8)}` : '';
  return booksSince && booksSince < company.since ? booksSince : company.since;
}

// A check-in only wants the recent slices; the scheduled sync sweeps every year from its own cursor, which is what catches an old voucher edited today.
const RECENT_SLICES = 2;

// Vouchers of one kind, read a date slice at a time so a company's whole history never arrives as one enormous answer.
function streamVouchers<T>(
  api: ApiClient,
  tally: TallyClient,
  company: ConnectorCompany,
  runId: string,
  kind: VoucherKind,
  afterAlterId: number,
  since: string,
  read: (v: XmlNode) => T,
  send: (batch: T[]) => Promise<unknown>,
  log: Log,
  size = 25,
): Promise<{ count: number; alterIds: number[]; failedAlterIds: number[] }> {
  let count = 0;
  const alterIds: number[] = [];
  const failedAlterIds: number[] = [];
  return tally
    .eachVoucherSlice(
      kind,
      afterAlterId,
      since,
      {
        onSlice: (from, index, total) => {
          if (total > 1) log(`${company.tallyName}: reading ${kind} from ${from} (${index + 1} of ${total})`);
        },
      },
      async (nodes) => {
        count += nodes.length;
        for (const n of nodes) {
          const aid = alterIdOf(n);
          if (aid > 0) alterIds.push(aid);
        }
        const res = await post(api, runId, nodes, read, send, log, size);
        failedAlterIds.push(...res.failedAlterIds);
      },
    )
    .then(() => ({ count, alterIds, failedAlterIds }));
}

function readVouchers(tally: TallyClient, company: ConnectorCompany, log: Log, kind: VoucherKind, afterAlterId: number, since: string, maxSlices?: number) {
  return tally.vouchers(kind, afterAlterId, since, {
    maxSlices,
    onSlice: (from, index, total) => {
      if (total > 1) log(`${company.tallyName}: reading ${kind} from ${from} (${index + 1} of ${total})`);
    },
  });
}

// A collection read only returns the fields it names, and a customised Tally names its Sort No., Dimension and Re-order Level
// its own way, so they are read from Tally's masters export by the label its screen shows. A Tally that refuses the export still syncs.
async function readItemLabels(tally: TallyClient, company: ConnectorCompany, labels: ItemLabels, log: Log) {
  try {
    const found = readLabelled(await tally.stockMastersXml(), labels);
    shapes.set(company.tallyName, { ...found.shapes, ...(found.price ? { price: found.price } : {}) });
    const kept = Object.keys(found.shapes);
    const fieldNote = kept.length ? `Tally keeps ${kept.join(' and ')} as its own fields` : 'no labelled Sort No., Dimension or Re-order Level field in this Tally';
    const priceNote = found.price ? `rates in ${Object.keys(found.price).join(' and ')}` : 'no price list in these masters';
    log(`${company.tallyName}: ${fieldNote} (${found.seen.items} items in the masters export, ${priceNote})`);
    return found;
  } catch (error_) {
    log(`${company.tallyName}: couldn't read the item masters export (${messageOf(error_)}); Sort No. and Dimension stay as last read`);
    return undefined;
  }
}

// An item as the platform takes it: what the collection read, with the labelled fields found in the masters export and the
// rates it holds — a collection read usually leaves the price lists out.
const withLabels = (labelled: Awaited<ReturnType<typeof readItemLabels>>, itemFields: readonly string[]) => (item: XmlNode) => {
  const master = toStockMaster(item, itemFields);
  const key = `guid:${master.guid}`;
  const found = labelled?.byKey.get(key) ?? labelled?.byKey.get(`name:${master.name.toLowerCase()}`);
  const prices = labelled?.prices.get(key) ?? labelled?.prices.get(`name:${master.name.toLowerCase()}`);
  return {
    ...master,
    sortNo: found?.sortNo?.slice(0, 120) || master.sortNo,
    width: found?.width?.slice(0, 40) || master.width,
    reorder: found?.reorder?.slice(0, 60) || master.reorder,
    prices: master.prices.length ? master.prices : (prices ?? []),
  };
};

// Every invoice and receipt Tally still holds, a year of the books at a time, so the platform learns which were deleted there.
// A Tally that can't list them leaves the pull a success: the next full sync lists them again.
async function reportPresent(api: ApiClient, tally: TallyClient, company: ConnectorCompany, runId: string, log: Log) {
  try {
    const books = await tally.booksFrom().catch(() => '');
    const since = /^\d{8}$/.test(books) ? `${books.slice(0, 4)}-${books.slice(4, 6)}-${books.slice(6, 8)}` : company.since;
    const tasks = (['sales', 'receipt', 'sales_order', 'delivery_note'] as const).flatMap((kind) =>
      periodSlices(since).map((slice) => ({ kind, slice })),
    );
    await tasks.reduce(
      (chain, { kind, slice }) =>
        chain.then(async () => {
          const guids = await tally.voucherGuids(kind, slice.from, slice.to);
          await api.present({ runId, kind, from: slice.from, to: slice.to.toISOString().slice(0, 10), guids });
        }),
      Promise.resolve(),
    );
  } catch (error_) {
    log(`${company.tallyName}: couldn't list Tally's invoices and receipts to spot deleted ones (${messageOf(error_)})`);
  }
}

// One pull of a company: masters first so vouchers find their parties and items, then Sales Orders, the invoices that bill them and the receipts that settle those.
export async function pullOnce(
  api: ApiClient,
  tally: TallyClient,
  config: ConnectorConfig,
  company: ConnectorCompany,
  trigger: 'auto' | 'manual',
  log: Log,
  options: { itemFields?: readonly string[]; itemLabels?: ItemLabels } = {},
) {
  const itemFields = options.itemFields ?? [];
  const itemLabels = options.itemLabels ?? DEFAULT_ITEM_LABELS;
  let id: string;
  try {
    ({ id } = await api.startRun({ companyId: company.id, direction: 'pull', type: 'Full sync', trigger, commandId: company.commandId }));
  } catch (error_) {
    if (/already in progress/i.test(messageOf(error_))) {
      log(`${company.tallyName}: sync already in progress — skipping`);
      return true;
    }
    throw error_;
  }
  const cursors: Record<string, number> = {};
  // Cursors are kept per company name, so a company read for the first time starts from the beginning.
  const cursor = (kind: string) => company.cursors[cursorKey(company, kind)] ?? 0;
  const advanceIds = (kind: string, alterIds: number[], failedAlterIds: number[] = []) => {
    const validFails = failedAlterIds.filter((id) => id > 0);
    const minFail = validFails.length ? Math.min(...validFails) : Infinity;
    const safeIds = alterIds.filter((id) => id > 0 && id < minFail);
    cursors[cursorKey(company, kind)] = Math.max(cursor(kind), ...safeIds);
  };
  const advance = (kind: string, nodes: XmlNode[], failedAlterIds: number[] = []) =>
    advanceIds(kind, nodes.map(alterIdOf), failedAlterIds);
  const backfillKey = cursorKey(company, BACKFILL_KEY);
  const needsBackfill = !company.cursors[backfillKey];
  try {
    if (!(await tally.reachable())) throw new Error(`Tally didn't answer at ${tally.url}; is TallyPrime open with its server on?`);
    const isEdu = await tally.isEducationalMode();
    setEduMode(isEdu);
    if (isEdu) log(`${company.tallyName}: Tally is running in Educational Mode; voucher dates coerced to 1st of month`);

    await api.progress(id, { step: 'Reading stock groups, categories and party ledgers…', pct: 10 });
    let groups = await tally.stockGroups(cursor('stockgroup'));
    const groupCount = groups.length;
    const groupRes = await post(api, id, groups, toStockGroup, (batch) => api.stockGroups(id, batch), log, 500);
    advance('stockgroup', groups, groupRes.failedAlterIds);
    groups = [];
    // Read before the items, so a stock item's category finds its master in the same pull.
    let categories = await tally.stockCategories(cursor('stockcategory'));
    const categoryCount = categories.length;
    const catRes = await post(api, id, categories, toStockCategory, (batch) => api.stockCategories(id, batch), log, 500);
    advance('stockcategory', categories, catRes.failedAlterIds);
    categories = [];
    let ledgers = await tally.ledgers(needsBackfill ? 0 : cursor('ledger'));
    const ledgerCount = ledgers.length;
    const ledgerRes = await post(api, id, ledgers, toListLedger, (batch) => api.ledgers(id, batch), log, 500);
    advance('ledger', ledgers, ledgerRes.failedAlterIds);
    ledgers = [];

    await api.progress(id, { step: 'Reading stock items…', pct: 30 });
    let items = await tally.stockItems(itemFields);
    const stockHsn = stockHsnByName(items);
    const closing = items.map(toStock).filter((item) => item.names.length);
    let changed = items.filter((item) => alterIdOf(item) > cursor('stockitem'));
    items = [];
    const changedCount = changed.length;
    const labelled = changedCount ? await readItemLabels(tally, company, itemLabels, log) : undefined;
    const itemRes = await post(api, id, changed, withLabels(labelled, itemFields), (batch) => api.stockItems(id, batch), log, 500);
    advance('stockitem', changed, itemRes.failedAlterIds);
    changed = [];

    // The sales and bank ledgers, agent sub-groups, and what the item masters export carried.
    await api.lists({
      runId: id,
      salesLedgers: await tally.salesLedgers(),
      bankLedgers: await tally.bankLedgers(),
      agentGroups: await tally.agentGroups(),
      itemFieldsSeen: labelled?.seen,
    });

    // Orders first: on a company's first pass an invoice has to find the order it bills, and both are in this one pull.
    await api.progress(id, { step: 'Pulling Sales Orders from Tally…', pct: 50 });
    const soRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      'sales_order',
      needsBackfill ? 0 : cursor('sales_order'),
      await sinceFor(tally, company, 'sales_order', needsBackfill),
      (v) => toSalesOrder(v, config),
      (batch) => api.salesOrders(id, batch),
      log,
    );
    advanceIds('sales_order', soRes.alterIds, soRes.failedAlterIds);

    await api.progress(id, { step: 'Pulling delivery notes & GST invoices…', pct: 55 });
    const dnLinks = new Map<string, string>();
    const salesEntries: { payload: ReturnType<typeof toInvoice>; alterId: number }[] = [];
    const salesAlterIds: number[] = [];
    const salesFailedAlterIds: number[] = [];
    const salesReadErrors: { name: string; message: string }[] = [];
    await tally.eachVoucherSlice(
      'sales',
      needsBackfill ? 0 : cursor('sales'),
      await sinceFor(tally, company, 'sales', needsBackfill),
      {
        onSlice: (from, index, total) => {
          if (total > 1) log(`${company.tallyName}: reading sales from ${from} (${index + 1} of ${total})`);
        },
      },
      async (nodes) => {
        for (const node of nodes) {
          const aid = alterIdOf(node);
          if (aid > 0) salesAlterIds.push(aid);
          try {
            const inv = toInvoice(node, config, stockHsn);
            if (!inv.isProforma && inv.orderRef && inv.party) {
              for (const dnRef of invoiceDeliveryNoteRefs(node)) {
                const key = `${normKey(inv.party)}|${normKey(dnRef)}`;
                if (!dnLinks.has(key)) dnLinks.set(key, inv.orderRef);
              }
            }
            salesEntries.push({ payload: inv, alterId: aid });
          } catch (error_) {
            const message = `Couldn't read ${numberOf(node) === 'Voucher' ? (node.attrs.NAME ?? 'a record') : numberOf(node)}: ${messageOf(error_)}`;
            log(message);
            salesReadErrors.push({ name: node.attrs.NAME ?? numberOf(node), message });
            if (aid > 0) salesFailedAlterIds.push(aid);
          }
        }
      },
    );
    await salesReadErrors.reduce<Promise<void>>(
      (chain, failure) => chain.then(async () => { await api.error(id, failure.name, failure.message); }),
      Promise.resolve(),
    );

    const dnRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      'delivery_note',
      needsBackfill ? 0 : cursor('delivery_note'),
      await sinceFor(tally, company, 'delivery_note', needsBackfill),
      mapDeliveryNoteWithSalesLink(dnLinks, config),
      (batch) => api.deliveryNotes(id, batch),
      log,
      25,
    );
    advanceIds('delivery_note', dnRes.alterIds, dnRes.failedAlterIds);

    const salesCount = salesEntries.length;
    await api.progress(id, { step: 'Pulling GST invoices…', pct: 60 });
    await chunks(salesEntries, 25).reduce<Promise<void>>(
      (chain, batch) => chain.then(async () => { await sendResilient(api, id, batch, (items) => api.invoices(id, items), log, salesFailedAlterIds); }),
      Promise.resolve(),
    );
    salesEntries.length = 0;
    dnLinks.clear();
    advanceIds('sales', salesAlterIds, salesFailedAlterIds);
    if (needsBackfill) {
      cursors[watchKey(company, 'sales_order')] = Math.max(cursors[cursorKey(company, 'sales_order')] ?? cursor('sales_order'), company.cursors[watchKey(company, 'sales_order')] ?? 0);
      cursors[watchKey(company, 'delivery_note')] = cursors[cursorKey(company, 'delivery_note')] ?? cursor('delivery_note');
      cursors[watchKey(company, 'sales')] = cursors[cursorKey(company, 'sales')] ?? cursor('sales');
      cursors[backfillKey] = 1;
    }

    await api.progress(id, { step: 'Pulling receipts and ledger balances…', pct: 70 });
    const receiptRes = await streamVouchers(
      api,
      tally,
      company,
      id,
      'receipt',
      cursor('receipt'),
      await sinceFor(tally, company, 'receipt'),
      toReceipt,
      (batch) => api.receipts(id, batch),
      log,
    );
    advanceIds('receipt', receiptRes.alterIds, receiptRes.failedAlterIds);

    await reportPresent(api, tally, company, id, log);

    await api.progress(id, { step: 'Updating stock items…', pct: 85 });
    await chunks(closing, 1000).reduce(
      (chain, batch) => chain.then(() => api.stock(id, batch)),
      Promise.resolve<unknown>(undefined),
    );

    await api.finish(id, { status: 'Success', error: '', cursors });
    log(`${company.tallyName}: read ${groupCount} stock groups, ${categoryCount} stock categories, ${ledgerCount} parties, ${changedCount} changed stock items, ${soRes.count} sales orders, ${salesCount} sales and ${receiptRes.count} receipt vouchers`);
    return true;
  } catch (error_) {
    log(`${company.tallyName}: sync failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return false;
  }
}

// What a check-in's look at Tally found: nothing new, changes it passed on, or a failure to report.
export type Watch = 'quiet' | 'changed' | 'failed';

// After deploying a fix that changes voucher extraction (e.g. NATIVEMETHOD=*), sweep all delivery notes and invoices from Tally's books
// right away on check-in instead of waiting up to 30 minutes for the next Full sync.
export async function backfillDeliveryNotesAndSalesIfNeeded(
  api: ApiClient,
  tally: TallyClient,
  config: ConnectorConfig,
  company: ConnectorCompany,
  log: Log,
): Promise<Watch> {
  const backfillKey = cursorKey(company, BACKFILL_KEY);
  if (company.cursors[backfillKey]) return 'quiet';
  if (!(await tally.reachable())) return 'quiet';
  const cursor = (kind: string) => company.cursors[cursorKey(company, kind)] ?? 0;
  const { id } = await api.startRun({ companyId: company.id, direction: 'pull', type: 'Delivery note & invoice backfill', trigger: 'auto', commandId: null });
  try {
    // company.since starts >=30 days before the earliest order (and at least last FY start), keeping check-in backfill fast while covering all platform orders.
    // Read party ledgers and Sales Orders from alterId 0 first so DNs and Sales match renamed parties and unlinked Sales Orders.
    const ledgers = await tally.ledgers(0);
    const ledgerRes = await post(api, id, ledgers, toListLedger, (batch) => api.ledgers(id, batch), log, 500);

    const since = company.since;
    const salesOrders = await readVouchers(tally, company, log, 'sales_order', 0, since);
    const soRes = await post(api, id, salesOrders, (v) => toSalesOrder(v, config), (batch) => api.salesOrders(id, batch), log, 25);

    const deliveryNotes = await readVouchers(tally, company, log, 'delivery_note', 0, since);
    const sales = await readVouchers(tally, company, log, 'sales', 0, since);
    const stockHsn = sales.length ? stockHsnByName(await tally.stockItems([])) : undefined;
    const dnLinks = buildDnToOrderMap(sales, config);

    const dnRes = await post(api, id, deliveryNotes, mapDeliveryNoteWithSalesLink(dnLinks, config), (batch) => api.deliveryNotes(id, batch), log, 25);
    const salesRes = await post(api, id, sales, (v) => toInvoice(v, config, stockHsn), (batch) => api.invoices(id, batch), log, 25);

    const safeMax = (kind: string, nodes: XmlNode[], failed: number[]) => {
      const minFail = failed.length ? Math.min(...failed) : Infinity;
      return Math.max(cursor(kind), ...nodes.map(alterIdOf).filter((aid) => aid > 0 && aid < minFail));
    };
    const dnMax = safeMax('delivery_note', deliveryNotes, dnRes.failedAlterIds);
    const salesMax = safeMax('sales', sales, salesRes.failedAlterIds);
    const soMax = safeMax('sales_order', salesOrders, soRes.failedAlterIds);
    const ledgerMax = safeMax('ledger', ledgers, ledgerRes.failedAlterIds);
    await api.finish(id, {
      status: 'Success',
      error: '',
      cursors: {
        [cursorKey(company, 'ledger')]: ledgerMax,
        [cursorKey(company, 'sales_order')]: soMax,
        [watchKey(company, 'sales_order')]: Math.max(soMax, company.cursors[watchKey(company, 'sales_order')] ?? 0),
        [cursorKey(company, 'delivery_note')]: dnMax,
        [watchKey(company, 'delivery_note')]: Math.max(dnMax, company.cursors[watchKey(company, 'delivery_note')] ?? 0),
        [cursorKey(company, 'sales')]: salesMax,
        [watchKey(company, 'sales')]: Math.max(salesMax, company.cursors[watchKey(company, 'sales')] ?? 0),
        [backfillKey]: 1,
      },
    });
    log(`${company.tallyName}: backfilled ${deliveryNotes.length} delivery note${deliveryNotes.length === 1 ? '' : 's'} and ${sales.length} invoice${sales.length === 1 ? '' : 's'} from Tally`);
    return 'changed';
  } catch (error_) {
    log(`${company.tallyName}: backfill failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return 'failed';
  }
}

const WATCHED = {
  sales_order: { label: 'Sales Order', type: 'Sales order watch' },
  delivery_note: { label: 'delivery note', type: 'Delivery note watch' },
  sales: { label: 'invoice', type: 'Invoice watch' },
  receipt: { label: 'receipt', type: 'Receipt watch' },
} as const;

// Between full syncs, vouchers changed in Tally reach the platform within a check-in: only the recent date slices are asked,
// for vouchers altered since the last read, which is nothing at all on most check-ins.
export async function watchVouchers(api: ApiClient, tally: TallyClient, config: ConnectorConfig, company: ConnectorCompany, log: Log, kind: VoucherKind): Promise<Watch> {
  const full = company.cursors[cursorKey(company, kind)] ?? 0;
  // A kind not read yet is left to the full sync, which reaches back to the books' first day.
  if (!full || !(await tally.reachable())) return 'quiet';
  const key = watchKey(company, kind);
  const cursor = Math.max(full, company.cursors[key] ?? 0);
  const { label, type } = WATCHED[kind];
  let found: XmlNode[];
  try {
    found = await readVouchers(tally, company, log, kind, cursor, company.since, RECENT_SLICES);
  } catch (error_) {
    log(`${company.tallyName}: ${label} check failed: ${messageOf(error_)}`);
    return 'failed';
  }
  if (!found.length) return 'quiet';
  const { id } = await api.startRun({ companyId: company.id, direction: 'pull', type, trigger: 'auto', commandId: null });
  try {
    let postRes: { failedAlterIds: number[] } = { failedAlterIds: [] };
    if (kind === 'sales_order') postRes = await post(api, id, found, (v) => toSalesOrder(v, config), (batch) => api.salesOrders(id, batch), log);
    else if (kind === 'delivery_note') {
      const dns = found.map((v) => toDeliveryNote(v, config));
      let mapper = (v: XmlNode) => toDeliveryNote(v, config);
      if (dns.some((dn) => !dn.orderRef)) {
        const recentSales = await readVouchers(tally, company, log, 'sales', 0, company.since, RECENT_SLICES).catch(() => []);
        const dnLinks = buildDnToOrderMap(recentSales, config);
        if (dnLinks.size) mapper = mapDeliveryNoteWithSalesLink(dnLinks, config);
      }
      postRes = await post(api, id, found, mapper, (batch) => api.deliveryNotes(id, batch), log);
    } else if (kind === 'sales') {
      const stockHsn = found.length ? stockHsnByName(await tally.stockItems([]).catch(() => [])) : undefined;
      postRes = await post(api, id, found, (v) => toInvoice(v, config, stockHsn), (batch) => api.invoices(id, batch), log);
    }
    else postRes = await post(api, id, found, toReceipt, (batch) => api.receipts(id, batch), log);
    const minFail = postRes.failedAlterIds.length ? Math.min(...postRes.failedAlterIds) : Infinity;
    const nextWatchCursor = Math.max(cursor, ...found.map(alterIdOf).filter((aid) => aid > 0 && aid < minFail));
    await api.finish(id, { status: 'Success', error: '', cursors: { [key]: nextWatchCursor } });
    log(`${company.tallyName}: ${found.length} ${label} change${found.length === 1 ? '' : 's'} from Tally`);
    return 'changed';
  } catch (error_) {
    log(`${company.tallyName}: ${label} check failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return 'failed';
  }
}

// Between full syncs, an item edited in Tally reaches the platform within a check-in: a small read asks only for items altered
// since the last one, and only when there are some is the masters export read for their Sort No. and Dimension. A company
// whose items haven't been read yet (a zero cursor) is left to its full sync, so a check-in never reads the whole catalogue.
export async function watchItems(
  api: ApiClient,
  tally: TallyClient,
  company: ConnectorCompany,
  log: Log,
  itemFields: readonly string[] = [],
  itemLabels: ItemLabels = DEFAULT_ITEM_LABELS,
): Promise<Watch> {
  const key = cursorKey(company, 'stockitem');
  const cursor = company.cursors[key] ?? 0;
  if (!cursor || !(await tally.reachable())) return 'quiet';
  let changed: XmlNode[];
  try {
    changed = await tally.changedStockItems(cursor, itemFields);
  } catch (error_) {
    log(`${company.tallyName}: stock item check failed: ${messageOf(error_)}`);
    return 'failed';
  }
  if (!changed.length) return 'quiet';
  const { id } = await api.startRun({ companyId: company.id, direction: 'pull', type: 'Stock item watch', trigger: 'auto', commandId: null });
  try {
    const labelled = await readItemLabels(tally, company, itemLabels, log);
    await post(api, id, changed, withLabels(labelled, itemFields), (batch) => api.stockItems(id, batch), log, 500);
    await api.finish(id, { status: 'Success', error: '', cursors: { [key]: Math.max(cursor, ...changed.map(alterIdOf)) } });
    log(`${company.tallyName}: ${changed.length} stock item change${changed.length === 1 ? '' : 's'} from Tally`);
    return 'changed';
  } catch (error_) {
    log(`${company.tallyName}: stock item check failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return 'failed';
  }
}

// A party edited in Tally reaches the platform within a check-in too: ledgers carry no date, so the full sync's cursor is safe
// to share — both read every party altered past it.
export async function watchLedgers(api: ApiClient, tally: TallyClient, company: ConnectorCompany, log: Log): Promise<Watch> {
  const key = cursorKey(company, 'ledger');
  const cursor = company.cursors[key] ?? 0;
  if (!cursor || !(await tally.reachable())) return 'quiet';
  let changed: XmlNode[];
  try {
    changed = await tally.ledgers(cursor);
  } catch (error_) {
    log(`${company.tallyName}: party check failed: ${messageOf(error_)}`);
    return 'failed';
  }
  if (!changed.length) return 'quiet';
  const { id } = await api.startRun({ companyId: company.id, direction: 'pull', type: 'Party watch', trigger: 'auto', commandId: null });
  try {
    await post(api, id, changed, toLedger, (batch) => api.ledgers(id, batch), log, 500);
    await api.finish(id, { status: 'Success', error: '', cursors: { [key]: Math.max(cursor, ...changed.map(alterIdOf)) } });
    log(`${company.tallyName}: ${changed.length} part${changed.length === 1 ? 'y' : 'ies'} changed in Tally`);
    return 'changed';
  } catch (error_) {
    log(`${company.tallyName}: party check failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return 'failed';
  }
}

async function processOutboxItems(
  tally: TallyClient,
  items: TallyOutboxItem[],
  index: number,
  results: TallyOutboxResult[],
  log: Log,
): Promise<void> {
  if (index >= items.length) return;
  const item = items[index];
  const res = await write(tally, item, log).catch((error_: unknown) => refusal(item, messageOf(error_)));
  results.push(res);
  return processOutboxItems(tally, items, index + 1, results, log);
}

async function pushOutboxRound(
  api: ApiClient,
  tally: TallyClient,
  runId: string,
  round: number,
  totals: { written: number; refused: number },
  log: Log,
): Promise<boolean> {
  const { items } = await api.pick(runId, PUSH_BATCH);
  if (!items.length) return true;
  const results: TallyOutboxResult[] = [];
  await processOutboxItems(tally, items, 0, results, log);
  const batch = await api.ack(runId, results);
  totals.written += batch.accepted;
  totals.refused += batch.failed;
  await api.progress(runId, { step: `Writing platform changes into Tally… ${totals.written + totals.refused} done`, pct: Math.min(95, 10 + 5 * (round + 1)) });
  return false;
}

async function runPushRounds(
  api: ApiClient,
  tally: TallyClient,
  runId: string,
  round: number,
  totals: { written: number; refused: number },
  log: Log,
): Promise<void> {
  if (round >= PUSH_ROUNDS) return;
  const done = await pushOutboxRound(api, tally, runId, round, totals, log);
  if (!done) return runPushRounds(api, tally, runId, round + 1, totals, log);
}

// Writes the platform's waiting changes into a company, a batch at a time, each one reported back as written, linked or refused.
export async function pushOnce(api: ApiClient, tally: TallyClient, company: ConnectorCompany, log: Log) {
  const { id } = await api.startRun({ companyId: company.id, direction: 'push', type: 'Changes to Tally', trigger: 'auto', commandId: null });
  try {
    if (!(await tally.reachable())) throw new Error(`Tally didn't answer at ${tally.url}; is TallyPrime open with its server on?`);
    const isEdu = await tally.isEducationalMode();
    setEduMode(isEdu);
    if (isEdu) log(`${company.tallyName}: Tally is running in Educational Mode; voucher dates coerced to 1st of month`);
    const totals = { written: 0, refused: 0 };
    await runPushRounds(api, tally, id, 0, totals, log);
    const { written, refused } = totals;
    await api.finish(id, { status: 'Success', error: '', cursors: {} });
    const refusedNote = refused ? `, ${refused} refused (see the platform's Tally screen)` : '';
    log(`${company.tallyName}: ${written} changes written into Tally${refusedNote}`);
    return true;
  } catch (error_) {
    log(`${company.tallyName}: writing into Tally failed: ${messageOf(error_)}`);
    await api.error(id, 'Connector', messageOf(error_)).catch(() => undefined);
    await api.finish(id, { status: 'Failed', error: messageOf(error_).slice(0, 500), cursors: {} }).catch(() => undefined);
    return false;
  }
}

// Only runs when creating a new StockItem whose unit is not already in Tally (checked case-insensitively across aliases).
async function ensureUnit(tally: TallyClient, unitName: string) {
  const match = TALLY_UNITS.find(([symbol]) => symbol.toLowerCase() === unitName.toLowerCase());
  const [symbol, formal] = match ?? [unitName, unitName];
  if (!symbol) return;
  const existing = await tally.unitNames();
  if (existing.has(symbol.toLowerCase())) return;
  const result = await tally.import('All Masters', [unitXml(symbol, formal)]);
  if (result.errors || result.lineErrors.length) throw new Error(`Tally refused the unit ${symbol}: ${result.lineErrors.join('; ') || 'no reason given'}`);
}

const blank = (item: TallyOutboxItem): TallyOutboxResult => ({
  id: item.id,
  outcome: 'done',
  guid: '',
  masterId: 0,
  alterId: 0,
  name: '',
  number: '',
  message: '',
  ledger: null,
  stockGroup: null,
  stockItem: null,
});
const refusal = (item: TallyOutboxItem, message: string): TallyOutboxResult => ({ ...blank(item), outcome: 'failed', message: message.slice(0, 500) });
const refused = (verb: string, result: { lineErrors: string[] }) => `Tally refused to ${verb}: ${result.lineErrors.join('; ') || 'no reason given'}`;

// A voucher is sent, and while Tally names ledgers the company lacks they are added and it is sent again. Tally names
// one at a time, so a voucher missing both CGST and SGST needs two passes; the cap keeps a refusal that changes nothing from looping.
const MAX_LEDGER_PASSES = 5;
async function importVoucherPass(tally: TallyClient, xml: string, log: Log, pass: number, result: Awaited<ReturnType<TallyClient['import']>>) {
  if (pass >= MAX_LEDGER_PASSES || !(result.errors > 0 || result.lineErrors.length)) return result;
  if (!(await createMissingLedgers(tally, result.lineErrors, xml, log))) return result;
  const next = await tally.import('Vouchers', [xml]);
  return importVoucherPass(tally, xml, log, pass + 1, next);
}

async function importVoucher(tally: TallyClient, xml: string, log: Log) {
  const result = await tally.import('Vouchers', [xml]);
  return importVoucherPass(tally, xml, log, 0, result);
}

async function createSingleMissingLedger(tally: TallyClient, name: string, parent: string, log: Log): Promise<boolean> {
  if (!parent) {
    log(`Tally wants the ledger ${name}, but its name doesn't say which group it belongs to; add it in Tally`);
    return false;
  }
  if (await tally.master('Ledger', { name }).catch(() => undefined)) return false;
  const result = await tally.import('All Masters', [simpleLedgerXml(name, parent)]);
  if (result.errors || result.lineErrors.length) {
    log(`Tally refused the ledger ${name} under ${parent}: ${result.lineErrors.join('; ') || 'no reason given'}`);
    return false;
  }
  log(`Added the ledger ${name} under ${parent}, which the voucher was missing`);
  return true;
}

// Tally's refusal names each missing ledger, so the connector adds it under its usual group. The party is left to the
// platform, which creates it with its GSTIN, and a ledger whose name says nothing about its group is left to the office.
async function createMissingLedgers(tally: TallyClient, lineErrors: string[], xml: string, log: Log) {
  let created = false;
  await missingLedgers(lineErrors, xml).reduce<Promise<void>>(
    (chain, { name, parent }) =>
      chain.then(async () => {
        if (await createSingleMissingLedger(tally, name, parent, log)) created = true;
      }),
    Promise.resolve(),
  );
  return created;
}

const MASTER_TYPE: Record<Exclude<TallyOutboxItem['kind'], 'sales_order' | 'delivery_note' | 'receipt'>, MasterType> = { ledger: 'Ledger', stock_group: 'StockGroup', stock_category: 'StockCategory', stock_item: 'StockItem' };

async function writeDeliveryNote(tally: TallyClient, item: TallyOutboxItem, log: Log): Promise<TallyOutboxResult> {
  const dn = item.deliveryNote!;
  const found = (v: XmlNode) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: dn.ref, number: numberOf(v) });
  const lookup = async () =>
    item.guid ? ((await tally.deliveryNoteByGuid(item.guid).catch(() => undefined)) ?? (await tally.deliveryNote(dn.ref, dn.date, dn.party))) : tally.deliveryNote(dn.ref, dn.date, dn.party);
  const before = await lookup();
  if (item.action === 'cancel') {
    if (!before) return { ...blank(item), name: dn.ref };
    const cancelled = masterIdentity(before);
    const identity = { guid: cancelled.guid, masterId: cancelled.masterId, alterId: cancelled.alterId, number: numberOf(before), date: isoDate(text(before, 'DATE')) || dn.date };
    const result = await tally.import('Vouchers', [deliveryNoteCancelXml(identity)]);
    if (result.errors || result.lineErrors.length) return refusal(item, refused(`cancel the Delivery Note for ${dn.ref}`, result));
    return found(before);
  }
  if (before && item.action === 'create') return found(before);
  const current = before ? masterIdentity(before) : null;
  const identity = current ? { guid: current.guid, masterId: current.masterId, alterId: current.alterId, number: numberOf(before!), date: isoDate(text(before!, 'DATE')) || dn.date } : undefined;
  const pre = await validateVoucherMasters(tally, {
    voucherType: 'Delivery Note',
    ledgers: [dn.party, dn.salesLedger],
    items: dn.lines.map((l) => l.item),
    godown: (dn as { godown?: string }).godown,
    checkGodown: true,
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, deliveryNoteXml({ ...dn, godown: pre.resolvedGodown }, identity ? 'Alter' : 'Create', identity), log);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${identity ? 'alter' : 'raise'} the Delivery Note for ${dn.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the Delivery Note for ${dn.ref} aside as an exception; check its items and Delivery Note voucher type in Tally`);
  const after = await lookup();
  if (!after) return refusal(item, `Tally took the Delivery Note for ${dn.ref} but it couldn't be found by that number; check Tally before pressing Retry`);
  return found(after);
}

async function write(tally: TallyClient, item: TallyOutboxItem, log: Log): Promise<TallyOutboxResult> {
  if (item.kind === 'sales_order') return writeSalesOrder(tally, item, log);
  if (item.kind === 'delivery_note') return writeDeliveryNote(tally, item, log);
  if (item.kind === 'receipt') return writeReceipt(tally, item, log);
  return writeMaster(tally, item, MASTER_TYPE[item.kind]);
}

function masterXml(item: TallyOutboxItem, action: MasterAction, current: string, booksFrom: string, company: string, existingUnit = '') {
  if (item.ledger) return ledgerXml(action, current, item.ledger, booksFrom);
  if (item.stockGroup) return stockGroupXml(action, current, item.stockGroup);
  if (item.stockCategory) return stockCategoryXml(action, current, item.stockCategory);
  const stock = existingUnit && action === 'Alter' ? { ...item.stockItem!, unit: existingUnit } : item.stockItem!;
  return stockItemXml(action, current, stock, shapes.get(company));
}

async function deleteMaster(
  tally: TallyClient,
  item: TallyOutboxItem,
  known: XmlNode | undefined,
  name: string,
  xmlFor: (action: MasterAction, current: string) => string,
): Promise<TallyOutboxResult> {
  if (!known) return { ...blank(item), name };
  const targetName = masterIdentity(known).name;
  const result = await tally.import('All Masters', [xmlFor('Delete', targetName)]);
  return result.errors || result.lineErrors.length
    ? refusal(item, refused(`delete ${targetName}`, result))
    : { ...blank(item), ...masterIdentity(known) };
}

// A master is found by its GUID, else by name: one Tally already has under that name is linked and taken as Tally keeps it.
async function writeMaster(tally: TallyClient, item: TallyOutboxItem, type: MasterType): Promise<TallyOutboxResult> {
  const name = item.ledger?.name ?? item.stockGroup?.name ?? item.stockCategory?.name ?? item.stockItem?.name ?? item.tallyName ?? '';
  const known = item.guid ? await tally.master(type, { guid: item.guid }) : undefined;
  const booksFrom = item.ledger ? await tally.booksFrom() : '';
  const existingUnit = known && type === 'StockItem' ? text(known, 'BASEUNITS') : '';
  const xmlFor = (action: MasterAction, current: string) => masterXml(item, action, current, booksFrom, tally.company, existingUnit);
  if (item.action === 'delete') return deleteMaster(tally, item, known, name, xmlFor);
  if (!known) {
    const existing = await tally.master(type, { name });
    if (existing) return linked(item, existing);
    // Linked before but gone from Tally: someone deleted it there. Tally is the books, so it isn't quietly made again.
    if (item.guid) return refusal(item, `${name} is no longer in Tally (deleted there?); create it again in Tally, or remove it on the platform`);
    if (type === 'StockItem' && item.stockItem?.unit) await ensureUnit(tally, item.stockItem.unit);
  }
  const action = known ? 'Alter' : 'Create';
  const result = await tally.import('All Masters', [xmlFor(action, known ? masterIdentity(known).name : name)]);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${action.toLowerCase()} ${name}`, result));
  const saved = await tally.master(type, known ? { guid: item.guid } : { name });
  if (!saved) return refusal(item, `Tally took ${name} but it couldn't be read back`);
  return { ...blank(item), ...masterIdentity(saved) };
}

function linked(item: TallyOutboxItem, existing: XmlNode): TallyOutboxResult {
  const identity = masterIdentity(existing);
  return {
    ...blank(item),
    ...identity,
    outcome: 'linked',
    ledger: item.kind === 'ledger' ? toLedger(existing) : null,
    stockGroup: item.kind === 'stock_group' ? toStockGroup(existing) : null,
    stockItem: item.kind === 'stock_item' ? toStockMaster(existing) : null,
  };
}

// A Sales Order already raised for the ORD number is reported for a create, or altered for an edit, so a lost answer never makes a second one.
async function writeSalesOrder(tally: TallyClient, item: TallyOutboxItem, log: Log): Promise<TallyOutboxResult> {
  const so = item.salesOrder!;
  const found = (v: XmlNode) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: so.ref, number: numberOf(v) });
  const lookup = async () =>
    item.guid ? ((await tally.salesOrderByGuid(item.guid).catch(() => undefined)) ?? (await tally.salesOrder(so.ref, so.date, so.party))) : tally.salesOrder(so.ref, so.date, so.party);
  const before = await lookup();
  // A rejected order's Sales Order is cancelled in place; one Tally never raised has nothing to cancel.
  if (item.action === 'cancel') {
    if (!before) return { ...blank(item), name: so.ref };
    const cancelled = masterIdentity(before);
    const identity = { guid: cancelled.guid, masterId: cancelled.masterId, alterId: cancelled.alterId, number: numberOf(before), date: isoDate(text(before, 'DATE')) || so.date };
    const result = await tally.import('Vouchers', [salesOrderCancelXml(identity)]);
    if (result.errors || result.lineErrors.length) return refusal(item, refused(`cancel the Sales Order for ${so.ref}`, result));
    return found(before);
  }
  if (before && item.action === 'create') return found(before);
  const current = before ? masterIdentity(before) : null;
  const identity = current ? { guid: current.guid, masterId: current.masterId, alterId: current.alterId, number: numberOf(before!), date: isoDate(text(before!, 'DATE')) || so.date } : undefined;
  const pre = await validateVoucherMasters(tally, {
    voucherType: 'Sales Order',
    ledgers: [so.party, so.cgst > 0 ? so.cgstLedger : '', so.sgst > 0 ? so.sgstLedger : '', (so.igst ?? 0) > 0 ? so.igstLedger : ''],
    items: so.lines.map((l) => l.item),
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, salesOrderXml(so, identity ? 'Alter' : 'Create', identity), log);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`${identity ? 'alter' : 'raise'} the Sales Order for ${so.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the Sales Order for ${so.ref} aside as an exception; check its ledgers, items and the Sales Order voucher type in Tally`);
  const after = await lookup();
  if (!after) return refusal(item, `Tally took the Sales Order for ${so.ref} but it couldn't be found by that number; check Tally before pressing Retry`);
  return found(after);
}

// A payment recorded on the platform becomes a Receipt in Tally. One already posted for the same reference and amount is reported, not posted again.
async function writeReceipt(tally: TallyClient, item: TallyOutboxItem, log: Log): Promise<TallyOutboxResult> {
  const r = item.receipt!;
  const found = (v: XmlNode) => ({ ...blank(item), guid: masterIdentity(v).guid, masterId: masterIdentity(v).masterId, alterId: masterIdentity(v).alterId, name: r.ref, number: numberOf(v) });
  const before = await tally.receiptFor(r.ref, r.date, r.amount);
  if (before) return found(before);
  const pre = await validateVoucherMasters(tally, {
    voucherType: 'Receipt',
    ledgers: [r.party, r.ledger],
  });
  if (!pre.valid) return refusal(item, pre.message);
  const result = await importVoucher(tally, receiptXml(r), log);
  if (result.errors || result.lineErrors.length) return refusal(item, refused(`post the receipt ${r.ref}`, result));
  if (result.exceptions) return refusal(item, `Tally set the receipt ${r.ref} aside as an exception; check the ledgers ${r.party} and ${r.ledger}, and the invoice ${r.invoice}`);
  const after = await tally.receiptFor(r.ref, r.date, r.amount);
  if (!after) return refusal(item, `Tally took the receipt ${r.ref} but it couldn't be found again; check Tally before pressing Retry`);
  return found(after);
}

// A record the connector can't read is reported under its name and skipped; the rest still go, a batch at a time.
// Batches go one after another: a history pull is dozens of them, and all at once overruns the platform's database connections.
async function sendResilient<T>(
  api: ApiClient,
  runId: string,
  batch: { payload: T; alterId: number }[],
  send: (items: T[]) => Promise<unknown>,
  log: Log,
  failedAlterIds: number[],
): Promise<void> {
  try {
    await send(batch.map((entry) => entry.payload));
  } catch (error_) {
    const msg = messageOf(error_);
    if (/this sync run has already finished|not authorized|unauthorized|forbidden/i.test(msg)) {
      throw error_;
    }
    if (batch.length <= 1) {
      const first = batch[0]?.payload as { number?: string } | undefined;
      const ref = first?.number ?? 'voucher';
      const message = `${ref}: ${messageOf(error_)}`;
      log(message);
      await api.error(runId, ref, message).catch(() => undefined);
      if (batch[0]?.alterId) failedAlterIds.push(batch[0].alterId);
      return;
    }
    const mid = Math.ceil(batch.length / 2);
    await sendResilient(api, runId, batch.slice(0, mid), send, log, failedAlterIds);
    await sendResilient(api, runId, batch.slice(mid), send, log, failedAlterIds);
  }
}

async function post<T>(api: ApiClient, runId: string, nodes: XmlNode[], read: (v: XmlNode) => T, send: (batch: T[]) => Promise<unknown>, log: Log, size = 25): Promise<{ failedAlterIds: number[] }> {
  const entries: { payload: T; alterId: number }[] = [];
  const readErrors: { name: string; message: string }[] = [];
  const failedAlterIds: number[] = [];
  for (const node of nodes) {
    const aid = alterIdOf(node);
    try {
      entries.push({ payload: read(node), alterId: aid });
    } catch (error_) {
      const message = `Couldn't read ${numberOf(node) === 'Voucher' ? (node.attrs.NAME ?? 'a record') : numberOf(node)}: ${messageOf(error_)}`;
      log(message);
      readErrors.push({ name: node.attrs.NAME ?? numberOf(node), message });
      if (aid > 0) failedAlterIds.push(aid);
    }
  }
  await readErrors.reduce<Promise<void>>(
    (chain, failure) => chain.then(async () => { await api.error(runId, failure.name, failure.message); }),
    Promise.resolve(),
  );
  await chunks(entries, size).reduce<Promise<void>>(
    (chain, batch) => chain.then(async () => { await sendResilient(api, runId, batch, send, log, failedAlterIds); }),
    Promise.resolve(),
  );
  return { failedAlterIds };
}
