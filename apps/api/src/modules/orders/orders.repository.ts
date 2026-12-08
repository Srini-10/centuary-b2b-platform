import type { MyOrderPage, MyOrderQuery, OrderDetail, OrderPage, OrderQuery, PendingSummary } from '@cz/contracts';
import { type AppliedOffer, approvalIssues, assessOrderPacking, isFullyPackedMetres, type OrderStatus, type PackingAssessment, packingPct, type ProductRef, proformaFor, realVoucherNo, slipTotals, type TimelineNote, timelineSteps } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, isNotNull, isNull, ne, or, type SQL, sql, sum } from 'drizzle-orm';
import { type AuthUser, companyOf, partyOf, readScope } from '../../common/auth/tokens.service.js';
import { notFound } from '../../common/errors/app-error.js';
import { type Db, type DbOrTx, reads } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agents, customers, invoices, orderEvents, orderItems, orders, packingSlips, products, tallyOutbox } from '../../database/schema/index.js';
import { requestRef } from '../carts/carts.service.js';
import { buildInvoiceContext } from '../invoices/invoice-pricing.js';
import { salesOrderFields } from '../tally/sales-order-fields.js';
import { isDirectTallyInvoiceClosable } from './order-packing.js';
import { orderLabel } from './order-ref.js';

const itemCount = sql<number>`(select count(*) from ${orderItems} where ${orderItems.orderId} = ${orders.id})::int`;
// Completed packing slips only (excludes Draft and Cancelled slips) to match assessOrderPacking.
const packedMetres = sql<number>`coalesce((select sum((p->>'metres')::numeric) from ${packingSlips} s, jsonb_array_elements(s.qualities) q, jsonb_array_elements(q->'pieces') p where s.order_id = ${orders.id} and s.status = 'Completed' and (p->>'metres')::numeric > 0), 0)`.mapWith(Number);
const orderedMetres = sql<number>`coalesce((select sum(${orderItems.qty}) from ${orderItems} where ${orderItems.orderId} = ${orders.id} and ${orderItems.lineStatus} <> 'rejected'), 0)`.mapWith(Number);
export const slipRef = (number: number) => `PS-${number}`;
export const copyRef = (number: number) => `COPY-${number}`;
const placedOn = sql`(${orders.placedAt} at time zone 'Asia/Kolkata')::date`;
// A date filter on the Orders list runs on the order's own day — the approval that made it — and falls back to the day the
// request was placed for the history that was booked before that date was kept. Requests are still filtered on the request.
const orderedOn = sql`(coalesce(${orders.orderedAt}, ${orders.placedAt}) at time zone 'Asia/Kolkata')::date`;
// The ledger reads in order-number sequence: an approved order's own number, and until approval its request number stands in for it.
const orderSequence = sql`coalesce(${orders.orderNumber}, ${orders.number})`;

// Matches orderLabel() / parseOrderNumber() so blank or REQ-xxx values in tallySoNumber never leak onto /orders.
const HAS_TALLY_ORDER_NO = sql`btrim(coalesce(${orders.tallySoNumber}, '')) ~* '(^|[^0-9/])[0-9]+/[0-9]{2}-[0-9]{2}|(^|[^a-z])ord-?[0-9]+|^[0-9]+$'`;
const NOT_TALLY_CANCELLED = sql`not (${orders.placedBy} like 'Tally (%' and ${orders.status} = 'Cancelled')`;

// Orders past the request stage keep their numbers; a search matches either number or the party.
const search = (q: string) => {
  const like = `%${q}%`;
  return or(
    ilike(sql`'ORD-' || coalesce(${orders.orderNumber}, ${orders.number})`, like),
    ilike(sql`'REQ-' || ${orders.number}`, like),
    ilike(sql`coalesce(${orders.orderNumber}, ${orders.number}) || '/%'`, like),
    ilike(sql`cast(coalesce(${orders.orderNumber}, ${orders.number}) as text)`, like),
    ilike(sql`cast(${orders.number} as text)`, like),
    ilike(customers.business, like),
  )!;
};

// An app user sees their party's orders (a customer's in every assigned company, an agent's customers' in the company they work in), never one being edited.
export function visibleTo(user: AuthUser): SQL {
  const party = partyOf(user);
  return and(
    user.role === 'agent' ? eq(orders.agentId, party) : eq(orders.customerId, party),
    readScope(user, orders.companyId),
    isNull(orders.withdrawnAt),
  )!;
}

