import type { ConnectorBatch, ConnectorPresentInput, TallyDeliveryNoteVoucher, TallyInvoiceVoucher, TallyReceiptVoucher, TallySalesOrderVoucher, TallyStockItem } from '@cz/contracts';
import { evaluateOffers, financialYear, formatBaleDescription, formatOrderRef, INR, isPlaceholderVoucher, istDate, type OrderStatus, orderValue, PACKABLE_STATUSES, PACKING_TYPES, parseOrderNumber, type StockStatus, type TallyErrorKind, tallyTransporter } from '@cz/domain';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, lte, max, min, ne, notInArray, or, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import type { Db, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { companies, customerCompanies, customers, invoices, orderEvents, orderItems, orders, packingSlips, payments, products, proformaOffers, type SlipQuality, tallyErrors, type TallyInvoiceSnapshot, tallyMissingVouchers, tallyOutbox, tallyProformas, tallyRuns, tallySettings, agents, agentCompanies, users } from '../../database/schema/index.js';
import { orderRef } from '../carts/carts.service.js';
import { payStatusFor, restateCopies } from '../invoices/invoice-pricing.js';
import { nextOrderNumber } from '../orders/order-numbers.js';
import { assessOrderClosure, closeOrderInvoices } from '../orders/order-packing.js';
import { orderLabel, orderNoOf } from '../orders/order-ref.js';
import { slipRef } from '../orders/orders.repository.js';
import { salesOrderFields } from './sales-order-fields.js';

// A voucher the platform can't take as it stands; it goes to the error log instead.
export class Rejected extends Error {}

export type SyncActor = { name: string; role: string; companyId?: string | null };
type OrderRow = typeof orders.$inferSelect;
// Enough of an invoice to attach it: a Tally voucher, or one typed in from its PDF.
export type InvoiceData = Omit<TallyInvoiceVoucher, 'guid' | 'party' | 'cancelled' | 'lines'> & {
  guid: string | null;
  pdfPath?: string | null;
  party?: string;
  lines?: TallyInvoiceVoucher['lines'];
};

function buildTallyInvoiceSnapshot(data: InvoiceData, existing?: TallyInvoiceSnapshot | null): TallyInvoiceSnapshot | null {
  // When a full Tally voucher payload arrives (voucherType present), replace the snapshot instead of keeping stale fields.
  const next: TallyInvoiceSnapshot = {
    ...(data.voucherType ? {} : existing ?? {}),
    ...(data.voucherType ? { voucherType: data.voucherType } : {}),
    ...(data.orderDate ? { orderDate: data.orderDate } : {}),
    ...(data.deliveryNote ? { deliveryNote: data.deliveryNote } : {}),
    ...(data.deliveryNoteDate ? { deliveryNoteDate: data.deliveryNoteDate } : {}),
    ...(data.dispatchDocNo ? { dispatchDocNo: data.dispatchDocNo } : {}),
    ...(data.baleNo ? { baleNo: data.baleNo } : {}),
    ...(data.eWayBillNo ? { eWayBillNo: data.eWayBillNo } : {}),
    ...(data.agentName ? { agentName: data.agentName } : {}),
    ...(data.paymentTerms ? { paymentTerms: data.paymentTerms } : {}),
    ...(data.irn ? { irn: data.irn } : {}),
    ...(data.ackNo ? { ackNo: data.ackNo } : {}),
    ...(data.ackDate ? { ackDate: data.ackDate } : {}),
    ...(data.qrCode ? { qrCode: data.qrCode } : {}),
    ...(data.buyerName ? { buyerName: data.buyerName } : {}),
    ...(data.buyerAddress ? { buyerAddress: data.buyerAddress } : {}),
    ...(data.buyerState ? { buyerState: data.buyerState } : {}),
    ...(data.gstin ? { gstin: data.gstin } : {}),
    ...(data.roundOff !== undefined ? { roundOff: data.roundOff } : {}),
    ...(data.narration ? { narration: data.narration } : {}),
    ...(data.ledgerRows?.length ? { ledgerRows: data.ledgerRows } : {}),
    ...(data.lines?.length ? { lines: data.lines } : {}),
  };
  return Object.keys(next).length ? next : existing ?? null;
}

// Tally's Order No. as the platform holds and matches it: the same string the push writes and the invoice cites back.
const tallyRef = (value: string) => value.trim().toUpperCase();
// The reference of a voucher: its Order No. when Tally has one, else the reference its own line carries.
const refOf = (v: { orderNo: string; orderRef: string }) => tallyRef(v.orderNo || v.orderRef);
// An order imported from a Tally voucher the platform never placed: its packing and billing are Tally's own, so it needs no platform packing slip.
const fromTallyBooks = (order: { placedBy: string }) => order.placedBy.startsWith('Tally (');

// An invoice can only follow packing; an order already invoiced or dispatched may take another slip's invoice.
const INVOICEABLE = new Set<OrderStatus>(['Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched']);
const AWAITING_INVOICE: OrderStatus[] = ['Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed'];
const POST_PACK_STATUSES = new Set<OrderStatus>([...INVOICEABLE, 'Closed']);
// A cancelled Sales Order is rejected here only while nothing has been invoiced from it; later orders keep their status and just lose the link.
const CANCELLABLE = new Set<OrderStatus>(['Pending Approval', 'On Hold', 'Approved', 'Packed']);
const round2 = (value: number) => Math.round(value * 100) / 100;
const istMidnight = (date: string) => new Date(`${date}T00:00:00+05:30`);
const receiptReceivedAt = (date: string, updatedAt?: string) => {
  const m = updatedAt?.match(/^\d{8}(\d{2})(\d{2})(\d{2})/);
  return m ? new Date(`${date}T${m[1]}:${m[2]}:${m[3]}+05:30`) : istMidnight(date);
};
const istEndOfDay = (date: string) => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T23:59:59.999+05:30`) : null);
const keyOf = (value: string) => value.trim().toLowerCase();
const sameName = (a: string, b: string) => keyOf(a) === keyOf(b);
const FY_AFTER_SLASH = /^(\d{2}-\d{2})(?:\D|$)/;
const fyOfRef = (ref: string): string => {
  const trimmed = ref.trim();
  let pos = trimmed.indexOf('/');
  while (pos > 0) {
    const prev = trimmed.codePointAt(pos - 1) ?? 0;
    if (prev >= 48 && prev <= 57) {
      const m = FY_AFTER_SLASH.exec(trimmed.slice(pos + 1));
      if (m) return m[1]!;
    }
    pos = trimmed.indexOf('/', pos + 1);
  }
  return '';
};
const normalizeGst = (value?: string | null) => value?.trim().toUpperCase() ?? '';
const gstEqual = (a?: string | null, b?: string | null) => {
  const left = normalizeGst(a);
  const right = normalizeGst(b);
  return Boolean(left && right && left === right);
};
const gstDifferent = (a?: string | null, b?: string | null) => {
  const left = normalizeGst(a);
  const right = normalizeGst(b);
  return Boolean(left && right && left !== right);
};
const matchesFy = (order: Pick<OrderRow, 'tallySoNumber' | 'orderedAt' | 'placedAt'>, ref: string) => {
  const fy = fyOfRef(ref);
  if (!fy) return true;
  if (order.tallySoNumber && fyOfRef(order.tallySoNumber) !== '') {
    return order.tallySoNumber.trim().endsWith(`/${fy}`);
  }
  return financialYear(order.orderedAt ?? order.placedAt) === fy;
};

// Tally's closing quantity sets the stock status against the product's benchmark.
// Closing balance 0 = out of stock; Closing balance <= benchmark = low stock; > benchmark = in stock.
export function stockStatusFor(qty: number, benchmark: number): StockStatus {
  if (qty <= 0) return 'out';
  return qty <= benchmark ? 'low' : 'in';
}


// The vouchers an open error can be processed again from, in the order they depend on each other.
const REPLAYED = ['sales_order', 'delivery_note', 'invoice', 'receipt'] as const;


// More vouchers than this gone from one slice at once is taken for a Tally that answered oddly, not a deletion.
const MAX_DELETED_PER_SLICE = 10;

@Injectable()
export class TallyIngestService {
  private readonly logger = new Logger(TallyIngestService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly credentials: CredentialsService,
  ) {}

  private diag(level: 'info' | 'warn', message: string) {
    if (level === 'warn') this.logger.warn(message);
    else this.logger.log(message);
    if (process.env.NODE_ENV !== 'test') {
      const fn = level === 'warn' ? console.warn : console.info;
      fn(JSON.stringify({ level: level === 'warn' ? 40 : 30, context: 'TallyIngestService', msg: message }));
    }
  }

  // Every batch is read from one company's books and only ever touches that company's orders, invoices and products.
  invoices(runId: string | null, companyId: string, vouchers: readonly TallyInvoiceVoucher[]) {
    return this.batch(runId, companyId, 'invoice', vouchers, (tx, v, actor) => this.invoice(tx, companyId, v, actor));
  }

  // A voucher whose own order number and party name an order is that order's Sales Order, whatever link it carried before;
  // those are read first so a voucher naming another party cannot take the link off the order it belongs to.
  salesOrders(runId: string | null, companyId: string, vouchers: readonly TallySalesOrderVoucher[]) {
    return this.ordered(companyId, vouchers).then((ordered) =>
      this.batch(runId, companyId, 'sales_order', ordered, (tx, v, actor) => this.salesOrder(tx, companyId, v, actor)),
    );
  }

  private async ordered(companyId: string, vouchers: readonly TallySalesOrderVoucher[]) {
    if (vouchers.length < 2) return vouchers;
    const parties = await this.db
      .select({
        number: sql<number>`coalesce(${orders.orderNumber}, ${orders.number})`.mapWith(Number),
        business: customers.business,
        tallyGuid: customerCompanies.tallyGuid,
        tallyLedgerName: customerCompanies.tallyLedgerName,
      })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId)))
      .where(eq(orders.companyId, companyId));
    const named = new Set<string>();
    for (const row of parties) {
      if (row.tallyLedgerName) named.add(`${row.number}|${keyOf(row.tallyLedgerName)}`);
      if (row.business) named.add(`${row.number}|${keyOf(row.business)}`);
    }
    const own = new Set(
      vouchers.filter((v) => {
        const num = parseOrderNumber(v.orderNo) ?? parseOrderNumber(v.orderRef) ?? parseOrderNumber(v.number);
        return num !== null && named.has(`${num}|${keyOf(v.party)}`);
      }),
    );
    return [...vouchers.filter((v) => own.has(v)), ...vouchers.filter((v) => !own.has(v))];
  }

  receipts(runId: string | null, companyId: string, vouchers: readonly TallyReceiptVoucher[]) {
    return this.batch(runId, companyId, 'receipt', vouchers, (tx, v, actor) => this.receipt(tx, companyId, v, actor, runId));
  }

  deliveryNotes(runId: string | null, companyId: string, vouchers: readonly TallyDeliveryNoteVoucher[]) {
    return this.batch(runId, companyId, 'delivery_note', vouchers, (tx, v, actor) => this.deliveryNote(tx, companyId, v, actor));
  }

  private async cancelDeliveryNote(
    tx: Tx,
    existingByGuid: typeof packingSlips.$inferSelect | undefined,
    v: TallyDeliveryNoteVoucher,
    actor: SyncActor,
  ): Promise<boolean> {
    if (!existingByGuid || existingByGuid.status === 'Cancelled') return false;
    await tx
      .update(packingSlips)
      .set({
        status: 'Cancelled',
        cancelReason: 'Cancelled in Tally',
        tallyDnAlterId: v.alterId ?? existingByGuid.tallyDnAlterId,
        tallyDnSyncedAt: new Date(),
        version: existingByGuid.version + 1,
      })
      .where(eq(packingSlips.id, existingByGuid.id));
    const nextOrderState = await this.revertOrderIfUnpacked(tx, existingByGuid.orderId, existingByGuid.id);
    await tx.insert(orderEvents).values({
      orderId: existingByGuid.orderId,
      state: nextOrderState,
      note: `Delivery Note ${v.number} (${slipRef(existingByGuid.number)}) cancelled in Tally`,
      actorId: null,
    });
    await this.audit.recordAs(
      tx,
      actor,
      changed('Packing slips', slipRef(existingByGuid.number), { status: existingByGuid.status }, { status: 'Cancelled' }, 'Tally sync — delivery note cancelled'),
    );
    return true;
  }

  private async resolveOrderForDeliveryNote(
    tx: Tx,
    companyId: string,
    v: TallyDeliveryNoteVoucher,
    actor: SyncActor,
  ): Promise<OrderRow | undefined> {
    const orderNum = parseOrderNumber(v.orderRef);
    let [order] = await this.orderForInvoice(tx, companyId, tallyRef(v.orderRef), orderNum, v.party, v.gstin);
    if (order?.companyId !== companyId) {
      if (orderNum === null && !v.orderRef) {
        const waiting = await this.waitingOrder(tx, companyId, v.party, v.gstin, v.date, PACKABLE_STATUSES);
        if (waiting) {
          throw new Rejected(`Delivery Note ${v.number} carries no order number, while ${orderLabel(waiting)} of ${v.party} is waiting to be packed; select Order No. in Tally`);
        }
        this.diag('info', `DN skipped (no orderRef, no packable order): dn=${v.number} date=${v.date} party=${v.party} lines=${v.lines.length} diag=${v.diag ?? ''}`);
        return undefined;
      }
      throw new Rejected(`No order matches Delivery Note ${v.number} (${v.orderRef || v.party})`);
    }
    const dnParty = await this.orderCustomer(tx, order);
    if (!this.customerMatchesParty(dnParty, v.party, v.gstin)) {
      throw new Rejected(`Delivery Note ${v.number} is for ${v.party}, but ${orderLabel(order)} belongs to ${dnParty?.business ?? 'another party'}`);
    }
    if (order.status === 'Cancelled') {
      const restored = await this.restoreCancelledFromTally(tx, order, actor);
      if (restored) order = restored;
    }
    if (!PACKABLE_STATUSES.includes(order.status) && order.status !== 'Dispatched' && order.status !== 'Closed') {
      throw new Rejected(`${orderLabel(order)} is ${order.status} — cannot attach Delivery Note ${v.number}`);
    }
    return order;
  }

  private buildDeliveryNoteQualities(lines: TallyDeliveryNoteVoucher['lines']): SlipQuality[] {
    return lines.map((line) => {
      let sourcePieces = line.pieces;
      if (!sourcePieces.length) {
        sourcePieces = line.qty > 0 ? [{ metres: line.qty, pcs: 1 }] : [];
      }
      const expanded = sourcePieces.flatMap((p) => {
        const pcs = 'pcs' in p && typeof p.pcs === 'number' && p.pcs > 1 ? Math.min(200, Math.round(p.pcs)) : 1;
        return Array.from({ length: pcs }, () => ({ sortNo: '', metres: p.metres }));
      });
      return {
        sortNos: [],
        quality: line.item,
        rate: line.rate || null,
        pieces: expanded,
      };
    });
  }

  private resolveDnPackingType(rawPacking: string, fallback: string): string {
    const cleanedPack = rawPacking.trim();
    const lower = cleanedPack.toLowerCase();
    if (lower === 'cartoon' || lower === 'box') return 'Carton';
    const canonical = PACKING_TYPES.find((t) => t.toLowerCase() === lower);
    if (canonical) return canonical;
    if (!cleanedPack || lower.includes('not applicable') || lower.includes('end of list')) {
      return fallback;
    }
    return cleanedPack.slice(0, 80);
  }

  private async deliveryNote(tx: Tx, companyId: string, v: TallyDeliveryNoteVoucher, actor: SyncActor): Promise<boolean> {
    const [existingByGuid] = await tx
      .select()
      .from(packingSlips)
      .where(eq(packingSlips.tallyDnGuid, v.guid))
      .for('update');
    if (v.cancelled) {
      return this.cancelDeliveryNote(tx, existingByGuid, v, actor);
    }

    const order = await this.resolveOrderForDeliveryNote(tx, companyId, v, actor);
    if (!order) return false;

    const qualities = this.buildDeliveryNoteQualities(v.lines);
    const measuredPcs = qualities.reduce((sum, q) => sum + q.pieces.filter((p) => (p.metres ?? 0) > 0).length, 0);
    const declaredPcs = v.lines.reduce((sum, l) => sum + (l.pcs || 0), 0);
    const totalPcs = Math.max(measuredPcs, declaredPcs);
    const totalMetres = Math.round(
      qualities.reduce((sum, q) => sum + q.pieces.reduce((s, p) => s + (p.metres ?? 0), 0), 0) * 100,
    ) / 100;

    const existing =
      existingByGuid ??
      (
        await tx
          .select()
          .from(packingSlips)
          .where(and(eq(packingSlips.orderId, order.id), eq(packingSlips.serialNo, v.number)))
          .for('update')
      )[0];

    const normalizedPackingType = this.resolveDnPackingType(v.packingType, existing?.packingType ?? 'Bale');
    const dnDesc = formatBaleDescription(v.baleNo, v.narration);
    const now = new Date();
    let slipNo: number;
    if (existing) {
      slipNo = existing.number;
      if (existing.orderId !== order.id) {
        await this.revertOrderIfUnpacked(tx, existing.orderId, existing.id);
      }
      await tx
        .update(packingSlips)
        .set({
          orderId: order.id,
          serialNo: v.number,
          date: v.date,
          packingType: normalizedPackingType,
          nettWt: v.nettWt ?? existing.nettWt,
          grossWt: v.grossWt ?? existing.grossWt,
          description: dnDesc || existing.description,
          qualities: qualities.length ? qualities : existing.qualities,
          status: 'Completed',
          cancelReason: '',
          completedAt: existing.completedAt ?? now,
          tallyDnGuid: v.guid,
          tallyDnNumber: v.number,
          tallyDnMasterId: v.masterId ?? existing.tallyDnMasterId,
          tallyDnAlterId: v.alterId ?? existing.tallyDnAlterId,
          tallyDnSyncedAt: now,
          version: existing.version + 1,
        })
        .where(eq(packingSlips.id, existing.id));
    } else {
      const [seqRow] = await tx.select({ next: sql<number>`nextval('app.slip_seq')::int`.mapWith(Number) }).from(sql`(select 1) _`);
      slipNo = seqRow!.next;
      await tx.insert(packingSlips).values({
        number: slipNo,
        orderId: order.id,
        serialNo: v.number,
        date: v.date,
        shift: 'Shift A',
        category: '',
        baleType: 'Full Bale',
        packingType: normalizedPackingType,
        contractNo: v.orderRef,
        description: dnDesc,
        nettWt: v.nettWt ?? null,
        grossWt: v.grossWt ?? null,
        qualities,
        status: 'Completed',
        completedAt: now,
        source: 'tally',
        tallyDnGuid: v.guid,
        tallyDnNumber: v.number,
        tallyDnMasterId: v.masterId ?? null,
        tallyDnAlterId: v.alterId ?? null,
        tallyDnSyncedAt: now,
      });
    }

    if (order.status === 'Approved') {
      await tx.update(orders).set({ status: 'Packed', version: order.version + 1 }).where(eq(orders.id, order.id));
    }
    const [existingPackEvent] = existing
      ? await tx
          .select({ id: orderEvents.id })
          .from(orderEvents)
          .where(and(eq(orderEvents.orderId, order.id), eq(orderEvents.state, 'Packed')))
          .limit(1)
      : [];
    if (!existing || existing.tallyDnAlterId !== v.alterId || existing.orderId !== order.id || !existingPackEvent) {
      await tx.insert(orderEvents).values({
        orderId: order.id,
        state: 'Packed',
        note: `Delivery Note ${v.number} (${slipRef(slipNo)}) synced from Tally — ${totalMetres} m (${totalPcs} pcs)`,
        actorId: null,
      });
      await this.audit.recordAs(
        tx,
        actor,
        created('Packing slips', slipRef(slipNo), `Tally sync — Delivery Note ${v.number} for ${orderLabel(order)}`),
      );
    }
    if (order.status === 'Dispatched') {
      const check = await assessOrderClosure(tx, order.id);
      if (check.eligible) {
        await closeOrderInvoices(tx, order.id, new Date());
        await this.move(tx, order, { status: 'Closed' }, check.reason, actor, 'Tally sync — auto-close');
      }
    }
    this.diag('info', `DN synced: dn=${v.number} orderRef=${v.orderRef} -> order=${orderLabel(order, order.orderedAt ?? order.placedAt)} slip=${slipRef(slipNo)} pcs=${totalPcs} m=${totalMetres} diag=${v.diag ?? ''}`);
    return true;
  }

  // Items that match no product are the mill's other stock (yarn, packing material) and are left alone.
  async stock(runId: string | null, companyId: string, items: readonly TallyStockItem[]): Promise<ConnectorBatch> {
    const all = await this.db
      .select({
        id: products.id,
        shortNo: products.shortNo,
        tallyGuid: products.tallyGuid,
        tallyName: products.tallyName,
        benchmark: products.benchmark,
        stockQty: products.stockQty,
        stockStatus: products.stockStatus,
        stockManual: products.stockManual,
      })
      .from(products)
      .where(and(eq(products.companyId, companyId), isNull(products.deletedAt)));
    // The Tally link first: a product's short number is the office's own and often differs from the name on the item master,
    // so matching by name alone left the linked products with no quantity at all. The names catch a product whose link was
    // never written — on it or on the row — which is how an item created in Tally is found before the platform adopts it.
    const byGuid = new Map(all.filter((p) => p.tallyGuid).map((p) => [p.tallyGuid!, p]));
    const byName = new Map<string, (typeof all)[number]>();
    // A short number is the name the office typed for this product, so it claims a name before the Tally link does; two
    // products answering to one name would otherwise decide by whichever row the database happened to read first.
    const addNames = (pick: (p: (typeof all)[number]) => string | null) => {
      for (const p of all) {
        const name = pick(p);
        if (name && !byName.has(keyOf(name))) byName.set(keyOf(name), p);
      }
    };
    addNames((p) => p.shortNo);
    addNames((p) => p.tallyName);
    let accepted = 0;
    await items.reduce<Promise<void>>(
      (chain, item) =>
        chain.then(async () => {
          const identified = item.guid ? byGuid.get(item.guid) : undefined;
          const product = identified ?? item.names.map((name) => byName.get(keyOf(name))).find((p) => p !== undefined);
          if (!product) return;
          const stockStatus = stockStatusFor(item.closing, product.benchmark);
          const qtyChanged = product.stockQty !== item.closing;
          const statusChanged = product.stockStatus !== stockStatus;
          if (qtyChanged) {
            await this.db.update(products).set({ stockQty: item.closing, stockStatus, stockManual: false }).where(eq(products.id, product.id));
          } else if (!product.stockManual && statusChanged) {
            await this.db.update(products).set({ stockStatus }).where(eq(products.id, product.id));
          }
          accepted += 1;
        }),
      Promise.resolve(),
    );
    await this.count(runId, accepted, 0);
    return { accepted, failed: 0 };
  }

  // Tally deletes a voucher outright, so a read never brings it back: what the platform holds from a slice of the books and
  // Tally's list for that slice no longer names was deleted there. A receipt read from Tally comes off its invoices, which
  // are settled again; anything else gone (an invoice, or a payment recorded on the platform) is put to the office, never
  // removed silently. A list that names nothing, or a slice missing more than a handful, is reported instead of acted on:
  // that is a Tally that answered oddly far more often than an office that deleted a year of books.
  private async revertOrderIfUnpacked(tx: Tx, orderId: string, excludingSlipId: string): Promise<OrderStatus> {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update');
    if (!order) return 'Approved';
    if (order.status === 'Packed') {
      const [[otherSlip], [inv]] = await Promise.all([
        tx
          .select({ id: packingSlips.id })
          .from(packingSlips)
          .where(and(eq(packingSlips.orderId, order.id), ne(packingSlips.id, excludingSlipId), eq(packingSlips.status, 'Completed')))
          .limit(1),
        tx.select({ id: invoices.id }).from(invoices).where(eq(invoices.orderId, order.id)).limit(1),
      ]);
      if (!otherSlip && !inv) {
        await tx.update(orders).set({ status: 'Approved', version: order.version + 1 }).where(eq(orders.id, order.id));
        return 'Approved';
      }
    }
    return order.status;
  }

  private async presentPrecheckFailed(runId: string, companyId: string): Promise<boolean> {
    const [hasError] = await this.db
      .select({ id: tallyErrors.id })
      .from(tallyErrors)
      .where(and(eq(tallyErrors.runId, runId), isNull(tallyErrors.resolvedAt)))
      .limit(1);
    if (hasError) {
      await this.log(runId, companyId, 'connector', runId, `Present check skipped: pull run encountered active errors`);
      return true;
    }

    const [prevRun] = await this.db
      .select({ id: tallyRuns.id, status: tallyRuns.status })
      .from(tallyRuns)
      .where(and(eq(tallyRuns.companyId, companyId), ne(tallyRuns.id, runId)))
      .orderBy(desc(tallyRuns.startedAt))
      .limit(1);
    if (prevRun && (prevRun.status === 'Partial' || prevRun.status === 'Failed')) {
      await this.log(runId, companyId, 'connector', runId, `Present check skipped: previous pull run status was ${prevRun.status}`);
      return true;
    }
    return false;
  }

  private async presentSalesOrders(
    runId: string,
    companyId: string,
    from: Date,
    until: Date,
    held: Set<string>,
    suspicious: (missing: number, known: number) => boolean,
    input: Omit<ConnectorPresentInput, 'runId'>,
  ): Promise<ConnectorBatch> {
    if (await this.presentPrecheckFailed(runId, companyId)) {
      return { accepted: 0, failed: 0 };
    }

    const rows = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.companyId, companyId),
          isNotNull(orders.tallySoGuid),
          gte(orders.placedAt, from),
          lt(orders.placedAt, until),
        ),
      );
    if (rows.length > 0 && held.size === 0) return this.oddList(runId, companyId, input, rows.length);
    const missing = rows.filter((order) => !held.has(order.tallySoGuid!) && CANCELLABLE.has(order.status));
    const missingIds = missing.map((o) => o.id);
    let fulfilledIds = new Set<string>();
    if (missingIds.length > 0) {
      const [slippedRows, invoicedRows] = await Promise.all([
        this.db
          .select({ orderId: packingSlips.orderId })
          .from(packingSlips)
          .where(and(inArray(packingSlips.orderId, missingIds), eq(packingSlips.status, 'Completed'))),
        this.db
          .select({ orderId: invoices.orderId })
          .from(invoices)
          .where(inArray(invoices.orderId, missingIds)),
      ]);
      fulfilledIds = new Set([...slippedRows.map((r) => r.orderId), ...invoicedRows.map((r) => r.orderId)]);
    }
    const gone = missing.filter((order) => !fulfilledIds.has(order.id));
    if (suspicious(gone.length, rows.length)) return this.oddList(runId, companyId, input, gone.length);

    const now = new Date();
    await this.clearPresentCheckErrors(companyId, now);

    const presentOrders = rows.filter((order) => held.has(order.tallySoGuid!));
    if (presentOrders.length > 0) {
      const presentGuids = presentOrders.map((o) => o.tallySoGuid!);
      await this.db
        .update(tallyMissingVouchers)
        .set({ resolvedAt: now, resolution: 'Verified present in Tally sync' })
        .where(
          and(
            eq(tallyMissingVouchers.companyId, companyId),
            eq(tallyMissingVouchers.kind, 'sales_order'),
            inArray(tallyMissingVouchers.guid, presentGuids),
            isNull(tallyMissingVouchers.resolvedAt),
          ),
        );
    }
    if (fulfilledIds.size > 0) {
      await this.db
        .update(tallyMissingVouchers)
        .set({ resolvedAt: now, resolution: 'Order has active packing slip or invoice in Tally' })
        .where(
          and(
            eq(tallyMissingVouchers.companyId, companyId),
            eq(tallyMissingVouchers.kind, 'sales_order'),
            inArray(tallyMissingVouchers.orderId, [...fulfilledIds]),
            isNull(tallyMissingVouchers.resolvedAt),
          ),
        );
    }

    const cancellable = await this.collectCancellableOrders(companyId, gone, now);
    const brakeResult = await this.checkMassCancelBrake(companyId, cancellable, now);
    if (brakeResult) return brakeResult;
    if (cancellable.length === 0) return { accepted: 0, failed: 0 };

    const actor = await this.actor(companyId);
    let removed = 0;
    await cancellable.reduce<Promise<void>>(
      (chain, order) =>
        chain.then(async () => {
          await this.cancelDeletedSalesOrder(runId, companyId, order, now, actor);
          removed += 1;
        }),
      Promise.resolve(),
    );
    return { accepted: removed, failed: 0 };
  }

  private async clearPresentCheckErrors(companyId: string, now: Date) {
    const priorErrs = await this.db
      .select({ id: tallyErrors.id })
      .from(tallyErrors)
      .where(
        and(
          eq(tallyErrors.companyId, companyId),
          isNull(tallyErrors.resolvedAt),
          or(eq(tallyErrors.ref, 'DELETION_CHECK_DISABLED'), eq(tallyErrors.kind, 'connector')),
        ),
      );
    if (priorErrs.length > 0) {
      await this.db
        .update(tallyErrors)
        .set({ resolvedAt: now, resolution: 'Present check restored' })
        .where(inArray(tallyErrors.id, priorErrs.map((e) => e.id)));
    }
  }

  private async collectCancellableOrders(companyId: string, gone: OrderRow[], now: Date): Promise<OrderRow[]> {
    const goneGuids = gone.map((o) => o.tallySoGuid!);
    const existingMissing = goneGuids.length > 0
      ? await this.db
          .select()
          .from(tallyMissingVouchers)
          .where(
            and(
              eq(tallyMissingVouchers.companyId, companyId),
              eq(tallyMissingVouchers.kind, 'sales_order'),
              inArray(tallyMissingVouchers.guid, goneGuids),
              isNull(tallyMissingVouchers.resolvedAt),
            ),
          )
      : [];
    const existingByGuid = new Map(existingMissing.map((m) => [m.guid, m]));
    const cancellable: OrderRow[] = [];

    await gone.reduce<Promise<void>>(
      (chain, order) =>
        chain.then(async () => {
          const obs = existingByGuid.get(order.tallySoGuid!);
          if (!obs) {
            await this.db.insert(tallyMissingVouchers).values({
              companyId,
              kind: 'sales_order',
              guid: order.tallySoGuid!,
              ref: order.tallySoNumber ?? `${order.orderNumber}`,
              orderId: order.id,
              firstSeenAt: now,
              lastSeenAt: now,
              syncCount: 1,
            });
            return;
          }
          obs.syncCount += 1;
          const elapsedHours = (now.getTime() - obs.firstSeenAt.getTime()) / (1000 * 3600);
          await this.db
            .update(tallyMissingVouchers)
            .set({ lastSeenAt: now, syncCount: obs.syncCount, updatedAt: now })
            .where(eq(tallyMissingVouchers.id, obs.id));
          if (elapsedHours >= 6) cancellable.push(order);
        }),
      Promise.resolve(),
    );
    return cancellable;
  }

  private async checkMassCancelBrake(companyId: string, cancellable: OrderRow[], now: Date): Promise<ConnectorBatch | null> {
    const [totalLinkedRow] = await this.db
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.companyId, companyId), isNotNull(orders.tallySoGuid)));
    const totalLinked = totalLinkedRow?.n ?? 0;

    const exceedsCount = cancellable.length > 2;
    const exceedsRatio = cancellable.length > 2 && totalLinked > 0 && cancellable.length / totalLinked > 0.1;

    const [existingBrake] = await this.db
      .select({ id: tallyErrors.id })
      .from(tallyErrors)
      .where(
        and(
          eq(tallyErrors.companyId, companyId),
          eq(tallyErrors.direction, 'pull'),
          eq(tallyErrors.kind, 'sales_order'),
          eq(tallyErrors.ref, 'MASS_CANCEL_BRAKE'),
          isNull(tallyErrors.resolvedAt),
        ),
      )
      .limit(1);

    if (exceedsCount || exceedsRatio) {
      const orderListStr = cancellable.map((o) => o.tallySoNumber ?? `${o.orderNumber}`).join(', ');
      const message = `Mass-cancel brake prevented cancelling ${cancellable.length} orders missing in Tally (${orderListStr}). No orders were cancelled automatically. Please review in Tally.`;
      const orderIds = cancellable.map((o) => o.id);
      const ordersSnapshot = cancellable.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber ?? o.number,
        tallySoNumber: o.tallySoNumber,
        version: o.version,
        updatedAt: o.updatedAt instanceof Date ? o.updatedAt.toISOString() : (o.updatedAt as string | null),
      }));
      const versions = Object.fromEntries(cancellable.map((o) => [o.id, o.version]));
      const updatedAts = Object.fromEntries(
        cancellable.map((o) => [o.id, o.updatedAt instanceof Date ? o.updatedAt.toISOString() : (o.updatedAt as string | null)]),
      );
      const payload = { orderIds, ordersSnapshot, versions, updatedAts };

      if (existingBrake) {
        await this.db.update(tallyErrors).set({ at: now, message, payload }).where(eq(tallyErrors.id, existingBrake.id));
      } else {
        await this.db.insert(tallyErrors).values({
          companyId,
          direction: 'pull',
          kind: 'sales_order',
          ref: 'MASS_CANCEL_BRAKE',
          message,
          payload,
        });
      }
      return { accepted: 0, failed: cancellable.length };
    }

    if (existingBrake && cancellable.length === 0) {
      await this.db
        .update(tallyErrors)
        .set({ resolvedAt: now, resolution: 'Mass-cancel condition cleared' })
        .where(eq(tallyErrors.id, existingBrake.id));
    }
    return null;
  }

  private async cancelDeletedSalesOrder(runId: string, companyId: string, order: OrderRow, now: Date, actor: SyncActor) {
    const reason = 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)';
    await this.db.transaction(async (tx) => {
      if (CANCELLABLE.has(order.status)) {
        await this.move(tx, order, { status: 'Cancelled', rejectReason: reason }, reason, actor, 'Tally sync — sales order deleted in Tally');
        await closeOrderInvoices(tx, order.id);
      } else if (order.status !== 'Rejected' && order.status !== 'Cancelled') {
        await tx.insert(orderEvents).values({ orderId: order.id, state: order.status, note: reason, actorId: null });
      } else {
        await closeOrderInvoices(tx, order.id);
      }
      await tx
        .update(orders)
        .set({
          tallySoGuid: null,
          tallySoNumber: null,
          tallySoRef: null,
          tallySoMasterId: null,
          tallySoAlterId: null,
          tallySoSyncedAt: null,
          rejectReason: reason,
          version: order.version + 1,
        })
        .where(eq(orders.id, order.id));
      await tx
        .update(tallyMissingVouchers)
        .set({ resolvedAt: now, resolution: reason })
        .where(
          and(
            eq(tallyMissingVouchers.companyId, companyId),
            eq(tallyMissingVouchers.kind, 'sales_order'),
            eq(tallyMissingVouchers.guid, order.tallySoGuid!),
            isNull(tallyMissingVouchers.resolvedAt),
          ),
        );
      await this.log(
        runId,
        companyId,
        'sales_order',
        order.tallySoNumber ?? `${order.orderNumber}`,
        `Sales Order ${order.tallySoNumber ?? order.orderNumber} was deleted in Tally; confirmed on 2 syncs >= 6h apart and marked Cancelled`,
      );
    });
  }

  private async presentReceipts(
    runId: string,
    companyId: string,
    from: Date,
    until: Date,
    held: Set<string>,
    suspicious: (missing: number, known: number) => boolean,
    input: Omit<ConnectorPresentInput, 'runId'>,
  ): Promise<ConnectorBatch> {
    const rows = await this.db
      .select({ payment: payments })
      .from(payments)
      .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
      .where(and(eq(invoices.companyId, companyId), isNotNull(payments.tallyVoucherGuid), gte(payments.receivedAt, from), lt(payments.receivedAt, until)));
    const gone = rows.map((row) => row.payment).filter((payment) => !held.has(payment.tallyVoucherGuid!));
    const vouchers = new Set(gone.map((payment) => payment.tallyVoucherGuid!));
    if (suspicious(vouchers.size, rows.length)) return this.oddList(runId, companyId, input, vouchers.size);
    const actor = await this.actor(companyId);
    let removed = 0;
    await gone.reduce<Promise<void>>(
      (chain, payment) =>
        chain.then(async () => {
          if (payment.recordedById !== null && !payment.notes.startsWith('Tally receipt')) {
            await this.log(runId, companyId, 'receipt', payment.ref, `The receipt for ${payment.ref} is no longer in Tally (deleted there?); remove the payment on the platform by hand if it was`);
            return;
          }
          await this.db.transaction(async (tx) => {
            await tx.delete(payments).where(eq(payments.id, payment.id));
            await this.settle(tx, payment.invoiceId, actor);
            await this.audit.recordAs(
              tx,
              actor,
              changed(
                'Payments',
                payment.ref,
                {
                  id: payment.id,
                  invoiceId: payment.invoiceId,
                  amount: payment.amount,
                  method: payment.method,
                  receivedAt: payment.receivedAt.toISOString(),
                  createdAt: payment.createdAt.toISOString(),
                  recordedById: payment.recordedById,
                  tallyVoucherGuid: payment.tallyVoucherGuid,
                  notes: payment.notes,
                },
                { amount: 0, deletedAt: new Date().toISOString() },
                'Tally sync — receipt deleted in Tally',
              ),
            );
          });
          removed += 1;
        }),
      Promise.resolve(),
    );
    return { accepted: removed, failed: 0 };
  }

  async present(runId: string, companyId: string, input: Omit<ConnectorPresentInput, 'runId'>): Promise<ConnectorBatch> {
    try {
      const from = istMidnight(input.from);
      const until = new Date(istMidnight(input.to).getTime() + 86_400_000);
    const held = new Set(input.guids);
    const suspicious = (missing: number, known: number) => (known > 0 && held.size === 0) || missing > MAX_DELETED_PER_SLICE;
    if (input.kind === 'sales') {
      const rows = await this.db
        .select({ number: invoices.number, guid: invoices.tallyVoucherGuid })
        .from(invoices)
        .where(and(eq(invoices.companyId, companyId), eq(invoices.source, 'tally'), isNotNull(invoices.tallyVoucherGuid), gte(invoices.date, from), lt(invoices.date, until)));
      const gone = rows.filter((row) => !held.has(row.guid!));
      if (suspicious(gone.length, rows.length)) return this.oddList(runId, companyId, input, gone.length);
      await Promise.all(
        gone.map((row) =>
          this.log(runId, companyId, 'invoice', row.number ?? row.guid!, `${row.number} is no longer in Tally (deleted there?); if it was, cancel its order on the platform by hand`),
        ),
      );
      return { accepted: gone.length, failed: 0 };
    }
      if (input.kind === 'sales_order') {
        return await this.presentSalesOrders(runId, companyId, from, until, held, suspicious, input);
      }
      if (input.kind === 'delivery_note') {
        return await this.presentDeliveryNotes(runId, companyId, held, suspicious, input);
      }
      return await this.presentReceipts(runId, companyId, from, until, held, suspicious, input);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const errMessage = `Deletion check disabled: ${msg}`;
      try {
        const [existingErr] = await this.db
          .select({ id: tallyErrors.id })
          .from(tallyErrors)
          .where(
            and(
              eq(tallyErrors.companyId, companyId),
              eq(tallyErrors.direction, 'pull'),
              eq(tallyErrors.kind, 'sales_order'),
              eq(tallyErrors.ref, 'DELETION_CHECK_DISABLED'),
              isNull(tallyErrors.resolvedAt),
            ),
          )
          .limit(1);

        if (existingErr) {
          await this.db
            .update(tallyErrors)
            .set({ at: new Date(), message: errMessage })
            .where(eq(tallyErrors.id, existingErr.id));
        } else {
          await this.db.insert(tallyErrors).values({
            companyId,
            direction: 'pull',
            kind: 'sales_order',
            ref: 'DELETION_CHECK_DISABLED',
            message: errMessage,
          });
        }
      } catch {
        // Fallback if tallyErrors logging fails
      }
      await this.log(
        null,
        companyId,
        'connector',
        'DELETION_CHECK_DISABLED',
        `${errMessage}; orders preserved`,
      );
      return { accepted: 0, failed: 0 };
    }
  }

  private async presentDeliveryNotes(
    runId: string,
    companyId: string,
    held: Set<string>,
    suspicious: (missing: number, known: number) => boolean,
    input: Omit<ConnectorPresentInput, 'runId'>,
  ): Promise<ConnectorBatch> {
    if (await this.presentPrecheckFailed(runId, companyId)) {
      return { accepted: 0, failed: 0 };
    }
    const rows = await this.db
      .select({ slip: packingSlips })
      .from(packingSlips)
      .innerJoin(orders, eq(orders.id, packingSlips.orderId))
      .where(
        and(
          eq(orders.companyId, companyId),
          eq(packingSlips.source, 'tally'),
          isNotNull(packingSlips.tallyDnGuid),
          ne(packingSlips.status, 'Cancelled'),
          gte(packingSlips.date, input.from),
          lte(packingSlips.date, input.to),
        ),
      );
    if (rows.length > 0 && held.size === 0) return this.oddList(runId, companyId, input, rows.length);
    const gone = rows.map((r) => r.slip).filter((slip) => !held.has(slip.tallyDnGuid!));
    if (suspicious(gone.length, rows.length)) return this.oddList(runId, companyId, input, gone.length);

    const now = new Date();
    await this.clearPresentCheckErrors(companyId, now);
    if (gone.length === 0) return { accepted: 0, failed: 0 };

    const actor = await this.actor(companyId);
    let cancelled = 0;
    await gone.reduce<Promise<void>>(
      (chain, slip) =>
        chain.then(async () => {
          await this.db.transaction(async (tx) => {
            const [locked] = await tx
              .select()
              .from(packingSlips)
              .where(and(eq(packingSlips.id, slip.id), ne(packingSlips.status, 'Cancelled')))
              .for('update');
            if (!locked) return;
            await tx
              .update(packingSlips)
              .set({ status: 'Cancelled', cancelReason: 'Deleted in Tally', tallyDnSyncedAt: now, version: locked.version + 1 })
              .where(eq(packingSlips.id, locked.id));
            const nextOrderState = await this.revertOrderIfUnpacked(tx, locked.orderId, locked.id);
            const dnLabel = locked.tallyDnNumber || locked.serialNo;
            await tx.insert(orderEvents).values({
              orderId: locked.orderId,
              state: nextOrderState,
              note: `Delivery Note ${dnLabel} (${slipRef(locked.number)}) deleted in Tally — packing slip cancelled`,
              actorId: null,
            });
            await this.audit.recordAs(
              tx,
              actor,
              changed('Packing slips', slipRef(locked.number), { status: locked.status }, { status: 'Cancelled' }, 'Tally sync — delivery note deleted in Tally'),
            );
            cancelled += 1;
          });
        }),
      Promise.resolve(),
    );
    return { accepted: cancelled, failed: 0 };
  }

  private async oddList(runId: string, companyId: string, input: Omit<ConnectorPresentInput, 'runId'>, missing: number) {
    let what = 'receipts';
    if (input.kind === 'sales') {
      what = 'invoices';
    } else if (input.kind === 'sales_order') {
      what = 'sales orders';
    } else if (input.kind === 'delivery_note') {
      what = 'delivery notes';
    }
    await this.log(runId, companyId, 'connector', `${what} ${input.from}`, `Tally's list of ${what} from ${input.from} to ${input.to} leaves out ${missing} the platform has; nothing was removed, so check Tally and sync again`);
    return { accepted: 0, failed: 1 };
  }

  // Open errors get another go after every run: the missing order may exist now, or the proforma advance be confirmed.
  // Sales Orders go first, then the invoices that bill them, then the payments that settle those.
  async retryOpen(runId: string | null, companyId: string) {
    await REPLAYED.reduce(
      (chain, kind) =>
        chain.then(async () => {
          const open = await this.db
            .select()
            .from(tallyErrors)
            .where(and(eq(tallyErrors.companyId, companyId), isNull(tallyErrors.resolvedAt), eq(tallyErrors.kind, kind)))
            .orderBy(tallyErrors.at);
          await open.reduce(
            (errChain, error) =>
              errChain.then(() => (error.payload ? this.replay(error.id, null, 'Synced', runId) : Promise.resolve(false))),
            Promise.resolve(false),
          );
        }),
      Promise.resolve(),
    );
  }

  private async replayVoucher(tx: Tx, companyId: string, error: typeof tallyErrors.$inferSelect, actor: SyncActor) {
    if (error.kind === 'sales_order') return this.salesOrder(tx, companyId, error.payload as TallySalesOrderVoucher, actor);
    if (error.kind === 'delivery_note') return this.deliveryNote(tx, companyId, error.payload as TallyDeliveryNoteVoucher, actor);
    if (error.kind === 'invoice') return this.invoice(tx, companyId, error.payload as TallyInvoiceVoucher, actor);
    return this.receipt(tx, companyId, error.payload as TallyReceiptVoucher, actor);
  }

  // Processes a logged voucher again; true when it went through this time.
  async replay(errorId: string, resolvedById: string | null, resolution: string, runId: string | null = null) {
    const [error] = await this.db.select().from(tallyErrors).where(eq(tallyErrors.id, errorId));
    // Only a voucher can be processed again; a master or connector error is fixed in Tally and comes back with its next read.
    const payload = error?.payload as { reason?: string } | null;
    if (!error || !payload || error.resolvedAt || !error.companyId || !(REPLAYED as readonly string[]).includes(error.kind)) return false;
    // Unlinked receipts (on_account / no_bill_reference / bill_not_found) cannot succeed by replaying the same payload.
    if (error.kind === 'receipt' && payload.reason) return false;
    const companyId = error.companyId;
    const actor = await this.actor(companyId);
    try {
      const fresh = await this.db.transaction(async (tx) => {
        const result = await this.replayVoucher(tx, companyId, error, actor);
        if (result !== 'unlinked') {
          await tx.update(tallyErrors).set({ resolvedAt: new Date(), resolvedById, resolution }).where(eq(tallyErrors.id, errorId));
        }
        return result === true;
      });
      await this.count(runId, 1, fresh ? 1 : 0);
      return true;
    } catch (error_) {
      if (!(error_ instanceof Rejected)) throw error_;
      await this.db.update(tallyErrors).set({ message: error_.message }).where(eq(tallyErrors.id, errorId));
      return false;
    }
  }

  // Attaches an invoice to its order and moves the order on; true when the invoice is new to the platform.
  async attach(tx: Tx, companyId: string, data: InvoiceData, source: 'tally' | 'manual_pdf', actor: SyncActor) {
    // Tally's own Order No. is the firmest key: it carries the financial year, so a mill that restarts its sequence each
    // April still points one invoice at one order. The plain number is the fallback, and old books can hold it twice.
    const ref = tallyRef(data.orderRef);
    const orderNum = parseOrderNumber(data.orderRef);
    if (!ref && orderNum === null) throw new Rejected(`${data.number} carries no order number; enter the order number under Order Details in Tally`);
    const [order, disputed] = await this.orderForInvoice(tx, companyId, ref, orderNum, data.party, data.gstin);
    const wanted = ref || orderRef(orderNum!);
    if (!order) throw new Rejected(`No order ${wanted} in the platform for ${data.number}`);
    if (disputed && data.party)
      throw new Rejected(
        `${data.number} is billed to ${data.party}, but ${await this.companyName(tx, companyId)} has more than one order ${wanted} and none of them is that party's; check the Order No. in Tally`,
      );
    // Order numbers run across companies, so an invoice booked in the wrong company names an order it can't own.
    if (order.companyId !== companyId)
      throw new Rejected(`${orderLabel(order)} belongs to ${await this.companyName(tx, order.companyId)}, not ${await this.companyName(tx, companyId)}; check the order number on ${data.number}`);
    // A bill for another party or GSTIN was raised against a different party than the one this order's reference names.
    const billed = await this.orderCustomer(tx, order);
    if (gstDifferent(data.gstin, billed?.gstNo))
      throw new Rejected(`${data.number} is billed to GSTIN ${data.gstin}, but ${wanted} is ${billed!.business} (${billed!.gstNo})`);
    if (data.party?.trim() && !this.customerMatchesParty(billed, data.party, data.gstin))
      throw new Rejected(`${data.number} is billed to ${data.party}, but ${wanted} is ${billed?.business ?? 'another party'}; check the Order No. in Tally`);
    let targetOrder = order;
    if (source === 'tally' && targetOrder.status === 'Cancelled' && !fromTallyBooks(targetOrder)) {
      targetOrder = (await this.restoreCancelledFromTally(tx, targetOrder, actor)) ?? targetOrder;
    }
    this.diag('info', `INV attach (${source}): inv=${data.number} date=${data.date} orderRef=${data.orderRef} party=${data.party ?? ''} -> order=${orderLabel(targetOrder, targetOrder.orderedAt ?? targetOrder.placedAt)} prevStatus=${targetOrder.status} payMode=${targetOrder.payMode}`);
    return this.writeInvoice(tx, companyId, targetOrder, data, source, actor);
  }

  private async findExistingInvoice(tx: Tx, companyId: string, data: InvoiceData) {
    const [byGuid] = data.guid ? await tx.select().from(invoices).where(eq(invoices.tallyVoucherGuid, data.guid)).for('update') : [];
    if (byGuid) return byGuid;
    const [byNumber] = await tx
      .select()
      .from(invoices)
      .where(and(eq(invoices.companyId, companyId), eq(invoices.number, data.number), ne(invoices.source, 'app')))
      .for('update');
    return byNumber;
  }

  private async updateExistingInvoice(
    tx: Tx,
    existing: typeof invoices.$inferSelect,
    data: InvoiceData,
    figures: Record<string, unknown>,
    source: 'tally' | 'manual_pdf',
    actor: SyncActor,
  ) {
    if (source === 'manual_pdf' && existing.source === 'tally') throw new Rejected(`${data.number} is already in from Tally`);
    const [parentOrder] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, existing.orderId));
    const orderDone = parentOrder?.status === 'Closed' || parentOrder?.status === 'Cancelled';
    const payStatus = orderDone
      ? 'Closed'
      : (existing.payStatus === 'Verified' || existing.payStatus === 'Closed') && existing.paid >= data.total
        ? existing.payStatus
        : payStatusFor(existing.paid, data.total);
    const nextSource = existing.source === 'tally' ? 'tally' : source;
    const tallySnapshot = nextSource === 'tally' ? buildTallyInvoiceSnapshot(data, existing.tallySnapshot) : existing.tallySnapshot;
    await tx
      .update(invoices)
      .set({
        ...figures,
        source: nextSource,
        number: data.number,
        tallyVoucherGuid: data.guid ?? existing.tallyVoucherGuid,
        tallySnapshot,
        pdfPath: data.pdfPath ?? existing.pdfPath,
        payStatus,
        transport: data.transport || existing.transport,
        bookedTo: data.bookedTo || existing.bookedTo,
        lr: data.lr || existing.lr,
        version: existing.version + 1,
      })
      .where(eq(invoices.id, existing.id));
    await this.audit.recordAs(
      tx,
      actor,
      changed('Invoices', data.number, { total: existing.total, source: existing.source }, { total: data.total, source: nextSource }, 'Tally sync — invoice updated'),
    );
  }

  private async insertNewInvoice(
    tx: Tx,
    companyId: string,
    order: OrderRow,
    data: InvoiceData,
    figures: Record<string, unknown>,
    source: 'tally' | 'manual_pdf',
    actor: SyncActor,
  ) {
    const paid = Math.min(order.advanceAmount ?? 0, data.total);
    const [row] = await tx
      .insert(invoices)
      .values({
        ...figures,
        source,
        companyId,
        number: data.number,
        orderId: order.id,
        customerId: order.customerId,
        paid,
        payStatus: order.status === 'Closed' || order.status === 'Cancelled' ? 'Closed' : payStatusFor(paid, data.total),
        payMode: order.payMode,
        transport: data.transport,
        bookedTo: data.bookedTo,
        lr: data.lr,
        tallyVoucherGuid: data.guid,
        tallySnapshot: source === 'tally' ? buildTallyInvoiceSnapshot(data) : null,
        pdfPath: data.pdfPath ?? null,
      } as typeof invoices.$inferInsert)
      .returning({ id: invoices.id });
    if (paid > 0 && order.advanceMethod)
      await tx.insert(payments).values({ invoiceId: row!.id, method: order.advanceMethod, ref: order.advanceRef, amount: paid, receivedAt: order.advanceAt ?? new Date(), notes: 'Proforma advance' });
    await this.audit.recordAs(tx, actor, created('Invoices', data.number, source === 'tally' ? 'Tally sync — invoice pulled' : 'Invoice entered manually'));
  }

  // The invoice itself, on the order it bills: added, or brought up to date when the platform already has it.
  private async writeInvoice(tx: Tx, companyId: string, order: OrderRow, data: InvoiceData, source: 'tally' | 'manual_pdf', actor: SyncActor) {
    const existing = await this.findExistingInvoice(tx, companyId, data);
    if (existing && existing.orderId !== order.id) {
      const [other] = await tx.select({ number: orders.number, orderNumber: orders.orderNumber }).from(orders).where(eq(orders.id, existing.orderId));
      throw new Rejected(`${data.number} is already attached to ${orderLabel(other!)}, not ${orderLabel(order)}`);
    }
    if (existing?.tallyVoucherGuid && data.guid && existing.tallyVoucherGuid !== data.guid)
      throw new Rejected(`${data.number} already came from another Tally voucher; check for a duplicate number in Tally`);
    if (!existing) this.checkNew(order, data, source);

    const figures = {
      date: istMidnight(data.date),
      subtotal: data.subtotal,
      discount: data.discount,
      discountPct: data.subtotal ? round2((data.discount / data.subtotal) * 100) : 0,
      proformaPct: 0,
      proformaDiscount: 0,
      taxable: data.taxable,
      cgst: data.cgst,
      sgst: data.sgst,
      igst: data.igst ?? 0,
      total: data.total,
    };
    if (existing) {
      await this.updateExistingInvoice(tx, existing, data, figures, source, actor);
    } else {
      await this.insertNewInvoice(tx, companyId, order, data, figures, source, actor);
    }
    await this.advance(tx, order, data, source, actor);
    return !existing;
  }

  private buildOrderRefMatch(ref: string, number: number) {
    if (!ref) {
      return or(eq(orders.orderNumber, number), ilike(orders.tallySoNumber, `${number}/%`))!;
    }
    if (fyOfRef(ref)) {
      return or(eq(orders.orderNumber, number), eq(orders.tallySoNumber, ref), eq(orders.tallySoRef, ref))!;
    }
    return or(
      eq(orders.orderNumber, number),
      eq(orders.tallySoNumber, ref),
      eq(orders.tallySoRef, ref),
      ilike(orders.tallySoNumber, `${number}/%`),
    )!;
  }

  private async resolveSortedCandidateByParty(
    tx: Tx,
    sorted: OrderRow[],
    party?: string,
    gstin?: string,
  ): Promise<[OrderRow | undefined, boolean]> {
    const matched = await sorted.reduce<Promise<OrderRow | undefined>>(
      (chain, candidate) =>
        chain.then(async (hit) => {
          if (hit) return hit;
          return this.customerMatchesParty(await this.orderCustomer(tx, candidate), party, gstin) ? candidate : undefined;
        }),
      Promise.resolve(undefined),
    );
    if (matched) return [matched, false];
    return [sorted[0], sorted.length > 1];
  }

  // Which order an invoice's reference names: Tally's Order No. within the company first, else the approved order number
  // (never an unapproved REQ number), respecting financial year and the billed customer.
  private async orderForInvoice(
    tx: Tx,
    companyId: string,
    ref: string,
    number: number | null,
    party?: string,
    gstin?: string,
  ): Promise<[OrderRow | undefined, boolean]> {
    if (ref) {
      const [byRef] = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.companyId, companyId), eq(orders.tallySoRef, ref)))
        .for('update');
      const byRefActive = Boolean(byRef && matchesFy(byRef, ref) && !byRef.withdrawnAt && byRef.status !== 'Cancelled' && byRef.status !== 'Rejected');
      if (byRef && byRefActive) {
        const hasPartyHint = Boolean(party?.trim() || gstin?.trim());
        const refPartyOk = !hasPartyHint || this.customerMatchesParty(await this.orderCustomer(tx, byRef), party, gstin);
        if (refPartyOk) return [byRef, false];
      }
    }
    if (number === null) return [undefined, false];
    const refMatch = this.buildOrderRefMatch(ref, number);
    const found = await tx
      .select()
      .from(orders)
      .where(and(or(isNotNull(orders.orderNumber), isNotNull(orders.tallySoNumber), isNotNull(orders.tallySoRef)), refMatch))
      .for('update');
    const own = found.filter((row) => row.companyId === companyId);
    const fyOwn = own.filter((row) => matchesFy(row, ref));
    const sorted = [...fyOwn].sort((x, y) => {
      const active = (r: OrderRow) => (!r.withdrawnAt && r.status !== 'Cancelled' && r.status !== 'Rejected' ? 4 : 0);
      const xScore = active(x) + (x.orderNumber === number ? 2 : 0) + (INVOICEABLE.has(x.status) ? 1 : 0);
      const yScore = active(y) + (y.orderNumber === number ? 2 : 0) + (INVOICEABLE.has(y.status) ? 1 : 0);
      return yScore - xScore;
    });
    if ((party?.trim() || gstin?.trim()) && sorted.length > 0) {
      return this.resolveSortedCandidateByParty(tx, sorted, party, gstin);
    }
    if (sorted[0]) return [sorted[0], false];
    if (own.length > 0 && fyOfRef(ref)) return [undefined, false];
    return [found.find((row) => matchesFy(row, ref)), false];
  }

  private checkNew(order: OrderRow, data: InvoiceData, source: 'tally' | 'manual_pdf' = 'tally') {
    const ref = orderLabel(order);
    // An order imported from Tally's own books or directly billed with a Tally GST invoice on a normal Approved order waits for no packing slip.
    if (order.status === 'Approved' && !order.withdrawnAt && (fromTallyBooks(order) || (source === 'tally' && order.payMode !== 'Proforma'))) return;
    if (source === 'tally' && order.status === 'Closed' && !order.withdrawnAt) return;
    if (order.withdrawnAt || !INVOICEABLE.has(order.status))
      throw new Rejected(order.status === 'Approved' ? `${ref} isn't packed yet in the platform; complete its packing slip, then retry` : `${ref} is ${order.status.toLowerCase()}, so ${data.number} can't be attached to it`);
    // Proforma orders are invoiced only once their advance is confirmed.
    if (order.payMode === 'Proforma' && (order.status === 'Packed' || order.status === 'Proforma Invoice'))
      throw new Rejected(`${ref} is a proforma order waiting for its advance; confirm the advance on the order and the invoice follows`);
  }

  // The invoice moves an Approved (direct-invoiced) or Packed order to Invoice Generated; an LR on it dispatches the order.
  private async advance(tx: Tx, order: OrderRow, data: InvoiceData, source: 'tally' | 'manual_pdf', actor: SyncActor) {
    const from = source === 'tally' ? 'generated in Tally — pulled by sync' : 'entered by hand from its PDF';
    const readyDirectTally = order.status === 'Approved' && (fromTallyBooks(order) || (source === 'tally' && order.payMode !== 'Proforma'));
    const readyFromPack = (order.status === 'Packed' && order.payMode !== 'Proforma') || order.status === 'Payment Confirmed';
    if (readyDirectTally || readyFromPack)
      await this.move(tx, order, { status: 'Invoice Generated' }, `Invoice ${data.number} ${from}`, actor, 'Tally sync — invoice pulled');
    if (data.lr && order.status === 'Invoice Generated')
      await this.move(tx, order, { status: 'Dispatched', lr: data.lr }, `LR ${data.lr} entered in Tally`, actor, 'LR entered — dispatched');
    if (order.status === 'Dispatched') {
      const check = await assessOrderClosure(tx, order.id);
      if (check.eligible) {
        await closeOrderInvoices(tx, order.id, new Date());
        await this.move(tx, order, { status: 'Closed' }, check.reason, actor, 'Tally sync — auto-close');
      }
    }
  }

  private async move(tx: Tx, order: OrderRow, next: Partial<OrderRow> & { status: OrderStatus }, note: string, actor: SyncActor, action: string) {
    await tx.update(orders).set({ ...next, version: order.version + 1 }).where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({ orderId: order.id, state: next.status, note, actorId: null });
    await this.audit.recordAs(tx, actor, changed('Orders', orderLabel({ ...order, ...next }), { status: order.status }, { status: next.status }, action));
    Object.assign(order, next, { version: order.version + 1 });
  }

  private async releaseDetachedOrder(tx: Tx, oldOrder: OrderRow, invoiceNumber: string, movedTo: string, actor: SyncActor) {
    const [otherInv] = await tx.select({ id: invoices.id }).from(invoices).where(eq(invoices.orderId, oldOrder.id)).limit(1);
    if (otherInv) return;
    if (fromTallyBooks(oldOrder)) {
      await this.move(tx, oldOrder, { status: 'Cancelled', rejectReason: `Invoice ${invoiceNumber} reassigned to ${movedTo}` }, `Invoice ${invoiceNumber} reassigned to ${movedTo}`, actor, 'Tally sync — reassign invoice');
      return;
    }
    if (oldOrder.status === 'Invoice Generated' || oldOrder.status === 'Dispatched') {
      const [completedSlip] = await tx
        .select({ id: packingSlips.id })
        .from(packingSlips)
        .where(and(eq(packingSlips.orderId, oldOrder.id), eq(packingSlips.status, 'Completed')))
        .limit(1);
      const restoredStatus: OrderStatus = completedSlip ? 'Packed' : 'Approved';
      await this.move(tx, oldOrder, { status: restoredStatus, lr: '' }, `Detached mismatched invoice ${invoiceNumber} (${movedTo})`, actor, 'Tally sync — detach mismatched invoice');
    }
  }

  private async tryReassignExistingInvoice(ctx: {
    tx: Tx;
    companyId: string;
    existingInv: typeof invoices.$inferSelect;
    currentOrder: OrderRow;
    currentPartyOk: boolean;
    currentNumOk: boolean;
    v: TallyInvoiceVoucher;
    ref: string;
    orderNum: number;
    actor: SyncActor;
  }): Promise<boolean | undefined> {
    const { tx, companyId, existingInv, currentOrder, currentPartyOk, currentNumOk, v, ref, orderNum, actor } = ctx;
    if (!fromTallyBooks(currentOrder) && currentPartyOk && currentNumOk) {
      return undefined;
    }
    const [candidate, disputed] = await this.orderForInvoice(tx, companyId, ref, orderNum, v.party, v.gstin);
    const candidateCustomer = candidate ? await this.orderCustomer(tx, candidate) : undefined;
    const validTarget =
      candidate &&
      !disputed &&
      candidate.companyId === companyId &&
      !fromTallyBooks(candidate) &&
      this.customerMatchesParty(candidateCustomer, v.party, v.gstin) &&
      matchesFy(candidate, ref);
    if (!validTarget || candidate.id === currentOrder.id) {
      return undefined;
    }
    await tx.update(invoices).set({ orderId: candidate.id, customerId: candidate.customerId }).where(eq(invoices.id, existingInv.id));
    await this.releaseDetachedOrder(tx, currentOrder, v.number, orderLabel(candidate, candidate.orderedAt ?? candidate.placedAt), actor);
    this.diag('info', `INV reassigned: inv=${v.number} orderRef=${v.orderRef} from=${orderLabel(currentOrder)} -> to=${orderLabel(candidate, candidate.orderedAt ?? candidate.placedAt)}`);
    let targetCandidate = candidate;
    if (candidate.status === 'Cancelled') {
      targetCandidate = (await this.restoreCancelledFromTally(tx, candidate, actor)) ?? candidate;
    }
    return this.writeInvoice(tx, companyId, targetCandidate, v, 'tally', actor);
  }

  private async tryDetachExistingInvoice(ctx: {
    tx: Tx;
    companyId: string;
    existingInv: typeof invoices.$inferSelect;
    currentOrder: OrderRow;
    currentPartyOk: boolean;
    currentNumOk: boolean;
    v: TallyInvoiceVoucher;
    orderNum: number | null;
    actor: SyncActor;
  }): Promise<boolean | undefined> {
    const { tx, companyId, existingInv, currentOrder, currentPartyOk, currentNumOk, v, orderNum, actor } = ctx;
    if (fromTallyBooks(currentOrder) || existingInv.source !== 'tally') {
      return undefined;
    }
    const billEnd = istEndOfDay(v.date);
    const billBeforeOrder = Boolean(currentOrder.orderedAt != null && billEnd != null && billEnd < currentOrder.orderedAt);
    const wrongOrderRef = orderNum !== null ? !currentNumOk : billBeforeOrder;
    if (currentPartyOk && !wrongOrderRef) {
      return undefined;
    }
    const bookOrder = await this.createTallyBookOrder(tx, companyId, v, actor);
    if (!bookOrder) return undefined;
    await tx.update(invoices).set({ orderId: bookOrder.id, customerId: bookOrder.customerId }).where(eq(invoices.id, existingInv.id));
    await this.releaseDetachedOrder(tx, currentOrder, v.number, 'Tally books', actor);
    this.diag('info', `INV detached: inv=${v.number} orderRef=${v.orderRef} from=${orderLabel(currentOrder)} -> Tally books (partyOk=${currentPartyOk} numOk=${currentNumOk} beforeOrder=${billBeforeOrder})`);
    return this.writeInvoice(tx, companyId, bookOrder, v, 'tally', actor);
  }

  private async processExistingInvoice(
    tx: Tx,
    companyId: string,
    existingInv: typeof invoices.$inferSelect,
    v: TallyInvoiceVoucher,
    ref: string,
    orderNum: number | null,
    actor: SyncActor,
  ): Promise<boolean | undefined> {
    const [currentOrder] = await tx.select().from(orders).where(eq(orders.id, existingInv.orderId)).for('update');
    if (!currentOrder) return undefined;

    const currentCustomer = await this.orderCustomer(tx, currentOrder);
    const currentPartyOk = this.customerMatchesParty(currentCustomer, v.party, v.gstin);
    const currentNumOk =
      orderNum !== null &&
      (currentOrder.orderNumber === orderNum || parseOrderNumber(currentOrder.tallySoNumber) === orderNum) &&
      matchesFy(currentOrder, ref);

    if (orderNum !== null) {
      const reassigned = await this.tryReassignExistingInvoice({ tx, companyId, existingInv, currentOrder, currentPartyOk, currentNumOk, v, ref, orderNum, actor });
      if (reassigned !== undefined) return reassigned;
    }
    const detached = await this.tryDetachExistingInvoice({ tx, companyId, existingInv, currentOrder, currentPartyOk, currentNumOk, v, orderNum, actor });
    if (detached !== undefined) return detached;

    let targetCurrent = currentOrder;
    if (targetCurrent.status === 'Cancelled' && !fromTallyBooks(targetCurrent) && currentPartyOk && (orderNum === null || currentNumOk)) {
      targetCurrent = (await this.restoreCancelledFromTally(tx, targetCurrent, actor)) ?? targetCurrent;
    }
    if (v.date >= '2026-10-01') {
      this.diag('info', `INV existing: inv=${v.number} date=${v.date} orderRef=${v.orderRef} party=${v.party} current=${orderLabel(targetCurrent, targetCurrent.orderedAt ?? targetCurrent.placedAt)} status=${targetCurrent.status} tally=${fromTallyBooks(targetCurrent)} partyOk=${currentPartyOk} numOk=${currentNumOk} diag=${v.diag ?? ''}`);
    }
    return this.writeInvoice(tx, companyId, targetCurrent, v, 'tally', actor);
  }

  private async upsertTallyProforma(tx: Tx, companyId: string, v: TallyInvoiceVoucher, actor: SyncActor) {
    const [existing] = await tx
      .select()
      .from(tallyProformas)
      .where(eq(tallyProformas.tallyVoucherGuid, v.guid))
      .for('update');
    if (v.cancelled) {
      if (existing && !existing.cancelled) {
        await tx.update(tallyProformas).set({ cancelled: true }).where(eq(tallyProformas.id, existing.id));
      }
      return false;
    }
    const ref = tallyRef(v.orderRef);
    const orderNum = parseOrderNumber(v.orderRef);
    let matchedOrder: OrderRow | undefined;
    if (ref || orderNum !== null) {
      const [candidate, disputed] = await this.orderForInvoice(tx, companyId, ref, orderNum, v.party, v.gstin);
      if (candidate && !disputed && candidate.companyId === companyId) {
        const cust = await this.orderCustomer(tx, candidate);
        if (!gstDifferent(v.gstin, cust?.gstNo) && (!v.party.trim() || this.customerMatchesParty(cust, v.party, v.gstin))) {
          matchedOrder = candidate;
        }
      }
    }
    let customerId = matchedOrder?.customerId ?? existing?.customerId ?? null;
    if (!customerId && v.party.trim()) {
      const name = keyOf(v.party);
      const [cust] = await tx
        .select({ id: customers.id })
        .from(customers)
        .innerJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .where(
          or(
            eq(sql`lower(trim(${customerCompanies.tallyLedgerName}))`, name),
            eq(sql`lower(trim(${customers.business}))`, name),
            ...(v.gstin.trim() ? [eq(sql`upper(${customers.gstNo})`, v.gstin.trim().toUpperCase())] : []),
          ),
        )
        .limit(1);
      customerId = cust?.id ?? null;
    }
    const snapshot = buildTallyInvoiceSnapshot(v, existing?.snapshot) ?? {};
    const values = {
      companyId,
      orderId: matchedOrder?.id ?? existing?.orderId ?? null,
      customerId,
      tallyVoucherGuid: v.guid,
      number: v.number,
      date: istMidnight(v.date),
      orderRef: v.orderRef,
      party: v.party,
      gstin: v.gstin,
      subtotal: v.subtotal,
      discount: v.discount,
      taxable: v.taxable,
      cgst: v.cgst,
      sgst: v.sgst,
      igst: v.igst,
      total: v.total,
      transport: v.transport,
      bookedTo: v.bookedTo,
      lr: v.lr,
      cancelled: false,
      snapshot,
    };
    if (existing) {
      await tx.update(tallyProformas).set(values).where(eq(tallyProformas.id, existing.id));
    } else {
      await tx.insert(tallyProformas).values(values);
      await this.audit.recordAs(tx, actor, created('Proforma', v.number, `Tally sync — Proforma ${v.number} fetched`));
    }
    return !existing;
  }

  private async invoice(tx: Tx, companyId: string, v: TallyInvoiceVoucher, actor: SyncActor) {
    if (v.isProforma) {
      return this.upsertTallyProforma(tx, companyId, v, actor);
    }
    if (v.cancelled) {
      const [known] = await tx.select({ id: invoices.id }).from(invoices).where(eq(invoices.tallyVoucherGuid, v.guid));
      if (known) throw new Rejected(`${v.number} was cancelled in Tally; correct it in the platform by hand`);
      return false;
    }
    const existingInv = await this.findExistingInvoice(tx, companyId, v);
    const orderNum = parseOrderNumber(v.orderRef);
    const ref = tallyRef(v.orderRef);
    if (existingInv) {
      const handled = await this.processExistingInvoice(tx, companyId, existingInv, v, ref, orderNum, actor);
      if (handled !== undefined) return handled;
    }
    if (!orderNum) {
      // While the party has an order packed and waiting (placed on or before this bill's date), a bill with no order number is most likely that order's.
      const waiting = await this.waitingOrder(tx, companyId, v.party, v.gstin, v.date);
      if (waiting !== undefined)
        throw new Rejected(`${v.number} carries no order number, while ${orderLabel(waiting)} of ${v.party} is waiting for its invoice; enter the order number under Order Details in Tally`);
      return this.bookInvoice(tx, companyId, v, actor);
    }
    // An order number another company's order carries is a bill booked in the wrong company: attach refuses it, so the
    // office corrects it rather than it becoming an order here.
    if (await this.orphanedHistory(tx, companyId, ref, orderNum, v.date)) {
      const [named] = await this.orderForInvoice(tx, companyId, ref, orderNum, v.party, v.gstin);
      if (!named || named.companyId === companyId) return this.bookInvoice(tx, companyId, v, actor);
    }
    return this.attach(tx, companyId, v, 'tally', actor);
  }

  private async createTallyBookOrder(tx: Tx, companyId: string, v: TallyInvoiceVoucher, actor: SyncActor): Promise<OrderRow | undefined> {
    // Only a party the platform has as this company's customer (read from Tally's Sundry Debtors) is booked; a cash sale or
    // a bill to a ledger that is no customer stays Tally's own.
    const name = keyOf(v.party);
    if (!name) return undefined;
    const [customer] = await tx
      .select({ id: customers.id, agentId: customerCompanies.agentId })
      .from(customers)
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)))
      .where(or(eq(sql`lower(trim(${customerCompanies.tallyLedgerName}))`, name), eq(sql`lower(trim(${customers.business}))`, name)))
      .limit(1);
    if (!customer) return undefined;
    const lines = await v.lines.reduce<
      Promise<Array<{ product: { id: string; gstRate: number }; line: TallyInvoiceVoucher['lines'][number] }>>
    >(
      (chain, line) =>
        chain.then(async (acc) => {
          const itemKey = line.item.trim().toLowerCase();
          const [product] = await tx
            .select({ id: products.id, gstRate: products.gstRate })
            .from(products)
            .where(
              and(
                eq(products.companyId, companyId),
                or(
                  eq(sql`lower(trim(${products.name}))`, itemKey),
                  eq(sql`lower(trim(${products.tallyName}))`, itemKey),
                  eq(sql`lower(trim(${products.shortNo}))`, itemKey),
                ),
              ),
            )
            .limit(1);
          if (!product) throw new Rejected(`${v.number} bills the item ${line.item}, which isn't a product on the platform yet; it comes in once the item is read from Tally`);
          return [...acc, { product, line }];
        }),
      Promise.resolve([]),
    );
    const { rows } = await tx.execute<{ n: number }>(sql`select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${companyId}`);
    const invAgentId = await this.agentNamed(tx, companyId, v.agentName ?? '');
    if (invAgentId && !customer.agentId) {
      await tx
        .update(customerCompanies)
        .set({ agentId: invAgentId })
        .where(and(eq(customerCompanies.customerId, customer.id), eq(customerCompanies.companyId, companyId)));
    }
    const [order] = await tx
      .insert(orders)
      .values({
        number: Number(rows[0]!.n),
        // A sale billed straight in Tally without a Sales Order stays out of the Sales Order number sequence so it never steals a Tally SO number.
        orderNumber: null,
        companyId,
        customerId: customer.id,
        agentId: invAgentId ?? customer.agentId ?? null,
        status: 'Approved',
        placedAt: new Date(v.date),
        // A sale billed straight in Tally has no request behind it; the bill's own date is when it became an order.
        orderedAt: new Date(v.date),
        placedBy: `Tally (${v.party})`,
        subtotal: v.subtotal,
        discountPct: v.subtotal ? round2((v.discount / v.subtotal) * 100) : 0,
        discount: v.discount,
        proformaDiscount: 0,
        taxable: v.taxable,
        cgst: v.cgst,
        sgst: v.sgst,
        igst: v.igst,
        total: v.total,
      })
      .returning();
    await lines.reduce<Promise<void>>(
      (chain, { product, line }, position) =>
        chain.then(async () => {
          await tx.insert(orderItems).values({
            orderId: order!.id,
            position,
            productId: product.id,
            qty: line.qty || 1,
            price: line.rate || line.amount || 0,
            gstRate: product.gstRate ?? 5,
            lineStatus: 'approved',
          });
        }),
      Promise.resolve(),
    );
    await tx.insert(orderEvents).values({ orderId: order!.id, state: 'Approved', note: `Imported from Tally invoice ${v.number}`, actorId: null });
    await this.audit.recordAs(tx, actor, created('Orders', orderLabel(order!, order!.placedAt), 'Tally sync — order from an invoice raised in Tally'));
    return order!;
  }

  // A sale billed in Tally without a Sales Order (a sale made off the platform, or years of old bills) becomes an order of
  // Tally's books with its invoice, so the party's invoices, payments and outstanding on the platform
  // match Tally's. Its lines are the goods the invoice bills; an item the platform doesn't have yet holds it back until it does.
  private async bookInvoice(tx: Tx, companyId: string, v: TallyInvoiceVoucher, actor: SyncActor) {
    const order = await this.createTallyBookOrder(tx, companyId, v, actor);
    if (!order) {
      this.diag('info', `INV bookInvoice skipped (no customer match): inv=${v.number} date=${v.date} orderRef=${v.orderRef} party=${v.party} diag=${v.diag ?? ''}`);
      return false;
    }
    this.diag('info', `INV bookInvoice: inv=${v.number} date=${v.date} orderRef=${v.orderRef} party=${v.party} -> ${orderLabel(order)} diag=${v.diag ?? ''}`);
    return this.writeInvoice(tx, companyId, order, v, 'tally', actor);
  }

  // A history pull meets years of bills the platform never placed an order for. Older than this company's oldest order
  // and naming none of its orders in that financial year, a bill is the mill's own trade: it is left out rather than filling the error log.
  private async orphanedHistory(tx: Tx, companyId: string, ref: string, number: number | null, date: string) {
    if (ref) {
      const [byRef] = await tx
        .select({ id: orders.id, tallySoNumber: orders.tallySoNumber, orderedAt: orders.orderedAt, placedAt: orders.placedAt })
        .from(orders)
        .where(and(eq(orders.companyId, companyId), eq(orders.tallySoRef, ref)))
        .limit(1);
      if (byRef && matchesFy(byRef, ref)) return false;
    }
    if (number !== null) {
      const candidates = await tx
        .select({ id: orders.id, tallySoNumber: orders.tallySoNumber, orderedAt: orders.orderedAt, placedAt: orders.placedAt })
        .from(orders)
        .where(and(eq(orders.companyId, companyId), or(eq(orders.orderNumber, number), ...(ref ? [eq(orders.tallySoNumber, ref)] : []))));
      if (candidates.some((row) => matchesFy(row, ref))) return false;
    }
    const [first] = await tx.select({ at: min(orders.placedAt) }).from(orders).where(eq(orders.companyId, companyId));
    return first?.at !== null && first?.at !== undefined && istMidnight(date) < first.at;
  }

  private async applyReceiptShare(
    tx: Tx,
    v: TallyReceiptVoucher,
    receivedAt: Date,
    share: { number: string; amount: number },
    found: (typeof invoices.$inferSelect)[],
    touched: Set<string>,
  ) {
    const inv = found.find((row) => row.number === share.number)!;
    const current = await tx.select().from(payments).where(eq(payments.invoiceId, inv.id));
    const mine = current.find((p) => p.tallyVoucherGuid === v.guid);
    const typed = mine
      ? undefined
      : current.find((p) => !p.tallyVoucherGuid && p.ref.trim().toLowerCase() === v.ref.trim().toLowerCase() && p.amount === share.amount);
    const others = round2(current.filter((p) => p !== mine && p !== typed).reduce((sum, p) => sum + p.amount, 0));
    if (round2(others + share.amount) > inv.total)
      throw new Rejected(`${v.number} pays ${INR(share.amount)} on ${inv.number}, more than its balance of ${INR(round2(inv.total - others))}`);
    const fromTally = mine ? mine.recordedById === null || mine.notes.startsWith('Tally receipt') : false;
    const notes = v.narration?.trim() || `Tally receipt ${v.number}`;
    if (mine) {
      await tx
        .update(payments)
        .set({ ...(fromTally ? { method: v.method, ref: v.ref || v.number, notes } : {}), amount: share.amount, receivedAt })
        .where(eq(payments.id, mine.id));
    } else if (typed) {
      await tx.update(payments).set({ tallyVoucherGuid: v.guid }).where(eq(payments.id, typed.id));
    } else {
      await tx
        .insert(payments)
        .values({
          invoiceId: inv.id,
          method: v.method,
          ref: v.ref || v.number,
          amount: share.amount,
          receivedAt,
          notes,
          tallyVoucherGuid: v.guid,
        });
    }
    touched.add(inv.id);
  }

  // Each bill-wise line of a receipt becomes a payment on that invoice; a receipt the office already typed in is linked, not doubled.
  private async receipt(tx: Tx, companyId: string, v: TallyReceiptVoucher, actor: SyncActor, runId: string | null = null) {
    const bills = v.cancelled ? [] : v.bills.filter((bill) => bill.amount > 0);
    const found = bills.length
      ? await tx
          .select()
          .from(invoices)
          .where(
            and(
              eq(invoices.companyId, companyId),
              inArray(
                invoices.number,
                bills.map((b) => b.number),
              ),
              ne(invoices.source, 'app'),
            ),
          )
          .for('update')
      : [];
    // A bill still in the error log waits for its invoice; one the platform never had belongs to a sale made off it.
    const missing = bills.filter((bill) => !found.some((inv) => inv.number === bill.number)).map((bill) => bill.number);
    const pending = missing.length
      ? await tx
          .select({ ref: tallyErrors.ref })
          .from(tallyErrors)
          .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.kind, 'invoice'), inArray(tallyErrors.ref, missing), isNull(tallyErrors.resolvedAt)))
      : [];
    if (pending.length) throw new Rejected(`${v.number} settles ${pending.map((e) => e.ref).join(', ')}, which the platform doesn't have yet`);
    const shares = bills.filter((bill) => found.some((inv) => inv.number === bill.number));
    const [known] = await tx.select({ id: payments.id }).from(payments).where(eq(payments.tallyVoucherGuid, v.guid)).limit(1);
    if (!known && !shares.length) {
      if (v.cancelled) return;
      const reason =
        bills.length > 0
          ? 'bill_not_found'
          : /on\s*account/i.test(v.narration ?? '')
            ? 'on_account'
            : 'no_bill_reference';
      const unmatchedBills = bills.map((b) => b.number);
      const amount = v.amount !== undefined ? round2(v.amount) : round2(bills.reduce((sum, b) => sum + b.amount, 0));
      const message =
        reason === 'bill_not_found'
          ? `Unlinked receipt ${v.number} (${reason}) for ${v.party || 'unknown party'} on ${v.date} — bills not found: ${unmatchedBills.join(', ')}`
          : `Unlinked receipt ${v.number} (${reason}) for ${v.party || 'unknown party'} on ${v.date}`;
      const trimmedPayload = {
        guid: v.guid,
        number: v.number,
        date: v.date,
        party: v.party,
        narration: v.narration ?? '',
        bills: v.bills.map((b) => ({ name: b.number, amount: b.amount })),
        reason,
        amount,
        unmatchedBills,
      };
      await this.log(runId, companyId, 'receipt', v.number, message, trimmedPayload, tx);
      return 'unlinked' as const;
    }

    // Shares taken off the receipt in Tally, or the whole receipt when cancelled, come off their invoices.
    const dropped = await tx
      .delete(payments)
      .where(and(eq(payments.tallyVoucherGuid, v.guid), found.length ? notInArray(payments.invoiceId, found.map((inv) => inv.id)) : sql`true`))
      .returning({
        id: payments.id,
        invoiceId: payments.invoiceId,
        ref: payments.ref,
        amount: payments.amount,
        method: payments.method,
        receivedAt: payments.receivedAt,
        createdAt: payments.createdAt,
        recordedById: payments.recordedById,
        tallyVoucherGuid: payments.tallyVoucherGuid,
        notes: payments.notes,
      });
    for (const row of dropped) {
      await this.audit.recordAs(
        tx,
        actor,
        changed(
          'Payments',
          row.ref,
          {
            id: row.id,
            invoiceId: row.invoiceId,
            amount: row.amount,
            method: row.method,
            receivedAt: row.receivedAt.toISOString(),
            createdAt: row.createdAt.toISOString(),
            recordedById: row.recordedById,
            tallyVoucherGuid: row.tallyVoucherGuid,
            notes: row.notes,
          },
          { amount: 0, deletedAt: new Date().toISOString() },
          v.cancelled ? 'Tally sync — receipt cancelled in Tally' : 'Tally sync — receipt bill allocation removed',
        ),
      );
    }
    const touched = new Set(dropped.map((row) => row.invoiceId));
    const receivedAt = receiptReceivedAt(v.date, v.updatedAt);
    await shares.reduce(
      (chain, share) => chain.then(() => this.applyReceiptShare(tx, v, receivedAt, share, found, touched)),
      Promise.resolve(),
    );
    await [...touched].reduce(
      (chain, invoiceId) => chain.then(() => this.settle(tx, invoiceId, actor)),
      Promise.resolve(),
    );
  }

  private async restoreCancelledFromTally(tx: Tx, order: OrderRow, actor: SyncActor): Promise<OrderRow | null> {
    if (order.withdrawnAt) return null;
    const events = await tx
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(desc(orderEvents.at));
    const cancelEvent = events.find((e) => e.state === 'Cancelled');
    const noteLower = cancelEvent?.note.toLowerCase() ?? '';
    const isDeletedNote = (text: string) => text.includes('deleted in tally') || text.includes('deleted from tally');
    const isTallyDeletion =
      isDeletedNote(noteLower) &&
      (cancelEvent!.actorId === null || noteLower.startsWith('deleted in tally') || noteLower.startsWith('deleted from tally'));
    const fallbackReason = !cancelEvent && isDeletedNote(order.rejectReason.toLowerCase());
    if (!isTallyDeletion && !fallbackReason) return null;
    const priorEvent = cancelEvent
      ? events.find((e) => e.at < cancelEvent.at && e.state !== 'Cancelled')
      : events.find((e) => e.state !== 'Cancelled');
    let restoredStatus = (priorEvent?.state ?? 'Approved') as OrderStatus;
    if (restoredStatus === 'Pending Approval' && (order.orderNumber != null || order.tallySoNumber != null)) {
      restoredStatus = 'Approved';
    }
    await tx
      .update(orders)
      .set({ status: restoredStatus, rejectReason: '', version: order.version + 1 })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({
      orderId: order.id,
      state: restoredStatus,
      note: `Restored status to ${restoredStatus} — voucher found active in Tally`,
      actorId: null,
    });
    await this.audit.recordAs(tx, actor, changed('Orders', orderLabel(order), { status: 'Cancelled' }, { status: restoredStatus }, 'Restored from Tally — voucher found active in Tally'));
    this.diag('info', `Order restored from Tally-deleted cancellation: ${orderLabel(order, order.orderedAt ?? order.placedAt)} -> ${restoredStatus}`);
    return { ...order, status: restoredStatus, rejectReason: '', version: order.version + 1 };
  }

  private async findOrderForSalesVoucher(tx: Tx, companyId: string, v: TallySalesOrderVoucher, ref: string): Promise<OrderRow | undefined> {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.companyId, companyId), eq(orders.tallySoGuid, v.guid)))
      .for('update');
    if (order) return order;

    const [elsewhere] = await tx
      .select({ number: orders.number, orderNumber: orders.orderNumber, companyId: orders.companyId })
      .from(orders)
      .where(eq(orders.tallySoGuid, v.guid))
      .limit(1);
    if (elsewhere) {
      throw new Rejected(
        `Sales Order ${v.number} is already order ${orderLabel(elsewhere)} in ${await this.companyName(tx, elsewhere.companyId)}; both companies read the same Tally books, so check the company names before syncing`,
      );
    }

    const orderNum = parseOrderNumber(v.orderNo) ?? parseOrderNumber(v.orderRef) ?? parseOrderNumber(v.number);
    if (orderNum === null || !v.party.trim()) return undefined;
    // Always check numbered orders (order_number = orderNum) BEFORE any unnumbered request/invoice placeholder (number = orderNum);
    // otherwise an unrelated Tally invoice placeholder with the same `number` shadows the real order and creates duplicates.
    const candidates = await tx
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.companyId, companyId),
          or(eq(orders.orderNumber, orderNum), and(isNull(orders.orderNumber), eq(orders.number, orderNum))),
        ),
      )
      .orderBy(desc(sql`${orders.orderNumber} is not null`), desc(orders.placedAt))
      .limit(10)
      .for('update');
    const fyTag = ref || v.number;
    const orderedCandidates = fyOfRef(fyTag)
      ? candidates.filter((byNum) => matchesFy(byNum, fyTag))
      : candidates;
    for (const byNum of orderedCandidates) {
      const another = byNum.tallySoGuid != null && byNum.tallySoRef != null && byNum.tallySoRef !== ref;
      if (!another && (await this.salesOrderPartyMatches(tx, byNum, v.party))) return byNum;
    }
    return undefined;
  }

  private async salesOrderPartyMatches(tx: Tx, order: OrderRow, tallyParty: string): Promise<boolean> {
    // Respect instance-level orderParty stubs in unit tests; otherwise match both customer business and Tally ledger name.
    if (Object.hasOwn(this, 'orderParty')) {
      return sameName(await this.orderParty(tx, order), tallyParty);
    }
    return this.customerMatchesParty(await this.orderCustomer(tx, order), tallyParty);
  }

  private async isVoucherNoFree(tx: Tx, companyId: string, voucherNo: string, excludeOrderId?: string): Promise<boolean> {
    const trimmed = voucherNo.trim();
    if (!trimmed) return false;
    const [taken] = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(
        excludeOrderId
          ? and(eq(orders.companyId, companyId), eq(orders.voucherNo, trimmed), ne(orders.id, excludeOrderId))
          : and(eq(orders.companyId, companyId), eq(orders.voucherNo, trimmed)),
      )
      .limit(1);
    return !taken;
  }

  private async cancelSettledSalesOrderInTally(tx: Tx, companyId: string, order: OrderRow, v: TallySalesOrderVoucher) {
    const [party] = await tx
      .select({ business: customers.business, tallyGuid: customerCompanies.tallyGuid, tallyLedgerName: customerCompanies.tallyLedgerName })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, companyId)))
      .where(eq(orders.id, order.id));
    let name = '';
    if (party) {
      name = party.tallyGuid && party.tallyLedgerName ? party.tallyLedgerName : party.business;
    }
    if (sameName(name, v.party)) await enqueue(tx, companyId, 'sales_order', order.id, 'cancel');
  }

  private async resolveAndAssignOrderNumber(tx: Tx, companyId: string, order: OrderRow, v: TallySalesOrderVoucher): Promise<number | undefined> {
    if (order.orderNumber != null && parseOrderNumber(v.number) === order.orderNumber) return undefined;
    const tallyNo = parseOrderNumber(v.orderNo) ?? parseOrderNumber(v.orderRef) ?? parseOrderNumber(v.number);
    if (tallyNo === null || tallyNo === order.orderNumber) return undefined;
    const [taken] = await tx
      .select({ id: orders.id, tallySoNumber: orders.tallySoNumber, placedBy: orders.placedBy, status: orders.status })
      .from(orders)
      .where(and(eq(orders.companyId, companyId), eq(orders.orderNumber, tallyNo), ne(orders.id, order.id)))
      .limit(1);
    if (!taken) return tallyNo;
    const conflictTallyNo = taken.tallySoNumber ? parseOrderNumber(taken.tallySoNumber) : null;
    const isPlaceholderOrSettled =
      taken.tallySoNumber === null && (fromTallyBooks(taken) || taken.status === 'Cancelled' || taken.status === 'Rejected');
    if ((conflictTallyNo !== null && conflictTallyNo !== tallyNo) || isPlaceholderOrSettled) {
      await tx.update(orders).set({ orderNumber: null }).where(eq(orders.id, taken.id));
      return tallyNo;
    }
    return undefined;
  }

  private async linkExistingSalesOrder(tx: Tx, companyId: string, initialOrder: OrderRow, v: TallySalesOrderVoucher, ref: string, actor: SyncActor) {
    let order = initialOrder;
    const [unsettled] = await tx
      .select({ id: tallyOutbox.id })
      .from(tallyOutbox)
      .where(
        and(
          eq(tallyOutbox.companyId, companyId),
          eq(tallyOutbox.kind, 'sales_order'),
          eq(tallyOutbox.refId, order.id),
          ne(tallyOutbox.action, 'create'),
          or(eq(tallyOutbox.status, 'pending'), eq(tallyOutbox.status, 'picked'), eq(tallyOutbox.status, 'failed')),
        ),
      )
      .limit(1);
    let settled = order.status === 'Rejected' || order.status === 'Cancelled';
    if (order.status === 'Cancelled') {
      const restored = await this.restoreCancelledFromTally(tx, order, actor);
      if (restored) {
        order = restored;
        settled = false;
      }
    }
    // Do not overwrite packed/invoiced items or totals when linking an unlinked historical Sales Order for the first time.
    const firstLinkAfterPacking = !order.tallySoGuid && (order.partial || POST_PACK_STATUSES.has(order.status));
    if (!firstLinkAfterPacking && !unsettled && !settled) await this.applySalesOrderEdit(tx, order, v, actor);
    if (settled) await this.cancelSettledSalesOrderInTally(tx, companyId, order, v);

    const orderNumberUpdate = await this.resolveAndAssignOrderNumber(tx, companyId, order, v);
    const shouldHealVoucher = !order.voucherNo || isPlaceholderVoucher(order.voucherNo);
    const healedVoucherNo =
      shouldHealVoucher && v.number && (await this.isVoucherNoFree(tx, companyId, v.number, order.id)) ? v.number : undefined;

    await tx
      .update(orders)
      .set({
        ...(orderNumberUpdate !== undefined ? { orderNumber: orderNumberUpdate } : {}),
        tallySoGuid: v.guid,
        tallySoNumber: v.number,
        ...(healedVoucherNo !== undefined ? { voucherNo: healedVoucherNo } : {}),
        tallySoRef: ref || order.tallySoRef,
        tallySoMasterId: v.masterId ?? order.tallySoMasterId,
        tallySoAlterId: v.alterId ?? order.tallySoAlterId,
        tallySoSyncedAt: new Date(),
        tallySoNarration: v.narration || order.tallySoNarration,
      })
      .where(eq(orders.id, order.id));
    await tx
      .update(tallyOutbox)
      .set({ status: 'done', doneAt: new Date(), result: `Sales Order ${v.number}` })
      .where(and(eq(tallyOutbox.companyId, companyId), eq(tallyOutbox.kind, 'sales_order'), eq(tallyOutbox.refId, order.id), inArray(tallyOutbox.status, ['pending', 'picked'])));
    await tx
      .update(tallyOutbox)
      .set({ status: 'done', doneAt: new Date(), result: `Sales Order ${v.number}` })
      .where(and(eq(tallyOutbox.companyId, companyId), eq(tallyOutbox.kind, 'sales_order'), eq(tallyOutbox.refId, order.id), eq(tallyOutbox.action, 'create'), eq(tallyOutbox.status, 'failed')));

    if (v.preClosed && order.status !== 'Closed' && order.status !== 'Cancelled' && order.status !== 'Rejected') {
      await closeOrderInvoices(tx, order.id, new Date());
      await this.move(
        tx,
        order,
        { status: 'Closed' },
        v.preCloseReason ? `Pre-closed in Tally (${v.preCloseReason})` : 'Pre-closed in Tally',
        actor,
        'Tally sync — pre-closed',
      );
    }

    const refs = [
      ...new Set([orderRef(orderNoOf(order), order.placedAt), orderRef(orderNoOf(order)), orderRef(order.number, order.placedAt), orderRef(order.number), v.orderRef, v.number].filter(Boolean)),
    ];
    await tx
      .update(tallyErrors)
      .set({ resolvedAt: new Date(), resolution: 'Synced from Tally' })
      .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.kind, 'sales_order'), inArray(tallyErrors.ref, refs), isNull(tallyErrors.resolvedAt)));
  }

  private async salesOrder(tx: Tx, companyId: string, v: TallySalesOrderVoucher, actor: SyncActor) {
    // A Sales Order cancelled in Tally takes its order off the platform's books.
    if (v.cancelled) return this.cancelSalesOrder(tx, companyId, v, actor);

    const ref = refOf(v);
    const order = await this.findOrderForSalesVoucher(tx, companyId, v, ref);
    if (order) {
      await this.linkExistingSalesOrder(tx, companyId, order, v, ref, actor);
      return true;
    }

    // 3. No order carries this voucher, so it was raised in Tally itself: it becomes an order here too,
    //    under the party Tally bills, so both apps show every Sales Order.
    if (!v.party.trim()) throw new Rejected(`Sales Order ${v.number} has no party in Tally; name its party there`);
    const customer = await this.customerFor(tx, companyId, v.party);

    // The order carries the ORD number Tally's Order No. names, when none of this company's orders holds it; a mill restarts
    // that number each year, so a clash sends it to the end of the series instead. Its request number only seats it in the
    // request series — the office never asked for this order, Tally raised it.
    const { rows } = await tx.execute<{ n: number }>(sql`select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${companyId}`);
    const requestNum = Number(rows[0]!.n);
    // When a brand-new Sales Order originates directly in Tally, prefer Tally's own Voucher Number so Order No. === Voucher No.
    const orderNum = parseOrderNumber(v.number) ?? parseOrderNumber(v.orderNo) ?? parseOrderNumber(v.orderRef);
    let targetNum = await nextOrderNumber(tx, companyId);
    if (orderNum !== null) {
      const [held] = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(and(eq(orders.companyId, companyId), eq(orders.orderNumber, orderNum)))
        .limit(1);
      if (!held) targetNum = orderNum;
    }

    // The order is booked at the value of the goods Tally's lines carry; a discount and the tax rows the accountant typed
    // on the voucher in Tally ride on it exactly as he left them — the platform never invents a rate here.
    const goods = round2(v.lines.reduce((sum, line) => sum + line.amount, 0));
    const subtotal = goods || v.total;
    const discount = Math.min(round2(v.discount), subtotal);
    const taxable = round2(subtotal - discount);
    const tax = round2(v.cgst + v.sgst + v.igst);
    const total = goods ? round2(taxable + tax) : v.total;
    const importedVoucherNo = v.number && (await this.isVoucherNoFree(tx, companyId, v.number)) ? v.number : null;
    const activeCompanyOffers = discount === 0 ? await this.activeOffersFor(tx, companyId) : [];
    const evaledOffers = discount === 0 ? evaluateOffers(activeCompanyOffers, subtotal, 'Normal') : null;
    const vAgentId = await this.agentNamed(tx, companyId, v.agent);
    if (vAgentId && !customer.agentId) {
      await tx
        .update(customerCompanies)
        .set({ agentId: vAgentId })
        .where(and(eq(customerCompanies.customerId, customer.id), eq(customerCompanies.companyId, companyId)));
    }
    const [newOrder] = await tx
      .insert(orders)
      .values({
        number: requestNum,
        orderNumber: targetNum,
        ...(importedVoucherNo ? { voucherNo: importedVoucherNo } : {}),
        companyId,
        customerId: customer.id,
        // The agent typed on the voucher, auto-imported if new to this company, else the party's own.
        agentId: vAgentId ?? customer.agentId ?? null,
        status: v.preClosed ? 'Closed' : 'Approved',
        placedAt: new Date(v.date),
        // A Sales Order read out of the books was approved there, not here: the date the voucher carries is its order date.
        orderedAt: new Date(v.date),
        placedBy: `Tally (${v.party})`,
        tallySoGuid: v.guid,
        tallySoNumber: v.number,
        tallySoRef: ref || null,
        tallySoMasterId: v.masterId ?? null,
        tallySoAlterId: v.alterId ?? null,
        tallySoSyncedAt: new Date(),
        tallySoNarration: v.narration || '',
        subtotal,
        discountPct: discount > 0 ? (subtotal ? round2((discount / subtotal) * 100) : 0) : (evaledOffers?.discountPct ?? 0),
        discount,
        discountOfferId: evaledOffers?.discountOffer?.id ?? null,
        discountLabel: evaledOffers?.discountLabel ?? null,
        appliedOffers: evaledOffers?.applied ?? [],
        proformaDiscount: 0,
        taxable,
        cgst: v.cgst,
        sgst: v.sgst,
        igst: v.igst,
        total,
      })
      .returning({ id: orders.id });

    if (v.lines && v.lines.length > 0) {
      await v.lines.reduce<Promise<void>>(
        (chain, line, i) =>
          chain.then(async () => {
            const itemKey = line.item.trim().toLowerCase();
            const [prod] = await tx
              .select({ id: products.id, gstRate: products.gstRate })
              .from(products)
              .where(
                and(
                  eq(products.companyId, companyId),
                  or(
                    eq(sql`lower(trim(${products.name}))`, itemKey),
                    eq(sql`lower(trim(${products.tallyName}))`, itemKey),
                    eq(sql`lower(trim(${products.shortNo}))`, itemKey),
                  ),
                ),
              )
              .limit(1);
            // A line is never booked as some other product: the voucher waits, and comes in on the retry after the item does.
            if (!prod) throw new Rejected(`Sales Order ${v.number} has the item ${line.item}, which isn't a product on the platform yet; it comes in once the item is read from Tally`);
            await tx.insert(orderItems).values({
              orderId: newOrder!.id,
              position: i,
              productId: prod.id,
              qty: line.qty || 1,
              price: line.rate || line.amount || 0,
              gstRate: prod.gstRate ?? 5,
              lineStatus: 'approved',
            });
          }),
        Promise.resolve(),
      );
    }

    await tx.insert(orderEvents).values({
      orderId: newOrder!.id,
      state: v.preClosed ? 'Closed' : 'Approved',
      note: v.preClosed
        ? v.preCloseReason
          ? `Imported from Tally Sales Order ${v.number} (Pre-closed: ${v.preCloseReason})`
          : `Imported from Tally Sales Order ${v.number} (Pre-closed)`
        : `Imported from Tally Sales Order ${v.number}`,
      actorId: null,
    });

    await this.audit.recordAs(tx, actor, created('Orders', formatOrderRef(targetNum, v.date), 'Imported from Tally'));
    return true;
  }

  // The name Tally knows an order's party by: the ledger it is linked to, else the business name.
  private async orderParty(tx: Tx, order: OrderRow) {
    return (await this.orderCustomer(tx, order))?.name ?? '';
  }

  // The party behind an order, as Tally bills it and as the platform holds its GSTIN.
  private async orderCustomer(tx: Tx, order: Pick<OrderRow, 'id' | 'customerId' | 'companyId'>) {
    const [row] = await tx
      .select({ business: customers.business, gstNo: customers.gstNo, tallyGuid: customerCompanies.tallyGuid, tallyLedgerName: customerCompanies.tallyLedgerName })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, order.companyId)))
      .where(eq(orders.id, order.id));
    return row
      ? {
          business: row.business,
          ledgerName: row.tallyLedgerName ?? '',
          name: row.tallyGuid && row.tallyLedgerName ? row.tallyLedgerName : row.business,
          gstNo: row.gstNo,
        }
      : undefined;
  }

  private customerMatchesParty(
    billed: { business: string; ledgerName: string; name: string; gstNo: string | null } | undefined,
    party?: string,
    gstin?: string,
  ): boolean {
    if (!billed) return false;
    if (gstDifferent(gstin, billed.gstNo)) return false;
    if (gstEqual(gstin, billed.gstNo)) return true;
    if (!party?.trim()) return true;
    return sameName(party, billed.business) || (Boolean(billed.ledgerName) && sameName(party, billed.ledgerName));
  }

  // The customer Tally bills under this party name, added here when this company doesn't have it yet, as the ledger sync adds one:
  // a party Tally names must never keep one of its Sales Orders out of the app.
  private async customerFor(tx: Tx, companyId: string, party: string) {
    const name = party.trim();
    const [known] = await tx
      .select({ id: customers.id, agentId: customerCompanies.agentId })
      .from(customers)
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId)))
      .where(or(eq(sql`lower(trim(${customers.business}))`, keyOf(name)), eq(sql`lower(trim(${customerCompanies.tallyLedgerName}))`, keyOf(name))))
      .limit(1);
    if (known) return known;
    const loginId = await this.credentials.nextLoginId(tx, 'customer');
    const { passwordHash } = await this.credentials.temporaryPassword('customer');
    const [user] = await tx.insert(users).values({ kind: 'customer', loginId, passwordHash }).returning({ id: users.id });
    const [row] = await tx
      .insert(customers)
      .values({ userId: user!.id, business: name, contact: name, mobile: '—', city: '—', address: '—' })
      .returning({ id: customers.id });
    await tx.insert(customerCompanies).values({ customerId: row!.id, companyId, tallyLedgerName: name, tallySyncedAt: new Date() });
    await this.audit.recordAs(tx, await this.actor(companyId), created('Customers', name, 'Tally sync — customer added from a Sales Order'));
    return { id: row!.id, agentId: null as string | null };
  }

  // An edit made to a Sales Order in Tally follows onto the order it was raised from: the party it is billed to, its Dispatch
  // Details (Transporter, Delivery Place, Line / Agent) and its lines are all taken as Tally holds them.
  private async applySalesOrderEdit(tx: Tx, order: OrderRow, v: TallySalesOrderVoucher, actor: SyncActor) {
    const header = await this.applySalesOrderHeader(tx, order, v);
    const lines = v.lines.length > 0 ? await this.applySalesOrderLines(tx, order, v) : false;
    if (!header && !lines) return;
    const totals = await this.restateOrder(tx, order);
    await tx.insert(orderEvents).values({ orderId: order.id, state: order.status, note: `Sales Order ${v.number} edited in Tally`, actorId: null });
    await this.audit.recordAs(tx, actor, changed('Orders', orderLabel(order, order.placedAt), { total: order.total }, { total: totals.total }, 'Tally sync — sales order updated'));
  }

  private async resolveHeaderOrderNumber(tx: Tx, order: OrderRow, v: TallySalesOrderVoucher): Promise<number | undefined> {
    const tallyNo = parseOrderNumber(v.orderNo) ?? parseOrderNumber(v.orderRef) ?? (order.orderNumber == null ? parseOrderNumber(v.number) : null);
    if (tallyNo === null || tallyNo === order.orderNumber) return undefined;
    const [taken] = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.companyId, order.companyId), eq(orders.orderNumber, tallyNo), ne(orders.id, order.id)))
      .limit(1);
    return taken ? undefined : tallyNo;
  }

  private async applyHeaderContactFields(
    tx: Tx,
    order: OrderRow,
    current: { business: string; address: string; agentName: string | null; assignment: typeof customerCompanies.$inferSelect },
    v: TallySalesOrderVoucher,
    next: Partial<OrderRow>,
  ) {
    const party = current.assignment.tallyGuid && current.assignment.tallyLedgerName ? current.assignment.tallyLedgerName : current.business;
    if (keyOf(v.party) && !sameName(v.party, party)) {
      const moved = await this.customerFor(tx, order.companyId, v.party);
      if (moved.id !== order.customerId) {
        next.customerId = moved.id;
        next.agentId = moved.agentId ?? null;
      }
    }
    const fields = salesOrderFields(order, current.address, current.agentName);
    const transporter = tallyTransporter({ transport: v.transporter.trim() });
    if (transporter && transporter !== fields.transporterName) next.transport = transporter;
    if (v.deliveryPlace.trim() && v.deliveryPlace.trim() !== fields.deliveryPlace) next.deliveryPlace = v.deliveryPlace.trim();
    if (v.agent.trim() && v.agent.trim() !== fields.lineAgentName) {
      const named = await this.agentNamed(tx, order.companyId, v.agent);
      if (named) next.agentId = named;
    }
  }

  // What the app would write for the order as it stands; anything Tally holds differently was typed in Tally and is taken back here.
  private async applySalesOrderHeader(tx: Tx, order: OrderRow, v: TallySalesOrderVoucher) {
    const [current] = await tx
      .select({ business: customers.business, address: customers.address, agentName: agents.name, assignment: customerCompanies })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(agents, eq(agents.id, orders.agentId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, orders.companyId)))
      .where(eq(orders.id, order.id));
    if (!current) return false;
    const next: Partial<OrderRow> = {};
    const nextOrderNumber = await this.resolveHeaderOrderNumber(tx, order, v);
    if (nextOrderNumber !== undefined) next.orderNumber = nextOrderNumber;
    await this.applyHeaderContactFields(tx, order, current, v, next);
    if (!Object.keys(next).length) return false;
    Object.assign(order, next, { version: order.version + 1 });
    await tx.update(orders).set({ ...next, version: order.version }).where(eq(orders.id, order.id));
    return true;
  }

  // The company's agent a voucher's Agent field names; auto-imports into this company when new.
  private async agentNamed(tx: Tx, companyId: string, name: string) {
    const clean = name.trim();
    if (!clean || /^(direct|none|na|n\/a|-)$/i.test(clean)) return null;
    const [named] = await tx
      .select({ id: agents.id })
      .from(agents)
      .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
      .where(eq(sql`lower(trim(${agents.name}))`, keyOf(clean)))
      .limit(1);
    if (named) return named.id;

    const loginId = await this.credentials.nextLoginId(tx, 'agent');
    const { passwordHash } = await this.credentials.temporaryPassword('agent');
    const [user] = await tx
      .insert(users)
      .values({ kind: 'agent', loginId, passwordHash })
      .returning({ id: users.id });
    const [newAgent] = await tx
      .insert(agents)
      .values({
        userId: user!.id,
        name: clean,
        agency: '',
        gstPan: '',
        mobile: '—',
        territory: '',
        address: '',
        commissionPct: 0,
        joinedOn: istDate(Date.now()),
      })
      .returning({ id: agents.id });
    await tx
      .insert(agentCompanies)
      .values({ agentId: newAgent!.id, companyId })
      .onConflictDoNothing();
    return newAgent!.id;
  }

  private async applySingleSalesOrderLine(
    tx: Tx,
    order: OrderRow,
    line: TallySalesOrderVoucher['lines'][number],
    unused: { id: string; qty: number; price: number; name: string; tallyName: string | null }[],
    state: { changedLines: boolean; unmatched: number; position: number },
  ) {
    const key = (name: string) => name.trim().toLowerCase();
    const at = unused.findIndex((row) => key(row.name) === key(line.item) || (row.tallyName !== null && key(row.tallyName) === key(line.item)));
    if (at >= 0) {
      const [row] = unused.splice(at, 1);
      if (round2(row!.qty) !== round2(line.qty) || round2(row!.price) !== round2(line.rate)) {
        await tx.update(orderItems).set({ qty: line.qty, price: line.rate }).where(eq(orderItems.id, row!.id));
        state.changedLines = true;
      }
      return;
    }
    // A line added in Tally names its stock item; one this platform doesn't know is left out and blocks none of the rest.
    const [product] = await tx
      .select({ id: products.id, gstRate: products.gstRate })
      .from(products)
      .where(
        and(
          eq(products.companyId, order.companyId),
          isNull(products.deletedAt),
          or(eq(sql`lower(${products.name})`, key(line.item)), eq(sql`lower(coalesce(${products.tallyName}, ''))`, key(line.item))),
        ),
      )
      .limit(1);
    if (!product) {
      state.unmatched += 1;
      return;
    }
    if (state.position < 0) {
      const [last] = await tx.select({ position: max(orderItems.position) }).from(orderItems).where(eq(orderItems.orderId, order.id));
      state.position = (last?.position ?? -1) + 1;
    }
    await tx.insert(orderItems).values({ orderId: order.id, position: state.position++, productId: product.id, qty: line.qty, price: line.rate, gstRate: product.gstRate, lineStatus: 'approved' });
    state.changedLines = true;
  }

  // Quantities and rates are corrected, and lines removed or added in Tally are removed or added here.
  private async applySalesOrderLines(tx: Tx, order: OrderRow, v: TallySalesOrderVoucher) {
    const approved = await tx
      .select({ id: orderItems.id, qty: orderItems.qty, price: orderItems.price, name: products.name, tallyName: products.tallyName })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, order.id), eq(orderItems.lineStatus, 'approved')))
      .orderBy(asc(orderItems.position));
    const unused = [...approved];
    const state = { changedLines: false, unmatched: 0, position: -1 };
    await v.lines.reduce<Promise<void>>(
      (chain, line) => chain.then(() => this.applySingleSalesOrderLine(tx, order, line, unused, state)),
      Promise.resolve(),
    );
    // A line dropped in Tally is dropped here too, unless Tally named an item this platform can't place.
    if (!state.unmatched && unused.length) {
      await tx.delete(orderItems).where(inArray(orderItems.id, unused.map((row) => row.id)));
      state.changedLines = true;
    }
    return state.changedLines;
  }

  private activeOffersFor(tx: Tx, companyId: string) {
    return tx
      .select({
        id: proformaOffers.id,
        label: proformaOffers.label,
        type: proformaOffers.type,
        minAmount: proformaOffers.minAmount,
        pct: proformaOffers.pct,
        active: proformaOffers.active,
      })
      .from(proformaOffers)
      .where(and(eq(proformaOffers.companyId, companyId), eq(proformaOffers.active, true), isNull(proformaOffers.deletedAt)));
  }

  // The order's totals follow its lines: the value of the goods, with the tax the office typed on the order riding on it.
  private async restateOrder(tx: Tx, order: OrderRow) {
    const lines = await tx
      .select({ qty: orderItems.qty, price: orderItems.price, gstRate: orderItems.gstRate, lineStatus: orderItems.lineStatus })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.position));
    const base = orderValue(lines, order.proformaPct, order);
    const active = await this.activeOffersFor(tx, order.companyId);
    const evaled = evaluateOffers(active, base.subtotal, order.payMode);
    const totals = orderValue(lines, evaled.proformaPct, order, {
      discountPct: order.discount > 0 ? order.discountPct : evaled.discountPct,
      applied: evaled.applied,
    });
    const { offers: _applied, ...moneyTotals } = totals;
    await tx
      .update(orders)
      .set({
        ...moneyTotals,
        proformaOfferId: evaled.proforma?.id ?? null,
        proformaLabel: evaled.proformaLabel ?? null,
        proformaPct: evaled.proformaPct,
        discountOfferId: evaled.discountOffer?.id ?? null,
        discountLabel: evaled.discountLabel ?? null,
        appliedOffers: evaled.applied,
        version: order.version + 1,
      })
      .where(eq(orders.id, order.id));
    await restateCopies(tx, order.id);
    return moneyTotals;
  }

  // A Sales Order cancelled in Tally takes its order off: the platform shows it rejected and drops the link,
  // so approving it again raises a fresh Sales Order instead of pointing at the cancelled one.
  private async cancelSalesOrder(tx: Tx, companyId: string, v: TallySalesOrderVoucher, actor: SyncActor) {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.companyId, companyId), eq(orders.tallySoGuid, v.guid)))
      .for('update');
    if (!order) return false;
    await tx
      .update(tallyOutbox)
      .set({ status: 'done', doneAt: new Date(), result: `Sales Order ${v.number} cancelled in Tally` })
      .where(
        and(
          eq(tallyOutbox.companyId, companyId),
          eq(tallyOutbox.kind, 'sales_order'),
          eq(tallyOutbox.refId, order.id),
          inArray(tallyOutbox.status, ['pending', 'picked']),
        ),
      );
    const reason = `Sales Order ${v.number} was cancelled in Tally`;
    if (CANCELLABLE.has(order.status)) {
      await this.move(tx, order, { status: 'Rejected', rejectReason: reason }, reason, actor, 'Tally sync — sales order cancelled');
      await closeOrderInvoices(tx, order.id);
    } else if (order.status !== 'Rejected' && order.status !== 'Cancelled') {
      await tx.insert(orderEvents).values({ orderId: order.id, state: order.status, note: reason, actorId: null });
    } else {
      await closeOrderInvoices(tx, order.id);
    }
    await tx
      .update(orders)
      .set({ tallySoGuid: null, tallySoNumber: null, tallySoRef: null, tallySoMasterId: null, tallySoAlterId: null, tallySoSyncedAt: null, version: order.version + 1 })
      .where(eq(orders.id, order.id));
    return true;
  }

  // The number of an order of this Tally party in the company (matched by GSTIN, ledger name or business name) that is packed and waiting for its invoice.
  private async waitingOrder(
    tx: Tx,
    companyId: string,
    name: string,
    gstin: string,
    voucherDate?: string,
    statuses: readonly OrderStatus[] = AWAITING_INVOICE,
  ) {
    const byName = or(sql`lower(${customerCompanies.tallyLedgerName}) = lower(${name.trim()})`, sql`lower(${customers.business}) = lower(${name.trim()})`)!;
    const cutoff = voucherDate ? istEndOfDay(voucherDate) : null;
    const [match] = await tx
      .select({ number: orders.number, orderNumber: orders.orderNumber })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, orders.companyId)))
      .where(
        and(
          eq(orders.companyId, companyId),
          gstin.trim() ? or(eq(sql`upper(${customers.gstNo})`, gstin.trim().toUpperCase()), byName) : byName,
          inArray(orders.status, [...statuses]),
          isNull(orders.withdrawnAt),
          ...(cutoff ? [lte(orders.placedAt, cutoff)] : []),
        ),
      )
      .orderBy(orders.placedAt)
      .limit(1);
    return match;
  }

  // Paid follows the payments on the invoice; a verified or closed invoice keeps its status while it stays paid in full.
  private async settle(tx: Tx, invoiceId: string, actor: SyncActor) {
    const [inv] = await tx.select().from(invoices).where(eq(invoices.id, invoiceId)).for('update');
    const [sum] = await tx.select({ paid: sql<number>`coalesce(sum(${payments.amount}), 0)`.mapWith(Number) }).from(payments).where(eq(payments.invoiceId, invoiceId));
    const paid = round2(sum!.paid);
    const payStatus = (inv!.payStatus === 'Verified' || inv!.payStatus === 'Closed') && paid >= inv!.total ? inv!.payStatus : payStatusFor(paid, inv!.total);
    if (paid !== inv!.paid || payStatus !== inv!.payStatus) {
      await tx.update(invoices).set({ paid, payStatus, version: inv!.version + 1 }).where(eq(invoices.id, invoiceId));
      await this.audit.recordAs(tx, actor, changed('Invoices', inv!.number ?? '', { paid: inv!.paid, payStatus: inv!.payStatus }, { paid, payStatus }, 'Tally sync — payment'));
    }
    if (payStatus === 'Fully Paid' || payStatus === 'Verified' || payStatus === 'Closed') {
      const [order] = await tx.select().from(orders).where(eq(orders.id, inv!.orderId)).for('update');
      if (order && order.status === 'Dispatched') {
        const [unsettled] = await tx
          .select({ id: invoices.id })
          .from(invoices)
          .where(and(eq(invoices.orderId, order.id), ne(invoices.source, 'app'), notInArray(invoices.payStatus, ['Fully Paid', 'Verified', 'Closed'])))
          .limit(1);
        if (!unsettled) {
          await closeOrderInvoices(tx, order.id, new Date());
          await this.move(tx, order, { status: 'Closed' }, 'Settled in full via Tally receipt', actor, 'Tally sync — auto-close');
        }
      }
    }
  }

  // Each voucher stands alone: one the platform can't take is logged, and the rest of the batch carries on.
  private async batch<T extends { number: string }>(
    runId: string | null,
    companyId: string,
    kind: TallyErrorKind,
    vouchers: readonly T[],
    apply: (tx: Tx, v: T, actor: SyncActor) => Promise<boolean | 'unlinked' | void>,
  ): Promise<ConnectorBatch> {
    const actor = await this.actor(companyId);
    let accepted = 0;
    let failed = 0;
    let pulled = 0;
    await vouchers.reduce(
      (chain, v) =>
        chain.then(async () => {
          try {
            await this.db.transaction(async (tx) => {
              const result = await apply(tx, v, actor);
              if (result === true) pulled += 1;
              if (result !== 'unlinked') {
                await tx
                  .update(tallyErrors)
                  .set({ resolvedAt: new Date(), resolution: 'Synced' })
                  .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.kind, kind), eq(tallyErrors.ref, v.number), isNull(tallyErrors.resolvedAt)));
              }
            });
            accepted += 1;
          } catch (error_) {
            if (!(error_ instanceof Rejected)) throw error_;
            failed += 1;
            const extra = v as { orderRef?: string; party?: string; date?: string; diag?: string };
            this.diag('warn', `REJECTED kind=${kind} ref=${v.number} orderRef=${extra.orderRef ?? ''} party=${extra.party ?? ''} date=${extra.date ?? ''} reason=${error_.message} diag=${extra.diag ?? ''}`);
            await this.log(runId, companyId, kind, v.number, error_.message, v);
          }
        }),
      Promise.resolve(),
    );
    await this.count(runId, accepted, pulled);
    return { accepted, failed };
  }

  // One open entry per voucher and company: a voucher that fails again updates its entry rather than adding another.
  async log(
    runId: string | null,
    companyId: string | null,
    kind: TallyErrorKind,
    ref: string,
    message: string,
    payload: unknown = null,
    conn: Db | Tx = this.db,
  ) {
    const [open] = await conn
      .select({ id: tallyErrors.id })
      .from(tallyErrors)
      .where(and(companyId ? eq(tallyErrors.companyId, companyId) : isNull(tallyErrors.companyId), eq(tallyErrors.kind, kind), eq(tallyErrors.ref, ref), isNull(tallyErrors.resolvedAt)));
    if (open) await conn.update(tallyErrors).set({ at: new Date(), runId, message, payload }).where(eq(tallyErrors.id, open.id));
    else await conn.insert(tallyErrors).values({ runId, companyId, kind, ref, message, payload });
  }

  async count(runId: string | null, records: number, invoicesPulled: number) {
    if (!runId || (!records && !invoicesPulled)) return;
    await this.db
      .update(tallyRuns)
      .set({ records: sql`${tallyRuns.records} + ${records}`, invoices: sql`${tallyRuns.invoices} + ${invoicesPulled}` })
      .where(eq(tallyRuns.id, runId));
  }

  // The sync's changes are recorded under the sync user set on the Tally screen, in the company they came from.
  async actor(companyId: string): Promise<SyncActor> {
    const [row] = await this.db.select({ syncUser: tallySettings.syncUser }).from(tallySettings).where(eq(tallySettings.id, 1));
    return { name: row?.syncUser || 'Tally sync', role: 'Tally sync', companyId };
  }

  private async companyName(tx: Tx, id: string) {
    const [row] = await tx.select({ name: companies.tallyName }).from(companies).where(eq(companies.id, id));
    return row?.name ?? 'another company';
  }
}
