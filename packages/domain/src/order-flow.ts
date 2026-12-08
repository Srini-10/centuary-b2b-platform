import { ORDER_FLOW, PROFORMA_FLOW, type OrderStatus, type PayMode } from './enums.js';

export function flowFor(payMode: PayMode | null | undefined): readonly OrderStatus[] {
  return payMode === 'Proforma' ? PROFORMA_FLOW : ORDER_FLOW;
}

export function nextStates(status: OrderStatus): OrderStatus[] {
  const i = (ORDER_FLOW as readonly OrderStatus[]).indexOf(status);
  if (i === -1 || i === ORDER_FLOW.length - 1) return [];
  return [ORDER_FLOW[i + 1]!];
}

export function orderRef(order: { orderNo?: string | null; id: string }): string {
  return order.orderNo || order.id;
}

export function requestNo(order: { requestNo?: string | null; orderNo?: string | null; id: string } | null): string {
  if (!order) return '';
  return order.requestNo || 'REQ-' + String(order.orderNo || order.id).replace(/\D/g, '');
}

const TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  'Pending Approval': ['Approved', 'Rejected', 'On Hold', 'Cancelled'],
  'On Hold': ['Pending Approval', 'Rejected'],
  Approved: ['Packed'],
  Packed: ['Proforma Invoice', 'Invoice Generated', 'Closed'],
  'Proforma Invoice': ['Payment Confirmed'],
  'Payment Confirmed': ['Invoice Generated', 'Closed'],
  'Invoice Generated': ['Dispatched', 'Closed'],
  Dispatched: ['Closed'],
  Closed: [],
  Rejected: ['Pending Approval'],
  Cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus, payMode: PayMode): boolean {
  if (!TRANSITIONS[from].includes(to)) return false;
  // A Packed proforma order must collect its advance before Tally can invoice it, though short-packed orders may close.
  if (from === 'Packed') return to === 'Closed' || to === (payMode === 'Proforma' ? 'Proforma Invoice' : 'Invoice Generated');
  return true;
}
