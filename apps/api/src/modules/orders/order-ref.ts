import { parseOrderNumber } from '@cz/domain';
import { orderRef, requestRef } from '../carts/carts.service.js';

export interface Numbered {
  number: number;
  orderNumber?: number | null;
  tallySoNumber?: string | null;
}

// What the office and Tally know an order by. Once Tally holds a Sales Order voucher, its number is authoritative;
// before Tally syncs, the approved orderNumber stands in, and while still a request it carries the REQ number.
export function orderLabel(order: Numbered, placedAt?: Date | string | null) {
  const ordNum = order.orderNumber ?? (order.tallySoNumber ? parseOrderNumber(order.tallySoNumber) : null);
  return ordNum != null ? orderRef(ordNum, placedAt) : requestRef(order.number);
}

// The figure Tally's order reference and ORD identifier carry: the ORD once approved, never the draft request number.
export const orderNoOf = (order: Numbered): number | null =>
  order.orderNumber ?? (order.tallySoNumber ? parseOrderNumber(order.tallySoNumber) : null) ?? null;
