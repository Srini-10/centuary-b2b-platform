import { ORDER_BRANCHES, type LineStatus, type OrderStatus, type PayMode, type Unit } from './enums.js';
import { flowFor } from './order-flow.js';
import { type AppliedOffer, calcTotals, type ProformaTotals, withProforma } from './pricing.js';

export const QTY_STEP = 50;
export const DEFAULT_QTY = 500;
export const DEFAULT_TAN = 4;

export const TRANSPORT_OPTIONS = ['Centuary logistics', "Customer's own transporter", 'Customer pickup at mill', 'No preference'] as const;

// Statuses where the office may pin internal tags, and where order lines can still be corrected.
export const UNTAGGABLE_STATUSES: readonly OrderStatus[] = ['Pending Approval', 'On Hold', 'Rejected', 'Cancelled'];
export const LOCKED_LINE_STATUSES: readonly OrderStatus[] = ['Closed', 'Cancelled', 'Rejected'];
export const FINISHED_STATUSES: readonly OrderStatus[] = ['Closed', 'Rejected', 'Cancelled'];
// Approved but not yet dispatched: the dashboard's outstanding orders.
export const PIPELINE_STATUSES: readonly OrderStatus[] = ['Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated'];
// A packing slip can be raised at every stage from approval until the invoice (D25).
export const PACKABLE_STATUSES: readonly OrderStatus[] = ['Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated'];

export interface PricedLine {
  qty: number;
  price: number;
  gstRate: number;
  lineStatus?: LineStatus;
}

// Each order line keeps the GST rate it was priced at, so stored totals never move when a product's rate changes.
export function lineTotals(
  lines: readonly PricedLine[],
  proformaPct = 0,
  isInterState = false,
  discountPct = 0,
): ProformaTotals {
  const items = lines.map((l, i) => ({ productId: String(i), qty: l.qty, price: l.price, lineStatus: l.lineStatus }));
  const rates = lines.map((l, i) => ({ id: String(i), gstRate: l.gstRate }));
  return withProforma(calcTotals(items, rates, isInterState, discountPct), proformaPct, isInterState);
}

export interface OrderTax {
  cgst?: number;
  sgst?: number;
  igst?: number;
}

// The figures an order row holds: the value of its goods, and tax only as much as the office typed.
export interface OrderValue {
  subtotal: number;
  discountPct: number;
  discount: number;
  proformaDiscount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  offers?: AppliedOffer[];
}

import { round2 } from './format.js';

// A Sales Order is booked at the value of its goods: only created offers or Tally-entered discounts apply, and the platform
// never works out a tax on its own — CGST/SGST/IGST ride into the order and on to Tally only when the office types them.
export function orderValue(
  lines: readonly { qty: number; price: number; lineStatus?: LineStatus; gstRate?: number }[],
  proformaPct = 0,
  tax: OrderTax = {},
  offers?: { discountPct?: number; applied?: AppliedOffer[] },
): OrderValue {
  const t = lineTotals(
    lines.map((l) => ({ ...l, gstRate: 0 })),
    proformaPct,
    false,
    offers?.discountPct ?? 0,
  );
  const cgst = round2(tax.cgst ?? 0);
  const sgst = round2(tax.sgst ?? 0);
  const igst = round2(tax.igst ?? 0);
  return {
    subtotal: round2(t.subtotal),
    discountPct: t.discountPct,
    discount: t.discount,
    proformaDiscount: t.proformaDiscount,
    taxable: round2(t.taxable),
    cgst,
    sgst,
    igst,
    total: round2(t.taxable + cgst + sgst + igst),
    ...(offers?.applied ? { offers: offers.applied } : {}),
  };
}

// The order keeps one cut length only when every cut line agrees; otherwise the lines speak for themselves.
export function sharedCut(lines: readonly { cutLen?: number | null; cutPiece?: number | null }[]): number | null {
  const cuts = lines.map((l) => Number(l.cutLen) || Number(l.cutPiece) || 0).filter((v) => v > 0);
  return cuts.length && cuts.every((v) => v === cuts[0]) ? cuts[0]! : null;
}

// A width is written as a plain number: 2.4, and 2 (not 2.0).
export const widthLabel: (wth: number) => string = String;

// The width filter lists each product's own Wth, so a product added without the old size list still filters.
export function widthOptions(products: readonly { wth: number }[]): string[] {
  const widths = new Set<number>();
  for (const p of products) if (p.wth > 0) widths.add(p.wth);
  return [...widths].sort((a, b) => a - b).map(widthLabel);
}

const UNIT_ABBR: Record<Unit, string> = {
  Kgs: 'kg',
  Pieces: 'pcs',
  Pairs: 'pair',
  Bundles: 'bdl',
  Meters: 'm',
};
export const unitAbbr = (unit: Unit): string => UNIT_ABBR[unit] ?? 'm';

const UNIT_NAME: Record<Unit, string> = {
  Kgs: 'kg',
  Pieces: 'piece',
  Pairs: 'pair',
  Bundles: 'bundle',
  Meters: 'metre',
};
export const unitName = (unit: Unit): string => UNIT_NAME[unit] ?? 'metre';

export interface OrderEvent {
  state: OrderStatus;
  at: string;
  note: string;
}

export interface TimelineNote {
  text: string;
  at: string | null;
}

export interface TimelineStepData {
  state: OrderStatus;
  done: boolean;
  current: boolean;
  at: string | null;
  notes: string[];
  noteEntries: TimelineNote[];
}

// A branch (rejected, on hold, cancelled) shows the states it passed through; otherwise the order's flow, with every note.
export function timelineSteps(
  status: OrderStatus,
  payMode: PayMode,
  events: readonly OrderEvent[],
  extraNotes: Partial<Record<OrderStatus, readonly (string | TimelineNote)[]>> = {},
): TimelineStepData[] {
  const branch = (ORDER_BRANCHES as readonly OrderStatus[]).includes(status);
  const states = branch ? [...new Set([...events.map((e) => e.state), status])] : flowFor(payMode);
  const currentIdx = states.indexOf(status);
  return states.map((state, index) => {
    const mine = events.filter((e) => e.state === state);
    const isCurrent = state === status;
    const isPast = !branch && currentIdx >= 0 && index < currentIdx;
    const extras: TimelineNote[] = (extraNotes[state] ?? []).map((item) =>
      typeof item === 'string' ? { text: item, at: null } : item,
    );
    const noteEntries: TimelineNote[] = [
      ...mine.filter((e) => Boolean(e.note)).map((e) => ({ text: e.note, at: e.at || null })),
      ...extras,
    ];
    return {
      state,
      done: mine.length > 0 || isCurrent || isPast,
      current: isCurrent,
      at: mine[0]?.at ?? null,
      notes: noteEntries.map((n) => n.text),
      noteEntries,
    };
  });
}

export interface LineVariant {
  color: string | null;
  size: string | null;
  gsm: number | null;
}

// Orders no longer ask for colour, size or GSM; older orders still carry them, so only the parts a line has are shown.
export const variantText = (line: Partial<LineVariant>) =>
  [line.color, line.size, line.gsm != null ? `${line.gsm} GSM` : ''].filter(Boolean).join(' · ');

// "4 tan × 30 m" for a tan line, "Cut 30 m" for a cut instruction, nothing otherwise.
export function cutText(line: { tan: number | null; cutPiece: number | null; cutLen: number | null }, unit: Unit): string {
  if (line.tan) return `${line.tan} tan × ${line.cutPiece} ${unitAbbr(unit)}`;
  if (line.cutLen) return `Cut ${line.cutLen} ${unitAbbr(unit)}`;
  return '';
}
