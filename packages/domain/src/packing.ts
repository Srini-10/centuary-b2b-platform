import { MAX_QUALITIES, type SlipStatus } from './enums.js';
import type { OrderItem, ProductRef } from './pricing.js';

export interface Piece {
  sortNo: string;
  metres: number;
}

export interface Quality {
  sortNos: string[];
  quality: string;
  rate: number | null;
  pieces: Piece[];
}

export interface PackingSlip {
  id: string;
  orderId: string;
  serialNo: string;
  status: SlipStatus;
  qualities: Quality[];
}

export interface SortGroup {
  sortNo: string;
  pieces: number;
  metres: number;
}

export function sortNosOf(q: Pick<Quality, 'sortNos'>): string[] {
  return (q.sortNos ?? []).map((s) => String(s).trim()).filter(Boolean);
}

export function sortTotals(q: Pick<Quality, 'sortNos' | 'pieces'>): SortGroup[] {
  const groups = new Map<string, SortGroup>();
  const sorts = sortNosOf(q);
  for (const piece of q.pieces ?? []) {
    const metres = Number(piece.metres) || 0;
    if (metres <= 0) continue;
    const sortNo = String(piece.sortNo ?? '') || (sorts.length === 1 ? sorts[0]! : '');
    let group = groups.get(sortNo);
    if (!group) {
      group = { sortNo, pieces: 0, metres: 0 };
      groups.set(sortNo, group);
    }
    group.pieces++;
    group.metres += metres;
  }
  return [...groups.values()].map((g) => ({ ...g, metres: Math.round(g.metres * 100) / 100 }));
}

export function emptyQuality(): Quality {
  return { sortNos: [], quality: '', rate: null, pieces: [] };
}

export function qualitiesForOrder(
  order: { items: readonly OrderItem[] } | null,
  products: readonly Pick<ProductRef, 'id' | 'name'>[],
): Quality[] {
  if (!order) return [emptyQuality()];
  const rows = order.items
    .filter((it) => it.lineStatus !== 'rejected')
    .slice(0, MAX_QUALITIES)
    .map((it) => {
      const product = products.find((p) => p.id === it.productId);
      const shade = it.variant?.color ? ' · ' + it.variant.color : '';
      return { sortNos: [], quality: (product ? product.name : it.productId) + shade, rate: it.price, pieces: [] };
    });
  return rows.length ? rows : [emptyQuality()];
}

export function slipTotals(slip: Pick<PackingSlip, 'qualities'>) {
  let pieces = 0;
  let metres = 0;
  for (const q of slip.qualities ?? [])
    for (const piece of q.pieces ?? []) {
      const m = Number(piece.metres) || 0;
      if (m > 0) {
        pieces++;
        metres += m;
      }
    }
  return { pieces, metres: Math.round(metres * 100) / 100, sqMtr: Math.round(metres * 1.15 * 100) / 100 };
}

export const FULL_PACK_RATIO = 0.8;
export const CLOSE_PACK_RATIO = 0.8;

const scaledMetres = (m: number) => Math.round((Number(m) || 0) * 100);

// >= 80% of ordered metres counts as Fully Packed (0% is Not Packed; >0% to <80% is Partially packed).
export function isFullyPackedMetres(orderedMetres: number, packedMetres: number): boolean {
  return isCloseEligibleMetres(orderedMetres, packedMetres);
}

// 100% of ordered metres (exact to 0.01 m; 99.99% is not 100%) is required for automatic closure on dispatch.
export function isAutoClosePackedMetres(orderedMetres: number, packedMetres: number): boolean {
  if (packedMetres <= 0) return false;
  if (orderedMetres <= 0) return true;
  return scaledMetres(packedMetres) >= scaledMetres(orderedMetres);
}

// Inclusive 80% threshold for manual Close Order eligibility when Dispatched (79.99% never qualifies).
export function isCloseEligibleMetres(orderedMetres: number, packedMetres: number): boolean {
  if (packedMetres <= 0) return false;
  if (orderedMetres <= 0) return true;
  return scaledMetres(packedMetres) * 100 >= scaledMetres(orderedMetres) * 80;
}

// Floored integer packing percentage (0-100), capped at 100 so 79.99% displays as 79 and 99.99% as 99.
export function packingPct(orderedMetres: number, packedMetres: number): number {
  if (packedMetres <= 0) return 0;
  if (orderedMetres <= 0) return 100;
  const o = scaledMetres(orderedMetres);
  if (o <= 0) return 100;
  return Math.min(100, Math.floor((scaledMetres(packedMetres) * 100) / o));
}

export function packingProgressLabel(orderedMetres: number, packedMetres: number, fullyPacked?: boolean): string {
  if (fullyPacked || isFullyPackedMetres(orderedMetres, packedMetres)) return 'Fully Packed';
  if (packedMetres <= 0) return 'Not Packed';
  return `${packingPct(orderedMetres, packedMetres)}% Packed`;
}

export function isPartiallyPackedMetres(orderedMetres: number, packedMetres: number): boolean {
  return packedMetres > 0 && orderedMetres > 0 && !isFullyPackedMetres(orderedMetres, packedMetres);
}

export function orderPacked(slips: readonly Pick<PackingSlip, 'qualities'>[]) {
  const total = { pieces: 0, metres: 0 };
  for (const slip of slips) {
    const t = slipTotals(slip);
    total.pieces += t.pieces;
    total.metres += t.metres;
  }
  total.metres = Math.round(total.metres * 100) / 100;
  return total;
}
