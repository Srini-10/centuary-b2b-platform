import type { PackingSummary, Slip, SlipCreate, SlipDraft, SlipPage, SlipQuery, SlipUpdate } from '@cz/contracts';
import { istDate, LOCKED_LINE_STATUSES, PACKABLE_STATUSES, qualitiesForOrder, slipTotals } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, ne, or, type SQL, sql } from 'drizzle-orm';
import { AuditService, changed, created, deleted } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import { type Db, type DbOrTx, reads, type Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { customers, invoices, orderEvents, orderItems, orders, packingSlips, products, type SlipQuality } from '../../database/schema/index.js';
import { letterheadFor } from '../companies/companies.service.js';
import { invoiceContext, restateCopies } from '../invoices/invoice-pricing.js';
import { assessOrderClosure, closeOrderInvoices } from '../orders/order-packing.js';
import { orderLabel } from '../orders/order-ref.js';
import { slipRef } from '../orders/orders.repository.js';
import { narrate } from '../tally/sales-order-fields.js';

const MODULE = 'Packing slips';

type SlipRow = typeof packingSlips.$inferSelect;
type OrderRow = Pick<
  typeof orders.$inferSelect,
  | 'id'
  | 'number'
  | 'orderNumber'
  | 'tallySoNumber'
  | 'orderedAt'
  | 'placedAt'
  | 'status'
  | 'payMode'
  | 'cutLength'
  | 'version'
  | 'companyId'
  | 'transport'
  | 'deliveryPlace'
  | 'deliveryMode'
  | 'deliveryDate'
  | 'lr'
  | 'remarks'
  | 'expectedDelivery'
  | 'discountPct'
  | 'discount'
  | 'proformaPct'
  | 'proformaDiscount'
  | 'tallySoNarration'
  | 'bookedGstNo'
  | 'withdrawnAt'
>;

const slipOrderSelect = {
  id: orders.id,
  number: orders.number,
  orderNumber: orders.orderNumber,
  tallySoNumber: orders.tallySoNumber,
  orderedAt: orders.orderedAt,
  placedAt: orders.placedAt,
  status: orders.status,
  payMode: orders.payMode,
  cutLength: orders.cutLength,
  version: orders.version,
  companyId: orders.companyId,
  transport: orders.transport,
  deliveryPlace: orders.deliveryPlace,
  deliveryMode: orders.deliveryMode,
  deliveryDate: orders.deliveryDate,
  lr: orders.lr,
  remarks: orders.remarks,
  expectedDelivery: orders.expectedDelivery,
  discountPct: orders.discountPct,
  discount: orders.discount,
  proformaPct: orders.proformaPct,
  proformaDiscount: orders.proformaDiscount,
  tallySoNarration: orders.tallySoNarration,
  bookedGstNo: orders.bookedGstNo,
  withdrawnAt: orders.withdrawnAt,
};

const totalsOf = (qualities: SlipQuality[]) =>
  slipTotals({ qualities: qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })) });

// A slip's packed pieces and metres, worked out in SQL as slipTotals does (pieces with metres above zero, metres to 2 places),
// so lists and the summary never ship the slips' JSON.
const slipPieces = sql<number>`(select count(*) from jsonb_array_elements(${packingSlips.qualities}) q, jsonb_array_elements(q->'pieces') p where (p->>'metres')::numeric > 0)::int`;
const slipMetres = sql<number>`(select coalesce(round(sum((p->>'metres')::numeric), 2), 0) from jsonb_array_elements(${packingSlips.qualities}) q, jsonb_array_elements(q->'pieces') p where (p->>'metres')::numeric > 0)`.mapWith(Number);

// Filled qualities lead and trailing blank slots are dropped, so the paper reads from the top.
function tidy(qualities: SlipCreate['qualities']): SlipQuality[] {
  return qualities.map((q) => {
    const pieces = q.pieces.map((p) => ({ sortNo: p.sortNo && q.sortNos.includes(p.sortNo) ? p.sortNo : '', metres: p.metres ? p.metres : null }));
    while (pieces.length && pieces.at(-1)!.metres === null && !pieces.at(-1)!.sortNo) pieces.pop();
    return { sortNos: [...new Set(q.sortNos)], quality: q.quality, rate: q.rate, pieces };
  });
}

