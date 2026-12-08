import { type DeliveryMode, type OrderStatus, type PayMode, type Unit } from './enums.js';
import { fmtDate, type DateInput } from './format.js';
import { flowFor, orderRef } from './order-flow.js';
import { type AppliedOffer, calcTotals, withProforma, type OrderItem, type ProductRef } from './pricing.js';

/* An order reaches Tally only once Admin has approved it, as a SALES ORDER voucher (not a Sales voucher).
   The app's order number goes in Tally's "Order no." (voucher header; Tally fills it with the voucher number otherwise); the voucher number is Tally's
   own auto-numbering, written back to the order. Where a company turns auto-numbering off, the app numbers the
   voucher itself as seq/FY, e.g. 1/26-27. The sales ledger is read from Tally, never typed. */

// Indian financial year (April–March) of an instant, as Tally prints it: Oct 2026 -> "26-27". Always read in IST.
export function tallyFY(when: DateInput): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(when));
  const year = Number(parts.find((p) => p.type === 'year')!.value);
  const month = Number(parts.find((p) => p.type === 'month')!.value);
  const start = month < 4 ? year - 1 : year;
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
}

export function tallyVoucherNo(seq: number, when: DateInput): string {
  return `${seq}/${tallyFY(when)}`;
}

export interface TallyOrder {
  id: string;
  orderNo?: string | null;
  status: OrderStatus;
  payMode?: PayMode | null;
  placedAt: string;
  items: OrderItem[];
  discount?: { pct: number; label?: string | null } | null;
  proforma?: { pct: number; label?: string | null } | null;
  offers?: readonly AppliedOffer[];
  delivery?: { mode: DeliveryMode; date?: string } | null;
  expectedDelivery?: string;
  transport?: string;
  remarks?: string;
  timeline: readonly { state: string; at: string }[];
  customerId: string;
  // Typed on the order; when blank Tally gets the party's address
  deliveryPlace?: string;
}

// Only approved orders (and everything after approval) are sent; Pending, Rejected, Cancelled and On Hold are not.
export function tallyPushable(order: Pick<TallyOrder, 'status' | 'payMode' | 'items'> | null | undefined): boolean {
  if (!order || order.status === 'Rejected' || order.status === 'Cancelled') return false;
  const i = (flowFor(order.payMode) as readonly OrderStatus[]).indexOf(order.status);
  return i >= 1 && order.items.some((it) => it.lineStatus !== 'rejected');
}

export interface NarrationFigures {
  discountPct?: number;
  discountLabel?: string | null;
  discount?: number;
  proformaPct?: number;
  proformaLabel?: string | null;
  proformaDiscount?: number;
  appliedOffers?: readonly AppliedOffer[];
}

/* Narration = the order's Fulfilment details plus eligible created-offer labels. The same text goes to Tally and onto the app's
   invoice. `fig` is anything carrying the discount fields (totals, an invoice, an invoice's figures). */
export function tallyNarration(
  order: Pick<TallyOrder, 'delivery' | 'expectedDelivery' | 'transport' | 'remarks'> | null | undefined,
  fig?: NarrationFigures | null,
): { lines: string[]; text: string } {
  const lines: string[] = [];
  const dl = order?.delivery;
  if (dl?.mode) lines.push('Delivery: ' + dl.mode);
  if (dl?.date) lines.push('Scheduled dispatch: ' + fmtDate(dl.date));
  if (order?.expectedDelivery) lines.push('Expected delivery: ' + fmtDate(order.expectedDelivery));
  if (order?.transport) lines.push('Transport: ' + order.transport);
  if (order?.remarks) lines.push('Customer remarks: ' + order.remarks);
  if (fig?.appliedOffers?.length) {
    for (const offer of fig.appliedOffers) lines.push(`${offer.label} (${offer.pct}%)`);
    if (fig.discount && fig.discount > 0 && !fig.appliedOffers.some((o) => o.type !== 'proforma') && fig.discountPct && fig.discountPct > 0) {
      lines.push(`${fig.discountLabel?.trim() || 'Volume discount'} (${fig.discountPct}%)`);
    }
  } else {
    if (fig?.discountPct && fig.discountPct > 0) lines.push(`${fig.discountLabel?.trim() || 'Volume discount'} (${fig.discountPct}%)`);
    if (fig?.proformaPct && fig.proformaPct > 0) lines.push(`${fig.proformaLabel?.trim() || 'Proforma advance discount'} (${fig.proformaPct}%)`);
  }
  return { lines, text: lines.join(' | ') };
}

