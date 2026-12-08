import { isAutoClosePackedMetres, isCloseEligibleMetres, isFullyPackedMetres, packingPct, slipTotals, sortNosOf, sortTotals, type PackingSlip, type Quality } from './packing.js';
import { round2, wholePaise } from './format.js';
import { calcTotals, lineVariantText, type OrderItem, type ProductRef, withProforma } from './pricing.js';

export interface InvoiceOrder {
  id: string;
  orderNo: string;
  items: OrderItem[];
  discountPct?: number;
  proforma?: { pct: number } | null;
}

export interface InvoiceRowPart {
  lNo: string;
  pieces: number | '—';
  metres: number;
}

export interface InvoiceRow {
  lNo: string;
  orderNo: string;
  desc: string;
  bale: string;
  pieces: number | '—';
  metres: number;
  rate: number;
  amount: number;
  gstRate: number;
  parts?: InvoiceRowPart[];
}

export interface InvoiceContext {
  order: InvoiceOrder | null;
  slips: readonly PackingSlip[];
  products: readonly ProductRef[];
}

export interface InvoiceAmounts {
  slipId?: string | null;
  subtotal: number;
  discountPct: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst?: number;
  isInterState?: boolean;
  total: number;
  proformaPct?: number | null;
  proformaDiscount?: number | null;
}

// Matching preference is sort no. → full name → name + shade → first word, so similar qualities never swap rates.
function qualityLineCandidates(
  live: readonly OrderItem[],
  products: readonly Pick<ProductRef, 'id' | 'name' | 'shortNo'>[],
  q: Pick<Quality, 'sortNos' | 'quality'>,
): readonly OrderItem[] {
  const productOf = (it: OrderItem) => products.find((p) => p.id === it.productId);
  const sorts = sortNosOf(q).map((s) => s.toLowerCase());
  const name = String(q.quality || '')
    .trim()
    .toLowerCase();
  if (sorts.length > 0) {
    const bySort = live.filter((it) => {
      const p = productOf(it);
      return p && sorts.includes(String(p.shortNo).toLowerCase());
    });
    if (bySort.length) return bySort;
  }
  if (name) {
    const byName = live.filter((it) => productOf(it)?.name.toLowerCase() === name);
    if (byName.length) return byName;
    const partial = live.filter((it) => {
      const p = productOf(it);
      return p && (p.name.toLowerCase().includes(name) || name.includes(p.name.toLowerCase()));
    });
    if (partial.length) {
      const byShade = partial.filter((it) => it.variant?.color && name.includes(String(it.variant.color).toLowerCase()));
      return byShade.length ? byShade : partial;
    }
    const key = name.split(' ')[0];
    if (key) {
      const byWord = live.filter((it) => productOf(it)?.name.toLowerCase().includes(key));
      if (byWord.length) return byWord;
    }
  }
  return [];
}

export function lineForQuality(
  order: { items: readonly OrderItem[] },
  products: readonly Pick<ProductRef, 'id' | 'name' | 'shortNo'>[],
  q: Pick<Quality, 'sortNos' | 'quality'>,
): OrderItem | null {
  const live = order.items.filter((it) => it.lineStatus !== 'rejected');
  return qualityLineCandidates(live, products, q)[0] ?? live[0] ?? null;
}

export interface PackingAssessment {
  orderedMetres: number;
  packedMetres: number;
  ratio: number;
  allQualitiesCovered: boolean;
  fullyPacked: boolean;
  partiallyPacked: boolean;
  closeEligible: boolean;
  autoCloseEligible: boolean;
}