@Injectable()
export class OrdersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(query: OrderQuery, viewer: AuthUser): Promise<OrderPage> {
    const where: SQL[] = [eq(orders.companyId, companyOf(viewer))];
    if (query.stage === 'requests') {
      where.push(and(eq(orders.status, 'Pending Approval'), isNull(orders.withdrawnAt))!);
    } else if (query.stage === 'rejected') {
      where.push(and(eq(orders.status, 'Rejected'), isNull(orders.withdrawnAt))!);
    } else {
      // Orders screen: only show approved/numbered orders (never Pending Approval requests, unnumbered REQ rows, or cancelled Tally-book placeholders).
      where.push(
        and(
          ne(orders.status, 'Pending Approval'),
          or(isNotNull(orders.orderNumber), HAS_TALLY_ORDER_NO),
          NOT_TALLY_CANCELLED,
        )!,
      );
      if (!query.status) {
        where.push(ne(orders.status, 'Rejected'));
      }
    }
    if (query.q) where.push(search(query.q));
    if (query.agentIds) where.push(inArray(orders.agentId, query.agentIds.split(',')));
    if (query.customerId) where.push(eq(orders.customerId, query.customerId));
    if (query.status) where.push(eq(orders.status, query.status));
    const day = query.stage === 'requests' ? placedOn : orderedOn;
    if (query.from) where.push(sql`${day} >= ${query.from}`);
    if (query.to) where.push(sql`${day} <= ${query.to}`);
    const filter = and(...where);
    const [rows, [total]] = await Promise.all([
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          orderNumber: orders.orderNumber,
          version: orders.version,
          placedAt: orders.placedAt,
          orderedAt: orders.orderedAt,
          customerId: orders.customerId,
          business: customers.business,
          agentId: orders.agentId,
          agentName: agents.name,
          placedBy: orders.placedBy,
          itemCount,
          value: orders.total,
          status: orders.status,
          partial: orders.partial,
          payMode: orders.payMode,
          deliveryMode: orders.deliveryMode,
          tags: orders.tags,
          orderedMetres,
          packedMetres,
          tallyVoucher: orders.tallySoNumber,
          rejectReason: orders.rejectReason,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(agents, eq(agents.id, orders.agentId))
        .where(filter)
        .orderBy(desc(orderSequence))
        .offset(query.offset)
        .limit(query.limit),
      this.db
        .select({ n: count() })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(filter),
    ]);
    return {
      items: rows.map(({ number, orderNumber, placedAt, orderedAt, deliveryMode, tallyVoucher, ...row }) => {
        const cleanVoucher = realVoucherNo(tallyVoucher);
        return {
          ...row,
          tallyVoucher: cleanVoucher,
          ref: orderLabel({ number, orderNumber, tallySoNumber: cleanVoucher }, orderedAt ?? placedAt),
        requestNo: requestRef(number),
        placedAt: placedAt.toISOString(),
        orderedAt: orderedAt?.toISOString() ?? null,
        scheduled: deliveryMode === 'Scheduled Delivery',
          orderedMetres: Math.round(row.orderedMetres * 100) / 100,
          packedMetres: Math.round(row.packedMetres * 100) / 100,
          packingPct: packingPct(Math.round(row.orderedMetres * 100) / 100, Math.round(row.packedMetres * 100) / 100),
          fullyPacked: isFullyPackedMetres(Math.round(row.orderedMetres * 100) / 100, Math.round(row.packedMetres * 100) / 100),
        };
      }),
      total: total?.n ?? 0,
    };
  }

  async pendingSummary(viewer: AuthUser): Promise<PendingSummary> {
    const [row] = await this.db
      .select({ count: count(), value: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(and(eq(orders.companyId, companyOf(viewer)), eq(orders.status, 'Pending Approval'), isNull(orders.withdrawnAt)));
    return { count: row?.count ?? 0, value: row?.value ?? 0 };
  }

  async myPage(user: AuthUser, query: MyOrderQuery): Promise<MyOrderPage> {
    const where: SQL[] = [
      visibleTo(user),
      or(isNotNull(orders.orderNumber), HAS_TALLY_ORDER_NO, sql`${orders.placedBy} not like 'Tally (%'`)!,
      NOT_TALLY_CANCELLED,
    ];
    if (query.status) where.push(eq(orders.status, query.status));
    if (query.q) where.push(search(query.q));
    const filter = and(...where);
    const [rows, [total]] = await Promise.all([
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          orderNumber: orders.orderNumber,
          tallySoNumber: orders.tallySoNumber,
          placedAt: orders.placedAt,
          orderedAt: orders.orderedAt,
          business: customers.business,
          itemCount,
          value: orders.total,
          status: orders.status,
          orderedMetres,
          packedMetres,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(filter)
        // The app's own list runs newest first on the date each entry was made: the order date once approved, the request date while it waits.
        .orderBy(desc(sql`coalesce(${orders.orderedAt}, ${orders.placedAt})`))
        .offset(query.offset)
        .limit(query.limit),
      this.db
        .select({ n: count() })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(filter),
    ]);
    return {
      items: rows.map(({ number, orderNumber, tallySoNumber, placedAt, orderedAt, ...row }) => ({
        ...row,
        orderedMetres: Math.round(row.orderedMetres * 100) / 100,
        packedMetres: Math.round(row.packedMetres * 100) / 100,
        packingPct: packingPct(Math.round(row.orderedMetres * 100) / 100, Math.round(row.packedMetres * 100) / 100),
        fullyPacked: isFullyPackedMetres(Math.round(row.orderedMetres * 100) / 100, Math.round(row.packedMetres * 100) / 100),
        ref: orderLabel({ number, orderNumber, tallySoNumber }, orderedAt ?? placedAt),
        placedAt: placedAt.toISOString(),
        orderedAt: orderedAt?.toISOString() ?? null,
      })),
      total: total?.n ?? 0,
    };
  }

  // The Sales Order Tally holds for an approved order, or the one waiting to be written; null before approval.
  private queuedSalesOrder(db: DbOrTx, orderId: string) {
    return db
      .select({ status: tallyOutbox.status, result: tallyOutbox.result, errorMessage: tallyOutbox.errorMessage })
      .from(tallyOutbox)
      .where(and(eq(tallyOutbox.kind, 'sales_order'), eq(tallyOutbox.refId, orderId)))
      .orderBy(desc(tallyOutbox.createdAt))
      .limit(1);
  }

  private tally(
    o: typeof orders.$inferSelect,
    queued: { status: string; result: string | null; errorMessage: string | null } | undefined,
    partyAddress: string,
    agentName: string | null,
    tallyInvoiceNo = '',
  ): OrderDetail['tally'] {
    if (!o.tallySoGuid && !queued) return null;
    const fields = salesOrderFields(o, partyAddress, agentName);
    let state: 'in_tally' | 'failed' | 'queued';
    if (o.tallySoGuid) {
      state = 'in_tally';
    } else if (queued?.status === 'failed' || queued?.status === 'needs_review') {
      state = 'failed';
    } else {
      state = 'queued';
    }
    return {
      state,
      voucherNo: realVoucherNo(o.tallySoNumber) ?? realVoucherNo(o.voucherNo) ?? '',
      orderNo: orderLabel(o, o.orderedAt ?? o.placedAt),
      invoiceNo: tallyInvoiceNo,
      transporterName: fields.transporterName,
      deliveryPlace: fields.deliveryPlace,
      lineAgentName: fields.lineAgentName,
      // Once Tally holds the Sales Order, its narration is what the office actually wrote there.
      narration: o.tallySoNarration || fields.narration,
      sentAt: o.tallySoSyncedAt?.toISOString() ?? null,
      message: o.tallySoGuid ? '' : (queued?.errorMessage || queued?.result || ''),
    };
  }

  // Non-staff callers receive only safe Tally Sales Order metadata; internal sync errors, timestamps, raw narration, and remarks stay hidden.
  private safeTally(
    o: typeof orders.$inferSelect,
    partyAddress: string,
    agentName: string | null,
    tallyInvoiceNo = '',
  ): OrderDetail['tally'] {
    const approved =
      Boolean(o.tallySoGuid) ||
      (o.status !== 'Pending Approval' && o.status !== 'Rejected' && o.status !== 'Cancelled' && o.status !== 'On Hold');
    if (!approved) return null;
    const fields = salesOrderFields({ ...o, remarks: '' }, partyAddress, agentName);
    return {
      state: o.tallySoGuid ? 'in_tally' : 'queued',
      voucherNo: realVoucherNo(o.tallySoNumber) ?? realVoucherNo(o.voucherNo) ?? '',
      orderNo: orderLabel(o, o.orderedAt ?? o.placedAt),
      invoiceNo: tallyInvoiceNo,
      transporterName: fields.transporterName,
      deliveryPlace: fields.deliveryPlace,
      narration: fields.narration,
    };
  }

  // Tags are internal to the office: app users never receive them. The office reads only the company it works in.
  async detail(db: DbOrTx, id: string, viewer: AuthUser, scope?: SQL): Promise<OrderDetail> {
    const office = viewer.kind === 'staff' ? eq(orders.companyId, companyOf(viewer)) : undefined;
    const staff = viewer.kind === 'staff';
    // The reads are independent (see reads()). Rows of an order the viewer may not open are read but never returned:
    // the header check below throws first.
    const [[row], lines, events, slips, documents, [queued]] = await reads(db,
      () => db
        .select({
          order: orders,
          business: customers.business,
          contact: customers.contact,
          mobile: customers.mobile,
          gstNo: customers.gstNo,
          address: customers.address,
          agentName: agents.name,
          territory: agents.territory,
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(agents, eq(agents.id, orders.agentId))
        .where(and(eq(orders.id, id), office, scope)),
      () => db
        .select({
          id: orderItems.id,
          productId: orderItems.productId,
          name: products.name,
          shortNo: products.shortNo,
          unit: products.unit,
          color: orderItems.color,
          size: orderItems.size,
          gsm: orderItems.gsm,
          qty: orderItems.qty,
          price: orderItems.price,
          tan: orderItems.tan,
          cutPiece: orderItems.cutPiece,
          cutLen: orderItems.cutLen,
          lineStatus: orderItems.lineStatus,
          rejectReason: orderItems.rejectReason,
          gstRate: orderItems.gstRate,
        })
        .from(orderItems)
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(eq(orderItems.orderId, id))
        .orderBy(asc(orderItems.position)),
      () => db
        .select({ state: orderEvents.state, at: orderEvents.at, note: orderEvents.note })
        .from(orderEvents)
        .where(eq(orderEvents.orderId, id))
        .orderBy(asc(orderEvents.at)),
      // Slips are read for the advance of a proforma too; only the office receives them.
      () => db.select().from(packingSlips).where(eq(packingSlips.orderId, id)).orderBy(asc(packingSlips.number)),
      () => db
        .select({
          id: invoices.id,
          source: invoices.source,
          number: invoices.number,
          copyNumber: invoices.copyNumber,
          slipId: invoices.slipId,
          subtotal: invoices.subtotal,
          total: invoices.total,
        })
        .from(invoices)
        .where(staff ? eq(invoices.orderId, id) : and(eq(invoices.orderId, id), ne(invoices.source, 'app')))
        .orderBy(asc(invoices.createdAt)),
      () => staff ? this.queuedSalesOrder(db, id) : [],
    );
    if (!row) throw notFound('Order');
    const o = row.order;
    const queuedForTally = o.tallySoGuid ? undefined : queued;
    const tallyInvoiceNo = [
      ...new Set(documents.filter((d) => d.source === 'tally' && d.number).map((d) => d.number!.trim()).filter(Boolean)),
    ].join(', ');
    const applied: AppliedOffer[] = Array.isArray(o.appliedOffers) ? [...o.appliedOffers] : [];
    if (!applied.length) {
      if (o.proformaPct > 0 && o.proformaOfferId) {
        applied.push({
          id: o.proformaOfferId,
          label: o.proformaLabel?.trim() || 'Proforma advance discount',
          pct: o.proformaPct,
          type: 'proforma',
        });
      }
      if (o.discountPct > 0 && (o.discountOfferId || o.discount > 0)) {
        applied.push({
          ...(o.discountOfferId ? { id: o.discountOfferId } : {}),
          label: o.discountLabel?.trim() || 'Volume discount',
          pct: o.discountPct,
          type: 'volume',
        });
      }
    }
    const resolvedDiscountPct =
      applied.find((a) => a.type !== 'proforma')?.pct ?? (o.discount > 0 || o.discountOfferId ? o.discountPct : 0);
    const packingCtx = buildInvoiceContext(o, lines, slips.filter((s) => s.status !== 'Cancelled'));
    const packing = packingCtx.order
      ? assessOrderPacking({
          items: packingCtx.order.items,
          products: packingCtx.products as ProductRef[],
          slips: packingCtx.slips,
        })
      : undefined;
    const activeSlips = slips.filter((s) => s.status !== 'Cancelled');
    const tallyDocs = documents.filter((d) => d.source === 'tally');
    const fullyPacked =
      (packing?.fullyPacked ?? false) ||
      (activeSlips.length === 0 && isDirectTallyInvoiceClosable({ subtotal: o.subtotal, total: o.total }, tallyDocs));
    return {
      id: o.id,
      voucherNo: realVoucherNo(o.voucherNo) ?? realVoucherNo(o.tallySoNumber) ?? null,
      ref: orderLabel(o, o.orderedAt ?? o.placedAt),
      requestNo: requestRef(o.number),
      version: o.version,
      status: o.status,
      placedAt: o.placedAt.toISOString(),
      orderedAt: o.orderedAt?.toISOString() ?? null,
      placedBy: o.placedBy,
      partial: o.partial,
      payMode: o.payMode,
      proforma: o.proformaLabel ? { label: o.proformaLabel, pct: o.proformaPct } : null,
      rejectReason: o.rejectReason,
      holdReason: o.holdReason,
      lr: o.lr,
      cutLength: o.cutLength,
      deliveryMode: o.deliveryMode,
      deliveryDate: o.deliveryDate,
      expectedDelivery: o.expectedDelivery,
      transport: o.transport,
      deliveryPlace: o.deliveryPlace,
      remarks: o.remarks,
      withdrawn: o.withdrawnAt !== null,
      tally: staff
        ? this.tally(o, queuedForTally, row.address, row.agentName, tallyInvoiceNo)
        : this.safeTally(o, row.address, row.agentName, tallyInvoiceNo),
      tags: staff ? o.tags : undefined,
      // Active read-only packing slips and their Tally DN numbers reach app users; cancelled slips stay internal to the office.
      slips: slips
        .filter((slip) => staff || slip.status !== 'Cancelled')
        .map((slip) => {
          const totals = slipTotals({
            qualities: slip.qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })),
          });
          return {
            id: slip.id,
            ref: slipRef(slip.number),
            packingType: slip.packingType,
            date: slip.date,
            pieces: totals.pieces,
            metres: totals.metres,
            status: slip.status,
            cancelReason: slip.cancelReason,
            source: slip.source,
            tallyDnNumber: slip.tallyDnNumber,
          };
        }),
      documents: documents.map((d) => {
        const matchedSlip = d.slipId ? slips.find((slip) => slip.id === d.slipId) : undefined;
        return {
          id: d.id,
          source: d.source,
          ref: d.number ?? copyRef(d.copyNumber!),
          slipId: d.slipId,
          slipRef: matchedSlip ? slipRef(matchedSlip.number) : null,
        };
      }),
      fullyPacked,
      packingPct: packing?.ratio ?? 0,
      canClose: o.status === 'Dispatched' && (fullyPacked || Boolean(packing?.closeEligible)),
      proformaSlipId: o.proformaSlipId,
      proformaDue: proformaDue(o, lines, slips),
      advance:
        o.advanceMethod && o.advanceAmount !== null && o.advanceAt
          ? { method: o.advanceMethod, ref: o.advanceRef, amount: o.advanceAmount, at: o.advanceAt.toISOString(), notes: o.advanceNotes }
          : null,
      // The GSTIN and phone the order was booked on. A sale that came out of Tally's own books was never approved here,
      // so it shows the party's live ledger values rather than the empty snapshot an unapproved request carries.
      bookedGstNo: o.bookedGstNo || row.gstNo || '',
      bookedMobile: o.bookedMobile || row.mobile,
      // Why a request still waiting cannot be approved, told to the office before it clicks rather than after.
      approvalIssues: o.status === 'Pending Approval' && !o.withdrawnAt ? approvalIssues({ business: row.business, gstNo: row.gstNo, mobile: row.mobile }) : [],
      customer: {
        id: o.customerId,
        business: row.business,
        contact: row.contact,
        mobile: row.mobile,
        gstNo: row.gstNo,
        address: row.address,
      },
      agent: o.agentId ? { id: o.agentId, name: row.agentName!, territory: row.territory! } : null,
      lines: lines.map(({ gstRate: _, ...line }) => line),
      totals: {
        subtotal: o.subtotal,
        discountPct: resolvedDiscountPct,
        discount: o.discount,
        taxable: o.taxable,
        cgst: o.cgst,
        sgst: o.sgst,
        igst: o.igst ?? 0,
        gst: o.cgst + o.sgst + (o.igst ?? 0),
        total: o.total,
        proformaPct: o.proformaPct,
        proformaDiscount: o.proformaDiscount,
        offers: applied,
      },
      timeline: timelineSteps(
        o.status,
        o.payMode,
        events.map((e) => ({ ...e, at: e.at.toISOString() })),
        packingProgressNotes(lines, slips, o.status, events, packing),
      ),
    };
  }

}

