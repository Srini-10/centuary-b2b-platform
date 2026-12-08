import type { LineStatus, PayMode } from './enums.js';
import { round2 } from './format.js';

export const OFFER_TYPES = ['proforma', 'volume', 'general'] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

export interface AppliedOffer {
  id?: string;
  label: string;
  pct: number;
  type: OfferType;
}

export interface Variant {
  color: string;
  size: string;
  gsm: number | string;
}

export interface OrderItem {
  productId: string;
  // Orders no longer ask for colour / size / GSM; older orders still carry them.
  variant?: Partial<Variant>;
  qty: number;
  price: number;
  lineStatus: LineStatus;
  rejectReason?: string;
  tan?: number | null;
  cutPiece?: number | null;
  cutLen?: number | null;
}

// Colour / size / GSM of a line, only the parts that exist: "White · 44\"" (older orders only).
export function lineVariantText(it: { variant?: Partial<Variant> | null }, withGsm = true): string {
  const v = it.variant ?? {};
  return [v.color, v.size, v.gsm && withGsm ? v.gsm + ' GSM' : ''].filter(Boolean).join(' · ');
}

export interface ProductRef {
  id: string;
  name: string;
  shortNo: string;
  gstRate: number;
}

export interface Totals {
  subtotal: number;
  discountPct: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst?: number;
  gst: number;
  total: number;
}

export interface ProformaTotals extends Totals {
  proformaPct: number;
  proformaDiscount: number;
}

export interface ProformaOffer {
  id: string;
  label: string;
  minAmount: number;
  pct: number;
  active: boolean;
  type?: OfferType;
}

export type TotalsLine = Pick<OrderItem, 'productId' | 'qty' | 'price'> & { lineStatus?: LineStatus };

export function calcTotals(
  items: readonly TotalsLine[],
  products: readonly Pick<ProductRef, 'id' | 'gstRate'>[],
  isInterState = false,
  volumePct = 0,
): Totals {
  let subtotal = 0;
  let gst = 0;
  for (const it of items) {
    if (it.lineStatus === 'rejected') continue;
    const line = round2(it.qty * it.price);
    subtotal = round2(subtotal + line);
    const rate = products.find((p) => p.id === it.productId)?.gstRate ?? 5;
    gst += (line * rate) / 100;
  }
  const discountPct = volumePct || 0;
  const discount = 0;
  const taxable = round2(subtotal);
  const gstAdj = round2(gst);
  const cgst = isInterState ? 0 : round2(gstAdj / 2);
  const sgst = isInterState ? 0 : round2(gstAdj - cgst);
  const igst = isInterState ? gstAdj : 0;
  return { subtotal, discountPct, discount, taxable, cgst, sgst, ...(igst > 0 ? { igst } : {}), gst: gstAdj, total: round2(taxable + gstAdj) };
}

export function bestOfferForType<T extends Pick<ProformaOffer, 'active' | 'minAmount' | 'pct' | 'type'>>(
  offers: readonly T[],
  subtotal: number,
  type: OfferType,
): T | null {
  let best: T | null = null;
  for (const o of offers) {
    const kind: OfferType = o.type ?? 'proforma';
    if (kind === type && o.active && subtotal >= o.minAmount && (!best || o.pct > best.pct)) best = o;
  }
  return best;
}

export function proformaOfferFor<T extends Pick<ProformaOffer, 'active' | 'minAmount' | 'pct' | 'type'>>(
  offers: readonly T[],
  subtotal: number,
): T | null {
  return bestOfferForType(offers, subtotal, 'proforma');
}

export interface EvaluatedOffers {
  volume: (Pick<ProformaOffer, 'id' | 'label' | 'minAmount' | 'pct' | 'active'> & { type: OfferType }) | null;
  general: (Pick<ProformaOffer, 'id' | 'label' | 'minAmount' | 'pct' | 'active'> & { type: OfferType }) | null;
  proforma: (Pick<ProformaOffer, 'id' | 'label' | 'minAmount' | 'pct' | 'active'> & { type: OfferType }) | null;
  discountOffer: (Pick<ProformaOffer, 'id' | 'label' | 'minAmount' | 'pct' | 'active'> & { type: OfferType }) | null;
  discountPct: number;
  discountLabel: string | null;
  proformaPct: number;
  proformaLabel: string | null;
  applied: AppliedOffer[];
}

export function evaluateOffers<T extends Pick<ProformaOffer, 'id' | 'label' | 'minAmount' | 'pct' | 'active' | 'type'>>(
  offers: readonly T[],
  subtotal: number,
  payMode: PayMode | string = 'Normal',
): EvaluatedOffers {
  const toNorm = (o: T | null, fallbackType: OfferType) => (o ? { ...o, type: o.type ?? fallbackType } : null);
  const volume = toNorm(bestOfferForType(offers, subtotal, 'volume'), 'volume');
  const general = toNorm(bestOfferForType(offers, subtotal, 'general'), 'general');
  const proforma = payMode === 'Proforma' ? toNorm(bestOfferForType(offers, subtotal, 'proforma'), 'proforma') : null;
  const discountOffer = volume && general ? (general.pct > volume.pct ? general : volume) : (volume ?? general);
  const applied: AppliedOffer[] = [];
  if (volume) applied.push({ id: volume.id, label: volume.label, pct: volume.pct, type: 'volume' });
  if (general) applied.push({ id: general.id, label: general.label, pct: general.pct, type: 'general' });
  if (proforma) applied.push({ id: proforma.id, label: proforma.label, pct: proforma.pct, type: 'proforma' });
  return {
    volume,
    general,
    proforma,
    discountOffer,
    discountPct: discountOffer?.pct ?? 0,
    discountLabel: discountOffer?.label ?? null,
    proformaPct: proforma?.pct ?? 0,
    proformaLabel: proforma?.label ?? null,
    applied,
  };
}

export function withProforma(t: Totals, pct: number, isInterState?: boolean): ProformaTotals {
  const interState = isInterState ?? ((t.igst ?? 0) > 0);
  return { ...t, ...(interState ? { igst: t.gst } : {}), proformaPct: pct || 0, proformaDiscount: 0 };
}

export function metresFor(cut: number | string | null | undefined, cutPiece: number | string | null | undefined): number {
  return Math.max(0, Math.round((Number(cut) || 0) * (Number(cutPiece) || 0)));
}