// >= 80% of ordered metres counts as Fully Packed; 100% across all requested qualities is required for auto-close.
export function assessOrderPacking(opts: {
  items: readonly OrderItem[];
  products: readonly Pick<ProductRef, 'id' | 'name' | 'shortNo'>[];
  slips: readonly Pick<PackingSlip, 'status' | 'qualities'>[];
  includeDrafts?: boolean;
}): PackingAssessment {
  const live = opts.items.filter((it) => it.lineStatus !== 'rejected');
  const orderedMetres = Math.round(live.reduce((sum, it) => sum + (Number(it.qty) || 0), 0) * 100) / 100;
  const activeSlips = opts.slips.filter((s) => (opts.includeDrafts ? s.status !== 'Cancelled' : s.status === 'Completed'));
  const packedMetres = Math.round(activeSlips.reduce((sum, s) => sum + slipTotals(s).metres, 0) * 100) / 100;
  if (packedMetres <= 0) {
    return { orderedMetres, packedMetres: 0, ratio: 0, allQualitiesCovered: false, fullyPacked: false, partiallyPacked: false, closeEligible: false, autoCloseEligible: false };
  }
  let allQualitiesCovered = true;
  if (live.length > 1) {
    const covered = new Set<number>();
    for (const slip of activeSlips) {
      for (const q of slip.qualities ?? []) {
        const qMetres = (q.pieces ?? []).reduce((sum, p) => sum + (Number(p.metres) || 0), 0);
        if (qMetres <= 0) continue;
        const candidates = qualityLineCandidates(live, opts.products, q);
        if (!candidates.length) continue;
        const uncoveredIdx = candidates.map((c) => live.indexOf(c)).find((idx) => idx >= 0 && !covered.has(idx));
        const pickIdx = uncoveredIdx ?? live.indexOf(candidates[0]!);
        if (pickIdx >= 0) covered.add(pickIdx);
      }
    }
    allQualitiesCovered = covered.size === live.length;
  }
  const fullyPacked = isFullyPackedMetres(orderedMetres, packedMetres);
  const closeEligible = isCloseEligibleMetres(orderedMetres, packedMetres);
  const autoCloseEligible = allQualitiesCovered && isAutoClosePackedMetres(orderedMetres, packedMetres);
  const ratio = packingPct(orderedMetres, packedMetres);
  return { orderedMetres, packedMetres, ratio, allQualitiesCovered, fullyPacked, partiallyPacked: !fullyPacked, closeEligible, autoCloseEligible };
}

function resolveLineRate(rate: unknown, line?: OrderItem | null): number {
  const numericRate = Number(rate);
  if (numericRate > 0) return numericRate;
  return line ? line.price : 0;
}

function rowsForQuality(
  order: InvoiceOrder,
  slip: PackingSlip,
  q: NonNullable<PackingSlip['qualities']>[number],
  products: readonly ProductRef[],
): InvoiceRow[] {
  const groups = sortTotals(q);
  if (!groups.length) return [];
  const line = lineForQuality(order, products, q);
  const product = line ? products.find((p) => p.id === line.productId) : undefined;
  const price = resolveLineRate(q.rate, line);
  const desc = q.quality || (product ? product.name : '—');
  const gstRate = product ? product.gstRate : 5;
  return groups.map((g) => ({
    lNo: g.sortNo || '—',
    orderNo: order.orderNo,
    desc,
    bale: slip.serialNo,
    pieces: g.pieces,
    metres: g.metres,
    rate: price,
    amount: Math.round(g.metres * price * 100) / 100,
    gstRate,
  }));
}

function rowsFromSlips(
  order: InvoiceOrder,
  slips: readonly PackingSlip[],
  products: readonly ProductRef[],
): InvoiceRow[] {
  const rows: InvoiceRow[] = [];
  for (const slip of slips) {
    for (const q of slip.qualities ?? []) {
      rows.push(...rowsForQuality(order, slip, q, products));
    }
  }
  return rows;
}

function rowsFromOrder(
  order: InvoiceOrder,
  products: readonly ProductRef[],
): InvoiceRow[] {
  const rows: InvoiceRow[] = [];
  for (const it of order.items.filter((i) => i.lineStatus !== 'rejected')) {
    const product = products.find((p) => p.id === it.productId);
    const variantSuffix = lineVariantText(it, false) ? ' · ' + lineVariantText(it, false) : '';
    rows.push({
      lNo: product ? product.shortNo : '—',
      orderNo: order.orderNo,
      desc: (product ? product.name : it.productId) + variantSuffix,
      bale: '—',
      pieces: it.tan || '—',
      metres: it.qty,
      rate: it.price,
      amount: round2(it.qty * it.price),
      gstRate: product ? product.gstRate : 5,
    });
  }
  return rows;
}

