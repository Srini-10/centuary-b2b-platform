import { assessOrderPacking, FULL_PACK_RATIO, type PackingAssessment, type PackingSlip, type ProductRef } from '@cz/domain';
import { and, eq, ne, sql } from 'drizzle-orm';
import { type Tx } from '../../database/client.js';
import { invoices, orderItems, orders, packingSlips, products } from '../../database/schema/index.js';

export function isDirectTallyInvoiceClosable(
  orderRow: { subtotal: number; total: number },
  tallyInvs: readonly { subtotal: number; total: number }[],
): boolean {
  if (tallyInvs.length === 0) return false;
  const billedSubtotal = Math.round(tallyInvs.reduce((sum, i) => sum + (Number(i.subtotal) || 0), 0) * 100) / 100;
  const billedTotal = Math.round(tallyInvs.reduce((sum, i) => sum + (Number(i.total) || 0), 0) * 100) / 100;
  const okBySubtotal = orderRow.subtotal > 0 && billedSubtotal >= Math.round(orderRow.subtotal * 100) / 100 - 1;
  const okByTotal = orderRow.total > 0 && billedTotal >= Math.round(orderRow.total * 100) / 100 - 1;
  return okBySubtotal || okByTotal || (orderRow.subtotal <= 0 && orderRow.total <= 0);
}

export interface OrderAutoCloseCheck {
  eligible: boolean;
  reason: string;
  assessment: PackingAssessment;
}

export async function closeOrderInvoices(tx: Tx, orderId: string, verifiedAt?: Date): Promise<void> {
  await tx
    .update(invoices)
    .set({
      payStatus: 'Closed',
      ...(verifiedAt ? { verifiedAt: sql`coalesce(${invoices.verifiedAt}, ${verifiedAt})` } : {}),
      version: sql`${invoices.version} + 1`,
    })
    .where(and(eq(invoices.orderId, orderId), ne(invoices.payStatus, 'Closed')));
}

export async function assessOrderClosure(tx: Tx, orderId: string): Promise<OrderAutoCloseCheck> {
  const [[orderRow], lines, slips, tallyInvs] = await Promise.all([
    tx.select({ subtotal: orders.subtotal, total: orders.total }).from(orders).where(eq(orders.id, orderId)),
    tx
      .select({
        productId: orderItems.productId,
        name: products.name,
        shortNo: products.shortNo,
        gstRate: products.gstRate,
        color: orderItems.color,
        size: orderItems.size,
        gsm: orderItems.gsm,
        qty: orderItems.qty,
        price: orderItems.price,
        lineStatus: orderItems.lineStatus,
      })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, orderId)),
    tx
      .select({
        id: packingSlips.id,
        orderId: packingSlips.orderId,
        serialNo: packingSlips.serialNo,
        status: packingSlips.status,
        qualities: packingSlips.qualities,
      })
      .from(packingSlips)
      .where(and(eq(packingSlips.orderId, orderId), ne(packingSlips.status, 'Cancelled'))),
    tx
      .select({ subtotal: invoices.subtotal, total: invoices.total })
      .from(invoices)
      .where(and(eq(invoices.orderId, orderId), eq(invoices.source, 'tally'))),
  ]);

  const productRefs: ProductRef[] = [
    ...new Map(lines.map((l) => [l.productId, { id: l.productId, name: l.name, shortNo: l.shortNo, gstRate: l.gstRate }])).values(),
  ];
  const domainSlips: PackingSlip[] = slips.map((s) => ({
    id: s.id,
    orderId: s.orderId,
    serialNo: s.serialNo,
    status: s.status,
    qualities: s.qualities.map((q) => ({
      ...q,
      pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })),
    })),
  }));
  const assessment = assessOrderPacking({
    items: lines.map((l) => ({
      productId: l.productId,
      variant: { color: l.color ?? '', size: l.size ?? '', gsm: l.gsm ?? '' },
      qty: l.qty,
      price: l.price,
      lineStatus: l.lineStatus,
    })),
    products: productRefs,
    slips: domainSlips,
  });

  if (slips.some((s) => s.status === 'Completed')) {
    if (assessment.autoCloseEligible) {
      return {
        eligible: true,
        reason: `Auto-closed — all requested qualities packed (${assessment.packedMetres} / ${assessment.orderedMetres} m · ${assessment.ratio}%) & dispatched`,
        assessment,
      };
    }
    return { eligible: false, reason: '', assessment };
  }

  // Direct GST invoice raised in Tally without packing slips: eligible when billed >= 100% of ordered value.
  if (slips.length === 0 && orderRow && isDirectTallyInvoiceClosable(orderRow, tallyInvs)) {
    return {
      eligible: true,
      reason: 'Auto-closed — direct Tally invoice dispatched',
      assessment,
    };
  }

  return { eligible: false, reason: '', assessment };
}

// Manual Close Order is only allowed once an order is Dispatched (80%+ packed or 100% direct Tally invoice).
// 100% packing must never allow manual closure before successful dispatch.
export async function assessManualOrderClosure(tx: Tx, orderId: string, status: string): Promise<OrderAutoCloseCheck> {
  const full = await assessOrderClosure(tx, orderId);
  if (status !== 'Dispatched') {
    return { eligible: false, reason: '', assessment: full.assessment };
  }
  if (full.eligible) return full;
  if (full.assessment.closeEligible) {
    return {
      eligible: true,
      reason: `Closed at ${full.assessment.packedMetres} / ${full.assessment.orderedMetres} m (${full.assessment.ratio}%)`,
      assessment: full.assessment,
    };
  }
  return { eligible: false, reason: '', assessment: full.assessment };
}

export const canAutoCloseDispatchedOrder = assessOrderClosure;