function latestSlipTimestamp(slips: (typeof packingSlips.$inferSelect)[]): string | null {
  let latestMs = -1;
  for (const s of slips) {
    const dt = s.completedAt ?? s.tallyDnSyncedAt ?? s.updatedAt ?? s.createdAt;
    if (dt && dt.getTime() > latestMs) latestMs = dt.getTime();
  }
  return latestMs >= 0 ? new Date(latestMs).toISOString() : null;
}

export function packingProgressNotes(
  lines: { lineStatus: string; qty: number }[],
  slips: (typeof packingSlips.$inferSelect)[],
  status: OrderStatus,
  events: readonly { state: OrderStatus; at: Date }[] = [],
  assessment?: PackingAssessment,
): Partial<Record<OrderStatus, TimelineNote[]>> {
  const activeSlips = slips.filter((s) => s.status !== 'Cancelled');
  if (!activeSlips.length) {
    if (status === 'Invoice Generated' || status === 'Dispatched' || status === 'Closed') {
      const invoicedAt = events.find((e) => e.state === 'Invoice Generated')?.at ?? null;
      return {
        Packed: [
          {
            text: 'Direct GST invoice raised in Tally (no packing slip)',
            at: invoicedAt ? invoicedAt.toISOString() : null,
          },
        ],
      };
    }
    return {};
  }
  const ordered = assessment?.orderedMetres ?? Math.round(lines.reduce((sum, l) => sum + (l.lineStatus === 'rejected' ? 0 : l.qty), 0) * 100) / 100;
  const completed = activeSlips.filter((s) => s.status === 'Completed');
  const drafts = activeSlips.length - completed.length;
  const packed =
    assessment?.packedMetres ??
    Math.round(
      completed.reduce((sum, s) => {
        const t = slipTotals({ qualities: s.qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })) });
        return sum + t.metres;
      }, 0) * 100,
    ) / 100;
  const draftsNote = drafts ? `, ${drafts} draft` : '';
  const counts = `${completed.length} completed${draftsNote}`;
  const isFull = assessment ? assessment.fullyPacked : isFullyPackedMetres(ordered, packed);
  let summary: string;
  if (!completed.length) {
    summary = `Packing in progress — ${drafts} draft slip(s), 0 / ${ordered} m packed`;
  } else if (isFull) {
    summary = ordered > 0 ? `Fully packed (${packed} / ${ordered} m) · ${counts}` : `Packed (${packed} m) · ${counts}`;
  } else if (ordered > 0) {
    summary = `Partially packed (${packed} / ${ordered} m) · ${counts}`;
  } else {
    summary = `Packed (${packed} m) · ${counts}`;
  }
  return { Packed: [{ text: summary, at: latestSlipTimestamp(completed.length ? completed : activeSlips) }] };
}

// The advance a proforma asks for: its chosen packing slip, or all completed slips when packed, or order total before packing.
function proformaDue(order: typeof orders.$inferSelect, lines: Parameters<typeof buildInvoiceContext>[1], slips: Parameters<typeof buildInvoiceContext>[2]) {
  const activeSlips = slips.filter((s) => s.status !== 'Cancelled');
  const ctx = buildInvoiceContext(order, lines, activeSlips);
  const slip = order.proformaSlipId ? ctx.slips.find((s) => s.id === order.proformaSlipId) : undefined;
  if (slip) return proformaFor(ctx.order!, ctx.products, slip).totals.total;
  const completed = ctx.slips.filter((s) => s.status === 'Completed');
  if (completed.length > 0) {
    return proformaFor(ctx.order!, ctx.products, { qualities: completed.flatMap((s) => s.qualities) }).totals.total;
  }
  return order.total;
}