// The invoice is the packing slip priced at catalogue rates; rows and totals both come from here.
export function invoiceRows(inv: Pick<InvoiceAmounts, 'slipId'>, ctx: InvoiceContext) {
  const order = ctx.order;
  let slips = order ? ctx.slips.filter((s) => s.orderId === order.id && s.status === 'Completed') : [];
  if (inv.slipId) slips = slips.filter((s) => s.id === inv.slipId);
  let rows: InvoiceRow[] = [];
  if (order && slips.length) {
    rows = mergeByQuality(rowsFromSlips(order, slips, ctx.products));
  } else if (order) {
    rows = rowsFromOrder(order, ctx.products);
  }
  return { rows, order, fromPacking: !!(order && slips.length) };
}

// Rows of one quality merge into a single line; per-sort parts stay for the L. No. / Metres / Pieces columns.
function mergeByQuality(rows: InvoiceRow[]): InvoiceRow[] {
  type Part = { lNo: string; pieces: number; piecesKnown: boolean; metres: number };
  type Merged = {
    orderNo: string;
    desc: string;
    gstRate: number;
    lNos: string[];
    bales: string[];
    pieces: number;
    piecesKnown: boolean;
    metres: number;
    amount: number;
    parts: Part[];
    partBy: Map<string, Part>;
  };
  const merged: Merged[] = [];
  const byKey = new Map<string, Merged>();
  const addTo = (list: string[], value: string | number) => {
    const v = String(value);
    if (v && v !== '—' && !list.includes(v)) list.push(v);
  };
  for (const r of rows) {
    const key = String(r.desc).trim().toLowerCase();
    let m = byKey.get(key);
    if (!m) {
      m = {
        orderNo: r.orderNo,
        desc: r.desc,
        gstRate: r.gstRate,
        lNos: [],
        bales: [],
        pieces: 0,
        piecesKnown: false,
        metres: 0,
        amount: 0,
        parts: [],
        partBy: new Map(),
      };
      byKey.set(key, m);
      merged.push(m);
    }
    const partKey = String(r.lNo || '—');
    let part = m.partBy.get(partKey);
    if (!part) {
      part = { lNo: partKey, pieces: 0, piecesKnown: false, metres: 0 };
      m.partBy.set(partKey, part);
      m.parts.push(part);
    }
    if (Number(r.pieces) > 0) {
      part.pieces += Number(r.pieces);
      part.piecesKnown = true;
    }
    part.metres += Number(r.metres) || 0;
    addTo(m.lNos, r.lNo);
    addTo(m.bales, r.bale);
    if (Number(r.pieces) > 0) {
      m.pieces += Number(r.pieces);
      m.piecesKnown = true;
    }
    m.metres += Number(r.metres) || 0;
    m.amount += Number(r.amount) || 0;
  }
  return merged.map((m) => {
    const metres = Math.round(m.metres * 100) / 100;
    const amount = Math.round(m.amount * 100) / 100;
    return {
      lNo: m.lNos.join(', ') || '—',
      orderNo: m.orderNo,
      desc: m.desc,
      bale: m.bales.join(', ') || '—',
      pieces: m.piecesKnown ? m.pieces : '—',
      metres,
      rate: metres ? Math.round((amount / metres) * 100) / 100 : 0,
      amount,
      gstRate: m.gstRate,
      parts: m.parts.map((p) => ({
        lNo: p.lNo,
        pieces: p.piecesKnown ? p.pieces : '—',
        metres: Math.round(p.metres * 100) / 100,
      })),
    };
  });
}

