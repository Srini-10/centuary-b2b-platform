import type { InvoiceSource } from './enums.js';
import { round2 } from './format.js';
import type { OrderItem, ProductRef } from './pricing.js';

const DAY = 86400000;

export interface PartyInvoice {
  customerId: string;
  source?: InvoiceSource;
  date: string;
  total: number;
  paid: number;
  payments: readonly { date: string }[];
}

const isTally = (i: Pick<PartyInvoice, 'source'>) => (i.source || 'tally') === 'tally';

// Only numbered Tally invoices count; office copies are neither owed nor received.
export function agentReceived(
  agentId: string,
  customers: readonly { id: string; agentId: string | null }[],
  invoices: readonly PartyInvoice[],
) {
  const ids = customers.filter((c) => c.agentId === agentId).map((c) => c.id);
  let billed = 0;
  let received = 0;
  for (const i of invoices) {
    if (!isTally(i) || !ids.includes(i.customerId)) continue;
    billed += i.total || 0;
    received += Math.min(i.paid || 0, i.total || 0);
  }
  return { billed: round2(billed), received: round2(received), pending: round2(billed - received), parties: ids.length };
}

export function latePaymentCount(customerId: string, invoices: readonly PartyInvoice[], reminderDays: number, now: number): number {
  const days = reminderDays || 30;
  return invoices.filter((i) => {
    if (i.customerId !== customerId || !isTally(i)) return false;
    const settledAt = i.payments.length ? new Date(i.payments.at(-1)!.date).getTime() : now;
    return (settledAt - new Date(i.date).getTime()) / DAY > days;
  }).length;
}

export function isLatePayer(customerId: string, invoices: readonly PartyInvoice[], reminderDays: number, now: number): boolean {
  return latePaymentCount(customerId, invoices, reminderDays, now) >= 3;
}

export function avgPaymentDays(customerId: string, invoices: readonly PartyInvoice[]): number | null {
  const spans: number[] = [];
  for (const i of invoices) {
    if (i.customerId !== customerId || !isTally(i) || !i.payments.length) continue;
    const last = new Date(i.payments.at(-1)!.date).getTime();
    spans.push((last - new Date(i.date).getTime()) / DAY);
  }
  if (!spans.length) return null;
  return Math.round(spans.reduce((a, b) => a + b, 0) / spans.length);
}

export function topProductsFor(
  customerId: string,
  orders: readonly { customerId: string; items: readonly OrderItem[] }[],
  products: readonly Pick<ProductRef, 'id' | 'name' | 'shortNo'>[],
  n = 10,
) {
  const metresBy = new Map<string, number>();
  for (const o of orders) {
    if (o.customerId !== customerId) continue;
    for (const it of o.items) {
      if (it.lineStatus === 'rejected') continue;
      metresBy.set(it.productId, (metresBy.get(it.productId) || 0) + it.qty);
    }
  }
  return [...metresBy.entries()]
    .map(([id, metres]) => {
      const p = products.find((x) => x.id === id);
      return { id, name: p ? p.name : id, shortNo: p ? p.shortNo : '', metres };
    })
    .sort((a, b) => b.metres - a.metres)
    .slice(0, n);
}