// "No preference" and "pickup" are not carriers, so Tally's Transporter name stays blank for them.
export function tallyTransporter(order: Pick<TallyOrder, 'transport'> | null | undefined): string {
  const t = order?.transport ?? '';
  return t === 'No preference' || t === 'Customer pickup at mill' ? '' : t;
}

export interface TallyProduct extends ProductRef {
  unit: Unit;
  // The stock item in Tally this product is, picked from the items read from Tally
  tallyItem?: string;
}

export interface TallySalesOrder {
  voucherType: 'Sales Order';
  voucherNo: string | null;
  date: string;
  // Tally's "due on" for the ordered lines: scheduled dispatch, else expected delivery, else the order date
  dueDate: string;
  orderNo: string;
  partyLedger: string;
  salesLedger: string;
  dispatchDetails: { transporterName: string; deliveryPlace: string; lineAgentName: string };
  narration: string;
  items: { stockItem: string; qty: number; unit: 'Mtrs' | 'Kgs'; rate: number; amount: number; gstRate: number }[];
  volumeDiscount: number;
  otherDiscount: number;
}

export interface TallySalesOrderInput {
  order: TallyOrder;
  customer: { business: string; address: string } | null;
  agent?: { name: string } | null;
  products: readonly TallyProduct[];
  salesLedger: string;
  voucherNo?: string | null;
  date?: string;
}

// The Sales Order voucher exactly as the connector posts it. Rejected lines never go.
export function tallySalesOrder({
  order,
  customer,
  agent,
  products,
  salesLedger,
  voucherNo,
  date,
}: TallySalesOrderInput): TallySalesOrder {
  const live = order.items.filter((it) => it.lineStatus !== 'rejected');
  const totals = calcTotals(live, products, false, order.discount?.pct ?? 0);
  const baseFig =
    order.proforma && order.payMode === 'Proforma' ? withProforma(totals, order.proforma.pct) : withProforma(totals, 0);
  const fig: NarrationFigures & typeof baseFig = {
    ...baseFig,
    discountLabel: order.discount?.label,
    proformaLabel: order.proforma?.label,
    ...(order.offers?.length ? { appliedOffers: order.offers } : {}),
  };
  const no = orderRef({ orderNo: order.orderNo, id: order.id });
  const voucherDate = date ?? order.timeline.find((x) => x.state === 'Approved')?.at ?? order.placedAt;
  return {
    voucherType: 'Sales Order',
    voucherNo: voucherNo || null,
    date: voucherDate,
    dueDate: order.delivery?.date || order.expectedDelivery || voucherDate,
    orderNo: no,
    partyLedger: customer?.business ?? '',
    salesLedger,
    dispatchDetails: {
      transporterName: tallyTransporter(order),
      deliveryPlace: order.deliveryPlace || customer?.address || '',
      lineAgentName: agent?.name ?? '',
    },
    narration: tallyNarration(order, fig).text,
    items: live.map((it) => {
      const p = products.find((x) => x.id === it.productId);
      return {
        stockItem: p ? p.tallyItem || p.name : it.productId,
        qty: it.qty,
        unit: p?.unit === 'Kgs' ? 'Kgs' : 'Mtrs',
        rate: it.price,
        amount: it.qty * it.price,
        gstRate: p ? p.gstRate : 5,
      };
    }),
    volumeDiscount: fig.discount,
    otherDiscount: fig.proformaDiscount || 0,
  };
}