// Money for an invoice from its own rows: goods → slab discount → proforma → taxable → GST.
export function invoiceFigures(inv: InvoiceAmounts, ctx: InvoiceContext) {
  const r = invoiceRows(inv, ctx);
  if (!r.rows.length)
    return {
      ...r,
      goods: 0,
      subtotal: inv.subtotal,
      discountPct: inv.discountPct,
      discount: inv.discount,
      taxable: inv.taxable,
      cgst: inv.cgst,
      sgst: inv.sgst,
      ...(inv.igst !== undefined ? { igst: inv.igst } : {}),
      total: inv.total,
      proformaPct: inv.proformaPct || 0,
      proformaDiscount: inv.proformaDiscount || 0,
    };
  let goods = 0;
  let gst = 0;
  for (const row of r.rows) {
    goods += row.amount;
    gst += (row.amount * row.gstRate) / 100;
  }
  const goodsExact = round2(goods);
  goods = goodsExact;
  const discountPct = inv.discount > 0 && goods > 0 ? round2((inv.discount / goods) * 100) : (r.order?.discountPct ?? 0);
  const discount = 0;
  const proformaPct = inv.proformaPct || (r.order?.proforma ? r.order.proforma.pct : 0) || 0;
  const proformaDiscount = 0;
  const taxable = goods;
  const gstAdj = round2(gst);
  const isInterState = Boolean(inv.isInterState || (inv.igst !== undefined && inv.igst > 0));
  const igst = isInterState ? gstAdj : (inv.igst ?? 0);
  const cgst = isInterState ? 0 : round2(gstAdj / 2);
  const sgst = isInterState ? 0 : round2(gstAdj - cgst);
  return {
    ...r,
    goods,
    goodsExact,
    subtotal: goods,
    discountPct,
    discount,
    taxable,
    cgst,
    sgst,
    ...(igst > 0 || inv.igst !== undefined ? { igst } : {}),
    total: round2(taxable + gstAdj),
    proformaPct,
    proformaDiscount,
  };
}

// The proforma for one packing slip: its qualities at the agreed rates, priced like an order, with the order's proforma discount.
export function proformaFor(
  order: InvoiceOrder,
  products: readonly ProductRef[],
  slip: Pick<PackingSlip, 'qualities'>,
  isInterState = false,
) {
  const lines = (slip.qualities ?? []).flatMap((q) => {
    const groups = sortTotals(q);
    if (!groups.length) return [];
    const metres = Math.round(groups.reduce((sum, g) => sum + g.metres, 0) * 100) / 100;
    const line = lineForQuality(order, products, q);
    const product = line ? products.find((p) => p.id === line.productId) : undefined;
    const rate = resolveLineRate(q.rate, line);
    return [
      {
        lNo: sortNosOf(q).join(', ') || (product ? product.shortNo : ''),
        desc: q.quality || (product ? product.name : ''),
        pieces: groups.reduce((sum, g) => sum + g.pieces, 0),
        metres,
        rate,
        amount: toPaise(metres * rate),
        productId: line ? line.productId : '',
      },
    ];
  });
  // Lines are priced to the paisa like invoice rows, and the money totals are kept to the paisa, so 128.2 m x Rs 100 is
  // exactly 12,820.00 and never 12819.999999999998.
  const base = calcTotals(
    lines.map((l) => ({ productId: l.productId, qty: 1, price: l.amount, lineStatus: 'approved' as const })),
    products.map((p) => ({ id: p.id, gstRate: p.gstRate })),
    isInterState,
    order.discountPct ?? 0,
  );
  const t = withProforma(
    { ...base, subtotal: toPaise(base.subtotal), taxable: toPaise(base.taxable), total: toPaise(base.total) },
    order.proforma ? order.proforma.pct : 0,
    isInterState,
  );
  return { lines, totals: { ...t, taxable: toPaise(t.taxable), total: toPaise(t.total) } };
}

const toPaise = (v: number) => (v < 0 ? -1 : 1) * (wholePaise(v) / 100);
