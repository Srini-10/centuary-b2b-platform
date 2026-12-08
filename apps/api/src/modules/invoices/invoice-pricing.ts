import { type InvoiceContext, invoiceFigures, type ProductRef } from '@cz/domain';
import { and, asc, eq, ne } from 'drizzle-orm';
import { type DbOrTx, reads, type Tx } from '../../database/client.js';
import { invoices, orderItems, orders, packingSlips, products } from '../../database/schema/index.js';
import { orderLabel } from '../orders/order-ref.js';

export type InvoiceMoney = Pick<
  typeof invoices.$inferSelect,
  'slipId' | 'subtotal' | 'discountPct' | 'discount' | 'taxable' | 'cgst' | 'sgst' | 'total' | 'proformaPct' | 'proformaDiscount'
> & { igst?: number; isInterState?: boolean };

// The order columns, lines and slips the invoice maths reads.
const contextLineColumns = {
  productId: orderItems.productId,
  name: products.name,
  shortNo: products.shortNo,
  color: orderItems.color,
  size: orderItems.size,
  gsm: orderItems.gsm,
  qty: orderItems.qty,
  price: orderItems.price,
  gstRate: orderItems.gstRate,
  lineStatus: orderItems.lineStatus,
  tan: orderItems.tan,
  cutPiece: orderItems.cutPiece,
  cutLen: orderItems.cutLen,
};
type ContextOrder = Pick<typeof orders.$inferSelect, 'id' | 'number' | 'orderNumber' | 'proformaPct' | 'discountPct' | 'discount' | 'discountOfferId'>;
const contextLines = (db: DbOrTx, orderId: string) =>
  db.select(contextLineColumns).from(orderItems).innerJoin(products, eq(products.id, orderItems.productId)).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.position));
type ContextLine = Awaited<ReturnType<typeof contextLines>>[number];
const contextSlips = (db: DbOrTx, orderId: string) =>
  db
    .select({ id: packingSlips.id, serialNo: packingSlips.serialNo, status: packingSlips.status, qualities: packingSlips.qualities })
    .from(packingSlips)
    .where(and(eq(packingSlips.orderId, orderId), ne(packingSlips.status, 'Cancelled')))
    .orderBy(asc(packingSlips.number));
type ContextSlip = Pick<typeof packingSlips.$inferSelect, 'id' | 'serialNo' | 'status' | 'qualities'>;

// Everything the invoice maths reads for one order; lines keep the GST rate they were priced at.
export async function invoiceContext(db: DbOrTx, orderId: string): Promise<InvoiceContext> {
  const [[order], lines, slips] = await reads(db,
    () =>
      db
        .select({
          id: orders.id,
          number: orders.number,
          orderNumber: orders.orderNumber,
          proformaPct: orders.proformaPct,
          discountPct: orders.discountPct,
          discount: orders.discount,
          discountOfferId: orders.discountOfferId,
        })
        .from(orders)
        .where(eq(orders.id, orderId)),
    () => contextLines(db, orderId),
    () => contextSlips(db, orderId),
  );
  return order ? buildInvoiceContext(order, lines, slips) : { order: null, slips: [], products: [] };
}

// The same, for an order row the caller already holds.
export async function invoiceContextOf(db: DbOrTx, order: ContextOrder): Promise<InvoiceContext> {
  const [lines, slips] = await reads(db, () => contextLines(db, order.id), () => contextSlips(db, order.id));
  return buildInvoiceContext(order, lines, slips);
}

// The same context from rows a caller already holds: the order, its lines by position and its slips by number.
export function buildInvoiceContext(order: ContextOrder, lines: readonly ContextLine[], slips: readonly ContextSlip[]): InvoiceContext {
  const byProduct = new Map<string, ProductRef>();
  for (const l of lines) if (!byProduct.has(l.productId)) byProduct.set(l.productId, { id: l.productId, name: l.name, shortNo: l.shortNo, gstRate: l.gstRate });
  return {
    order: {
      id: order.id,
      orderNo: orderLabel(order),
      discountPct: order.discount > 0 || order.discountOfferId ? order.discountPct : 0,
      proforma: order.proformaPct ? { pct: order.proformaPct } : null,
      items: lines.map((l) => ({
        productId: l.productId,
        variant: { color: l.color ?? '', size: l.size ?? '', gsm: l.gsm ?? '' },
        qty: l.qty,
        price: l.price,
        lineStatus: l.lineStatus,
        tan: l.tan,
        cutPiece: l.cutPiece,
        cutLen: l.cutLen,
      })),
    },
    slips: slips.map((s) => ({
      id: s.id,
      orderId: order.id,
      serialNo: s.serialNo,
      status: s.status,
      qualities: s.qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })),
    })),
    products: [...byProduct.values()],
  };
}

export const figuresOf = (inv: InvoiceMoney, ctx: InvoiceContext) => invoiceFigures({ ...inv, slipId: inv.slipId }, ctx);

export function payStatusFor(paid: number, total: number): 'Fully Paid' | 'Partially Paid' | 'Pending Payment' {
  if (paid >= total && total > 0) return 'Fully Paid';
  if (paid > 0) return 'Partially Paid';
  return 'Pending Payment';
}

// Office copies follow their packing slip; an edited copy keeps its figures and is flagged for review instead.
export async function restateCopies(tx: Tx, orderId: string) {
  const copies = await tx.select().from(invoices).where(and(eq(invoices.orderId, orderId), eq(invoices.source, 'app')));
  if (!copies.length) return;
  const ctx = await invoiceContext(tx, orderId);
  await copies.reduce<Promise<void>>(
    (chain, copy) =>
      chain.then(async () => {
        const interState = (copy.igst ?? 0) > 0;
        const fig = figuresOf({ ...copy, isInterState: interState }, ctx);
        if (
          !fig.fromPacking ||
          (fig.total === copy.total &&
            fig.subtotal === copy.subtotal &&
            fig.cgst === copy.cgst &&
            fig.sgst === copy.sgst &&
            (fig.igst ?? 0) === (copy.igst ?? 0))
        ) {
          return;
        }
        if (copy.editedAt) {
          await tx.update(invoices).set({ needsReview: true }).where(eq(invoices.id, copy.id));
          return;
        }
        const paid = Math.min(copy.paid, fig.total);
        await tx
          .update(invoices)
          .set({
            subtotal: fig.subtotal,
            discountPct: fig.discountPct,
            discount: fig.discount,
            taxable: fig.taxable,
            cgst: fig.cgst,
            sgst: fig.sgst,
            igst: fig.igst ?? 0,
            total: fig.total,
            proformaPct: fig.proformaPct,
            proformaDiscount: fig.proformaDiscount,
            paid,
            payStatus: payStatusFor(paid, fig.total),
            version: copy.version + 1,
          })
          .where(eq(invoices.id, copy.id));
      }),
    Promise.resolve(),
  );
}