@Injectable()
export class PackingService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async summary(viewer: AuthUser): Promise<PackingSummary> {
    const office = eq(orders.companyId, companyOf(viewer));
    const [[approved], [drafts], slips, packable] = await Promise.all([
      this.db
        .select({ n: count() })
        .from(orders)
        .where(and(office, eq(orders.status, 'Approved'), isNull(orders.withdrawnAt))),
      this.db
        .select({ n: count() })
        .from(packingSlips)
        .innerJoin(orders, eq(orders.id, packingSlips.orderId))
        .where(and(office, eq(packingSlips.status, 'Draft'))),
      this.db
        .select({ metres: sql<number>`coalesce(sum(${sql.identifier('slip')}.${sql.identifier('metres')}), 0)`.mapWith(Number) })
        .from(this.db.select({ metres: sql`${slipMetres}`.as('metres') }).from(packingSlips).innerJoin(orders, eq(orders.id, packingSlips.orderId)).where(and(office, ne(packingSlips.status, 'Cancelled'))).as('slip')),
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          orderNumber: orders.orderNumber,
          tallySoNumber: orders.tallySoNumber,
          orderedAt: orders.orderedAt,
          placedAt: orders.placedAt,
          business: customers.business,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(and(office, inArray(orders.status, PACKABLE_STATUSES), isNull(orders.withdrawnAt)))
        .orderBy(desc(orders.placedAt)),
    ]);
    const metres = slips[0]?.metres ?? 0;
    return {
      awaitingPacking: approved?.n ?? 0,
      drafts: drafts?.n ?? 0,
      metresPacked: Math.round(metres * 100) / 100,
      packable: packable.map((o) => ({ id: o.id, ref: orderLabel(o, o.orderedAt ?? o.placedAt), business: o.business })),
    };
  }

  async page(query: SlipQuery, viewer: AuthUser): Promise<SlipPage> {
    const where: SQL[] = [eq(orders.companyId, companyOf(viewer))];
    if (query.q) {
      const like = `%${query.q}%`;
      where.push(or(ilike(sql`'PS-' || ${packingSlips.number}`, like), ilike(packingSlips.serialNo, like), ilike(sql`'ORD-' || coalesce(${orders.orderNumber}, ${orders.number})`, like), ilike(customers.business, like))!);
    }
    if (query.customerId) where.push(eq(orders.customerId, query.customerId));
    if (query.status) where.push(eq(packingSlips.status, query.status));
    if (query.from) where.push(gte(packingSlips.date, query.from));
    if (query.to) where.push(lte(packingSlips.date, query.to));
    const filter = and(...where);
    const base = this.db.select({ n: count() }).from(packingSlips).innerJoin(orders, eq(orders.id, packingSlips.orderId)).innerJoin(customers, eq(customers.id, orders.customerId));
    const [rows, [total]] = await Promise.all([
      this.db
        .select({
          id: packingSlips.id,
          number: packingSlips.number,
          serialNo: packingSlips.serialNo,
          date: packingSlips.date,
          orderId: packingSlips.orderId,
          packingType: packingSlips.packingType,
          status: packingSlips.status,
          cancelReason: packingSlips.cancelReason,
          qualities: sql<number>`jsonb_array_length(${packingSlips.qualities})`.mapWith(Number),
          pieces: slipPieces,
          metres: slipMetres,
          requestNumber: orders.number,
          orderNumber: orders.orderNumber,
          tallySoNumber: orders.tallySoNumber,
          orderedAt: orders.orderedAt,
          placedAt: orders.placedAt,
          business: customers.business,
        })
        .from(packingSlips)
        .innerJoin(orders, eq(orders.id, packingSlips.orderId))
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(filter)
        .orderBy(desc(packingSlips.number))
        .offset(query.offset)
        .limit(query.limit),
      base.where(filter),
    ]);
    return {
      items: rows.map(({ number, requestNumber, orderNumber, tallySoNumber, orderedAt, placedAt, ...slip }) => ({
        id: slip.id,
        ref: slipRef(number),
        serialNo: slip.serialNo,
        date: slip.date,
        orderId: slip.orderId,
        orderRef: orderLabel({ number: requestNumber, orderNumber, tallySoNumber }, orderedAt ?? placedAt),
        business: slip.business,
        packingType: slip.packingType,
        qualities: slip.qualities,
        pieces: slip.pieces,
        metres: slip.metres,
        status: slip.status,
        cancelReason: slip.cancelReason,
      })),
      total: total?.n ?? 0,
    };
  }

  // The blank paper for a new slip: the order's qualities at their agreed rates and the serial it will most likely take.
  async draft(orderId: string, viewer: AuthUser): Promise<SlipDraft> {
    const companyId = companyOf(viewer);
    const order = await this.packableOrder(this.db, orderId, companyId);
    const [ctx, { rows }, summary, seller] = await Promise.all([
      invoiceContext(this.db, orderId),
      this.db.execute<{ next: number }>(sql`select case when is_called then last_value + 1 else last_value end::int as next from app.slip_seq`),
      this.orderSummary(this.db, order),
      letterheadFor(this.db, companyId),
    ]);
    const next = rows[0]!.next;
    return {
      ref: slipRef(next),
      serialNo: String(next),
      date: istDate(Date.now()),
      shift: 'Shift A',
      category: '',
      baleType: 'Full Bale',
      packingType: 'Bale',
      frGroup: '',
      collectorNo: '',
      exciseNo: '',
      contractNo: orderLabel(order, order.orderedAt ?? order.placedAt),
      sampleLength: '',
      flags: '',
      fentsRags: '',
      description: '',
      nettWt: null,
      grossWt: null,
      qualities: qualitiesForOrder(ctx.order, ctx.products).map((q) => ({ ...q, pieces: [] })),
      order: summary,
      seller,
    };
  }

  get(id: string, viewer: AuthUser) {
    return this.detail(this.db, id, companyOf(viewer));
  }

  // A slip is read through its order, so another company's slip is not found.
  async detail(db: DbOrTx, id: string, companyId: string): Promise<Slip> {
    const [[row], seller] = await reads(db,
      () => db
          .select({
            slip: packingSlips,
            order: slipOrderSelect,
          })
          .from(packingSlips)
          .innerJoin(orders, eq(orders.id, packingSlips.orderId))
          .where(and(eq(packingSlips.id, id), eq(orders.companyId, companyId))),
      () => letterheadFor(db, companyId),
    );
    if (!row) throw notFound('Packing slip');
    return this.toSlip(row.slip, await this.orderSummary(db, row.order), seller);
  }

  create(actor: AuthUser, input: SlipCreate): Promise<Slip> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      await this.packableOrder(tx, input.orderId, companyId, true);
      const { rows } = await tx.execute<{ n: number }>(sql`select nextval('app.slip_seq')::int as n`);
      const number = rows[0]!.n;
      const { orderId, serialNo, qualities, ...fields } = input;
      const [slip] = await tx
        .insert(packingSlips)
        .values({ ...fields, number, orderId, serialNo: serialNo || String(number), qualities: tidy(qualities) })
        .returning({ id: packingSlips.id });
      await this.audit.record(tx, actor, created(MODULE, slipRef(number), 'Save packing slip'));
      return this.detail(tx, slip!.id, companyId);
    });
  }

  update(actor: AuthUser, id: string, input: SlipUpdate): Promise<Slip> {
    return this.db.transaction(async (tx) => {
      const slip = await this.lock(tx, id, companyOf(actor), input.version);
      const order = await this.orderOf(tx, slip);
      if (LOCKED_LINE_STATUSES.includes(order.status)) throw new AppError('conflict', 409, `${orderLabel(order)} is ${order.status.toLowerCase()}, so its packing slips can't change now.`);
      const { version, qualities, ...fields } = input;
      const next = tidy(qualities);
      await tx.update(packingSlips).set({ ...fields, qualities: next, version: version + 1 }).where(eq(packingSlips.id, id));
      await restateCopies(tx, slip.orderId);
      if (slip.status === 'Completed') {
        await enqueue(tx, order.companyId, 'delivery_note', id, 'upsert');
      }
      const before = { ...totalsOf(slip.qualities), serialNo: slip.serialNo, date: slip.date };
      await this.audit.record(tx, actor, changed(MODULE, slipRef(slip.number), before, { ...totalsOf(next), serialNo: fields.serialNo, date: fields.date }, 'Save packing slip'));
      return this.detail(tx, id, order.companyId);
    });
  }

  // Completing the first slip moves an approved order to Packed.
  complete(actor: AuthUser, id: string, version: number): Promise<Slip> {
    return this.db.transaction(async (tx) => {
      const slip = await this.lock(tx, id, companyOf(actor), version);
      if (slip.status === 'Cancelled') throw new AppError('conflict', 409, `${slipRef(slip.number)} is cancelled, so it can't be completed.`);
      if (slip.status === 'Completed') throw new AppError('conflict', 409, `${slipRef(slip.number)} is already completed.`);
      const t = totalsOf(slip.qualities);
      if (!t.pieces) throw new AppError('validation_failed', 400, 'Enter at least one piece to complete packing.', [{ path: 'qualities', message: 'Enter at least one piece to complete packing' }]);
      await tx.update(packingSlips).set({ status: 'Completed', completedAt: new Date(), version: version + 1 }).where(eq(packingSlips.id, id));
      const order = await this.orderOf(tx, slip);
      if (order.status === 'Approved') {
        await tx.update(orders).set({ status: 'Packed', version: order.version + 1 }).where(eq(orders.id, order.id));
      }
      await tx.insert(orderEvents).values({
        orderId: order.id,
        state: 'Packed',
        note: `Packing slip ${slipRef(slip.number)} completed (${t.metres} m, ${t.pieces} pcs)`,
        actorId: actor.id,
      });
      await enqueue(tx, order.companyId, 'delivery_note', id, 'upsert');
      await this.audit.record(tx, actor, changed(MODULE, slipRef(slip.number), { status: 'Draft' }, { status: 'Completed' }, 'Complete packing'));
      if (order.status === 'Dispatched') {
        const check = await assessOrderClosure(tx, order.id);
        if (check.eligible) {
          await closeOrderInvoices(tx, order.id, new Date());
          await tx.update(orders).set({ status: 'Closed', version: order.version + 1 }).where(eq(orders.id, order.id));
          await tx.insert(orderEvents).values({ orderId: order.id, state: 'Closed', note: check.reason, actorId: actor.id });
          await this.audit.record(tx, actor, changed('Orders', orderLabel(order), { status: 'Dispatched' }, { status: 'Closed' }, 'Auto-close'));
        }
      }
      return this.detail(tx, id, order.companyId);
    });
  }

  remove(actor: AuthUser, id: string): Promise<void> {
    return this.db.transaction(async (tx) => {
      const slip = await this.lock(tx, id, companyOf(actor));
      if (slip.status !== 'Draft') throw new AppError('conflict', 409, `${slipRef(slip.number)} is completed, so it can't be deleted.`);
      const [invoiced] = await tx.select({ id: invoices.id }).from(invoices).where(eq(invoices.slipId, id)).limit(1);
      if (invoiced) throw new AppError('conflict', 409, `${slipRef(slip.number)} is linked to an invoice, so it can't be deleted.`);
      await tx.delete(packingSlips).where(eq(packingSlips.id, id));
      await this.audit.record(tx, actor, deleted(MODULE, slipRef(slip.number), 'Delete packing slip'));
    });
  }

  private toSlip(slip: SlipRow, order: Slip['order'], seller: Slip['seller']): Slip {
    const { id, number, orderId: _, createdAt: __, updatedAt: ___, completedAt, qualities, ...fields } = slip;
    return {
      ...fields,
      id,
      ref: slipRef(number),
      qualities,
      completedAt: completedAt?.toISOString() ?? null,
      totals: totalsOf(qualities),
      order,
      seller,
    };
  }

  private async orderSummary(db: DbOrTx, order: OrderRow): Promise<Slip['order']> {
    const [lines, [row]] = await reads(db,
      () => db
          .select({ name: products.name, color: orderItems.color, qty: orderItems.qty, price: orderItems.price, lineStatus: orderItems.lineStatus, cutLen: orderItems.cutLen, cutPiece: orderItems.cutPiece })
          .from(orderItems)
          .innerJoin(products, eq(products.id, orderItems.productId))
          .where(eq(orderItems.orderId, order.id))
          .orderBy(asc(orderItems.position)),
      () => db.select({ business: customers.business, address: customers.address, gstNo: customers.gstNo }).from(orders).innerJoin(customers, eq(customers.id, orders.customerId)).where(eq(orders.id, order.id)),
    );
    const live = lines.filter((l) => l.lineStatus !== 'rejected');
    return {
      id: order.id,
      ref: orderLabel(order, order.orderedAt ?? order.placedAt),
      business: row!.business,
      status: order.status,
      payMode: order.payMode,
      orderedMetres: live.reduce((sum, l) => sum + l.qty, 0),
      cutLength: order.cutLength,
      lineCuts: live.some((l) => (l.cutLen ?? 0) > 0 || (l.cutPiece ?? 0) > 0),
      qualities: live.map((l) => ({ quality: l.color ? `${l.name} · ${l.color}` : l.name, rate: l.price })),
      orderedAt: order.orderedAt?.toISOString() ?? null,
      placedAt: order.placedAt.toISOString(),
      address: row!.address,
      gstNo: order.bookedGstNo || row!.gstNo || null,
      transport: order.transport,
      deliveryPlace: order.deliveryPlace,
      deliveryMode: order.deliveryMode,
      deliveryDate: order.deliveryDate,
      lr: order.lr,
      narration:
        order.tallySoNarration.trim() ||
        narrate(order, {
          discountPct: Number(order.discountPct),
          discount: Number(order.discount),
          proformaPct: Number(order.proformaPct),
          proformaDiscount: Number(order.proformaDiscount),
        }),
    };
  }

  private async packableOrder(db: DbOrTx, orderId: string, companyId: string, lock = false): Promise<OrderRow> {
    const query = db
      .select(slipOrderSelect)
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.companyId, companyId)));
    const [order] = lock ? await query.for('update') : await query;
    if (!order) throw notFound('Order');
    if (!PACKABLE_STATUSES.includes(order.status) || order.withdrawnAt)
      throw new AppError('conflict', 409, `${orderLabel(order, order.orderedAt ?? order.placedAt)} is ${order.status.toLowerCase()}, so a packing slip can't be raised for it now.`);
    return order;
  }

  private async orderOf(tx: Tx, slip: SlipRow) {
    const [order] = await tx.select().from(orders).where(eq(orders.id, slip.orderId)).for('update');
    return order!;
  }

  private async lock(tx: Tx, id: string, companyId: string, version?: number) {
    const [slip] = await tx
      .select()
      .from(packingSlips)
      .where(and(eq(packingSlips.id, id), inArray(packingSlips.orderId, tx.select({ id: orders.id }).from(orders).where(eq(orders.companyId, companyId)))))
      .for('update');
    if (!slip) throw notFound('Packing slip');
    if (version !== undefined && slip.version !== version) throw new AppError('version_conflict', 409, 'This packing slip changed since you opened it. Reload to see the latest.');
    return slip;
  }
}