// Tally rejects a line whose item name it does not know, so an order is held back until every live line is linked.
export function tallyUnlinked(order: Pick<TallyOrder, 'items'>, products: readonly TallyProduct[]): string[] {
  return order.items
    .filter((it) => it.lineStatus !== 'rejected')
    .map((it) => products.find((x) => x.id === it.productId))
    .filter((p) => !p?.tallyItem)
    .map((p) => (p ? p.name : '(deleted product)'));
}

export const TALLY_DIRECTIONS = ['both', 'toTally', 'fromTally'] as const;
export type TallyDirection = (typeof TALLY_DIRECTIONS)[number];

// Direction of every Tally data flow. Orders, payments, stock categories and a product's Tally details travel both ways; everything else one way.
export const TALLY_FLOWS: readonly { key: string; label: string; dir: TallyDirection }[] = [
  { key: 'orders', label: 'Orders (Sales Orders)', dir: 'both' },
  { key: 'payments', label: 'Payments (Receipts)', dir: 'both' },
  { key: 'products', label: 'Products (Sort no., Wth, Category, Price)', dir: 'both' },
  { key: 'stockItems', label: 'Stock item list', dir: 'fromTally' },
  { key: 'invoices', label: 'GST invoices', dir: 'fromTally' },
  { key: 'ledgers', label: 'Sales ledger', dir: 'fromTally' },
  { key: 'categories', label: 'Stock categories', dir: 'both' },
  { key: 'stock', label: 'Stock quantity and ledger balances', dir: 'fromTally' },
];

export interface Receipt {
  invoiceId: string;
  ref: string;
  amount: number;
  tallyGuid?: string | null;
}

const sameReceipt = (a: Receipt, b: Receipt) =>
  (!!a.tallyGuid && a.tallyGuid === b.tallyGuid) ||
  (a.invoiceId === b.invoiceId && a.amount === b.amount && a.ref.trim().toLowerCase() === b.ref.trim().toLowerCase());

/* Payments travel both ways without double-posting: a receipt is the same receipt when it carries the same Tally
   voucher GUID, or the same invoice, reference and amount. Anything only on one side is sent to the other. */
export function planReceiptSync(
  app: readonly Receipt[],
  tally: readonly Receipt[],
): { toTally: Receipt[]; toApp: Receipt[] } {
  return {
    toTally: app.filter((a) => !tally.some((t) => sameReceipt(a, t))),
    toApp: tally.filter((t) => !app.some((a) => sameReceipt(a, t))),
  };
}

export interface OrderSyncState {
  appVersion: number;
  syncedAppVersion: number;
  tallyAlterId: number;
  syncedAlterId: number;
}

/* Orders travel both ways. Whichever side changed since the last sync wins; when both did, Tally (the book of
   record) wins and the app's edit is flagged for review. */
export function planOrderSync(s: OrderSyncState): 'none' | 'push' | 'pull' | 'conflict' {
  const app = s.appVersion !== s.syncedAppVersion;
  const tally = s.tallyAlterId !== s.syncedAlterId;
  if (app && tally) return 'conflict';
  if (app) return 'push';
  if (tally) return 'pull';
  return 'none';
}

// A Sales Order books each of its amounts to the ledger the office named for it in the company's own Tally settings. An
// amount with no ledger behind it would be left out of the voucher in silence, so the change is held back instead and the
// office is told which name is missing. Nothing here guesses a ledger's name.
export function missingTaxLedgers(
  so: { discount?: number; cgst: number; sgst: number; igst?: number | null; discountLedger?: string; cgstLedger: string; sgstLedger: string; igstLedger?: string },
): string | null {
  const wanted = [
    { what: 'CGST', amount: so.cgst, ledger: so.cgstLedger },
    { what: 'SGST', amount: so.sgst, ledger: so.sgstLedger },
    { what: 'IGST', amount: so.igst ?? 0, ledger: so.igstLedger ?? '' },
  ].filter((w) => w.amount > 0 && !w.ledger.trim());
  if (!wanted.length) return null;
  const names = wanted.map((w) => w.what);
  const where = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return `This company's Tally settings name no ${where} ledger, and the order owes money on it. Name the ${where} ledger there before the Sales Order can be written.`;
}
