import type {
  InvoiceDetail,
  InvoiceEditInput,
  InvoiceHeadInput,
  InvoicePage,
  InvoiceQuery,
  PaymentInput,
  PaymentsOverview,
  PaymentsQuery,
  ProformaDetail,
  ProformaPage,
  ProformaQuery,
  ReminderView,
} from '@cz/contracts';
import { fyQuarterStart, INR, isInterStateSupply, parseBaleDescription, parseOrderNumber, type PayMode, type PayStatus, proformaFor, reminderFor, slipTotals } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, ne, notInArray, or, type SQL, sql } from 'drizzle-orm';
import { AuditService, changed } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import { type Db, type DbOrTx, reads, type Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agents, customerCompanies, customers, invoices, orderEvents, orderItems, orders, packingSlips, payments, products, staffProfiles, tallyProformas, type TallyInvoiceSnapshot } from '../../database/schema/index.js';
import { letterheadFor, partyLedgerState } from '../companies/companies.service.js';
import { orderLabel } from '../orders/order-ref.js';
import { copyRef, slipRef } from '../orders/orders.repository.js';
import { narrate } from '../tally/sales-order-fields.js';
import { SettingsService } from '../settings/settings.service.js';
import { buildInvoiceContext, figuresOf, invoiceContextOf, payStatusFor } from './invoice-pricing.js';

const MODULE = 'Invoices';
type InvoiceRow = typeof invoices.$inferSelect;

// Only numbered invoices are receivables; the office's own copies are documents and never owed.
export const receivable = ne(invoices.source, 'app');
const issuedOn = sql`(${invoices.date} at time zone 'Asia/Kolkata')::date`;
export const invoiceRef = (inv: Pick<InvoiceRow, 'number' | 'copyNumber'>) => inv.number ?? copyRef(inv.copyNumber!);

export function reminderOf(inv: Pick<InvoiceRow, 'payStatus' | 'date' | 'total' | 'paid'>, days: number, now = Date.now()): ReminderView | null {
  return reminderFor({ ...inv, date: inv.date.toISOString() }, days, now);
}

function toIsoDateTime(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return new Date(`${trimmed}T00:00:00+05:30`).toISOString();
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function snapshotToInvoiceLines(snap: TallyInvoiceSnapshot | null | undefined, orderRefStr: string): InvoiceDetail['lines'] | null {
  if (!snap?.lines?.length) return null;
  return snap.lines.map((l, idx) => ({
    lNo: String(idx + 1),
    orderNo: orderRefStr,
    desc: l.item,
    bale: l.bale ?? '',
    pieces: l.pieces ?? '',
    metres: l.qty,
    rate: l.rate,
    amount: l.amount,
    ...(l.gstRate !== undefined ? { gstRate: l.gstRate } : {}),
    ...(l.hsn ? { hsn: l.hsn } : {}),
    parts: [],
  }));
}

// The customer's agent in the invoice's own company.
const agentOfInvoice = and(eq(customerCompanies.customerId, invoices.customerId), eq(customerCompanies.companyId, invoices.companyId));

function invoiceFilters(query: Omit<PaymentsQuery, 'invoiceId'>, companyId: string): SQL[] {
  const where: SQL[] = [receivable, eq(invoices.companyId, companyId)];
  if (query.q) {
    const like = `%${query.q}%`;
    where.push(or(ilike(invoices.number, like), ilike(customers.business, like), ilike(sql`'ORD-' || coalesce(${orders.orderNumber}, ${orders.number})`, like))!);
  }
  if (query.customerId) where.push(eq(invoices.customerId, query.customerId));
  if (query.agentIds) where.push(inArray(customerCompanies.agentId, query.agentIds.split(',')));
  if (query.payStatus) where.push(eq(invoices.payStatus, query.payStatus));
  if (query.payMode) where.push(eq(invoices.payMode, query.payMode));
  if (query.from) where.push(sql`${issuedOn} >= ${query.from}`);
  if (query.to) where.push(sql`${issuedOn} <= ${query.to}`);
  return where;
}

@Injectable()
export class InvoicesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  // The book holds the numbered GST invoices from Tally; office copies stay on their orders.
  async page(query: InvoiceQuery, viewer: AuthUser): Promise<InvoicePage> {
    const companyId = companyOf(viewer);
    const filter = and(...invoiceFilters(query, companyId));
    const [rows, [total], [copies], reminders] = await Promise.all([
      this.db
        .select({
          invoice: invoices,
          business: customers.business,
          requestNumber: orders.number,
          orderNumber: orders.orderNumber,
          tallySoNumber: orders.tallySoNumber,
          orderedAt: orders.orderedAt,
          placedAt: orders.placedAt,
        })
        .from(invoices)
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .leftJoin(customerCompanies, agentOfInvoice)
        .where(filter)
        .orderBy(desc(invoices.date))
        .offset(query.offset)
        .limit(query.limit),
      this.db
        .select({ n: count() })
        .from(invoices)
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .leftJoin(customerCompanies, agentOfInvoice)
        .where(filter),
      this.db
        .select({ n: count() })
        .from(invoices)
        .where(and(eq(invoices.companyId, companyId), eq(invoices.source, 'app'))),
      this.settings.reminders(companyId),
    ]);
    return {
      items: rows.map(({ invoice: i, business, requestNumber, orderNumber, tallySoNumber, orderedAt, placedAt }) => ({
        id: i.id,
        number: invoiceRef(i),
        date: i.date.toISOString(),
        customerId: i.customerId,
        business,
        orderId: i.orderId,
        orderRef:
          orderNumber != null || (tallySoNumber != null && parseOrderNumber(tallySoNumber) !== null)
            ? orderLabel({ number: requestNumber, orderNumber, tallySoNumber }, orderedAt ?? placedAt)
            : 'Tally direct',
        total: i.total,
        paid: i.paid,
        payStatus: i.payStatus,
        payMode: i.payMode,
        reminder: reminders.remindersOn ? reminderOf(i, reminders.reminderDays) : null,
      })),
      total: total?.n ?? 0,
      officeCopies: copies?.n ?? 0,
      remindersOn: reminders.remindersOn,
    };
  }

  get(id: string, viewer: AuthUser) {
    return this.detail(this.db, id, companyOf(viewer));
  }

  // The pad shows the goods as packed; an edited invoice keeps the tax and total the office entered.
  async detail(db: DbOrTx, id: string, companyId: string): Promise<InvoiceDetail> {
    // The header, receipts, settings and letterhead are independent; the pricing context follows from the header's order.
    const [[row], paymentRows, reminders, seller] = await reads(db,
      () => db
        .select({
          invoice: invoices,
          order: orders,
          business: customers.business,
          address: customers.address,
          gstNo: customers.gstNo,
          city: customers.city,
          agentName: agents.name,
          slipNumber: packingSlips.number,
          editorName: staffProfiles.name,
        })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .leftJoin(customerCompanies, agentOfInvoice)
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .leftJoin(packingSlips, eq(packingSlips.id, invoices.slipId))
        .leftJoin(staffProfiles, eq(staffProfiles.userId, invoices.editedById))
        .where(and(eq(invoices.id, id), eq(invoices.companyId, companyId))),
      () => db.select().from(payments).where(eq(payments.invoiceId, id)).orderBy(asc(payments.receivedAt)),
      () => this.settings.reminders(companyId, db),
      () => letterheadFor(db, companyId),
    );
    if (!row) throw notFound('Invoice');
    const i = row.invoice;
    const partyState = await partyLedgerState(db, companyId, row.order.customerId);
    const interState = (i.igst ?? 0) > 0 || isInterStateSupply(seller.gstin, row.gstNo, `${row.city ?? ''} ${row.address ?? ''}`, undefined, partyState);
    const [ctx, completedSlips, linkedProformas] = await Promise.all([
      invoiceContextOf(db, row.order),
      db
        .select({
          id: packingSlips.id,
          number: packingSlips.number,
          serialNo: packingSlips.serialNo,
          tallyDnNumber: packingSlips.tallyDnNumber,
          date: packingSlips.date,
          description: packingSlips.description,
        })
        .from(packingSlips)
        .where(and(eq(packingSlips.orderId, row.order.id), eq(packingSlips.status, 'Completed')))
        .orderBy(asc(packingSlips.number)),
      db
        .select({ id: tallyProformas.id })
        .from(tallyProformas)
        .where(and(eq(tallyProformas.orderId, row.order.id), eq(tallyProformas.cancelled, false)))
        .limit(1),
    ]);
    const snap = i.source === 'tally' ? i.tallySnapshot : null;
    const fig = figuresOf({ ...i, isInterState: interState }, ctx);
    const matchedSlips = i.slipId ? completedSlips.filter((s) => s.id === i.slipId) : completedSlips;
    const deliveryNote = snap?.deliveryNote || ([...new Set(matchedSlips.map((s) => s.tallyDnNumber || slipRef(s.number)).filter(Boolean))].join(', ') || null);
    const deliveryNoteDate = snap?.deliveryNoteDate || matchedSlips.at(-1)?.date || null;
    const baleList = [
      ...new Set(
        matchedSlips
          .map((s) => parseBaleDescription(s.description).baleNo || s.serialNo)
          .filter(Boolean),
      ),
    ];
    const baleNo = snap?.baleNo || baleList.join(', ') || null;
    const orderOffers = Array.isArray(row.order.appliedOffers) ? row.order.appliedOffers : [];
    const computed = {
      goods: fig.goods,
      discountPct: fig.discountPct,
      discount: fig.discount,
      proformaPct: fig.proformaPct,
      proformaDiscount: fig.proformaDiscount,
      taxable: fig.taxable,
      cgst: fig.cgst,
      sgst: fig.sgst,
      igst: fig.igst ?? 0,
      total: fig.total,
      ...(orderOffers.length ? { offers: orderOffers } : {}),
    };
    // Tally's invoice (or one typed in from its PDF) carries its own figures; only office copies are priced from the slip.
    let figures: InvoiceDetail['figures'];
    if (i.source !== 'app') {
      const invPct = i.discount > 0 || orderOffers.some((o) => o.type !== 'proforma') ? i.discountPct : 0;
      figures = {
        ...computed,
        goods: i.subtotal,
        discountPct: invPct,
        discount: i.discount,
        proformaPct: i.proformaPct,
        proformaDiscount: i.proformaDiscount,
        taxable: i.taxable,
        cgst: i.cgst,
        sgst: i.sgst,
        igst: i.igst,
        ...(snap?.roundOff !== undefined ? { roundOff: snap.roundOff } : {}),
        total: i.total,
        ...(snap?.ledgerRows?.length ? { ledgerRows: snap.ledgerRows } : {}),
      };
    } else if (i.editedAt) {
      figures = { ...computed, cgst: i.cgst, sgst: i.sgst, igst: i.igst, total: i.total };
    } else {
      figures = { ...computed, igst: fig.igst ?? i.igst };
    }
    const orderRefStr = orderLabel(row.order, row.order.orderedAt ?? row.order.placedAt);
    const lines =
      snapshotToInvoiceLines(snap, orderRefStr) ??
      fig.rows.map((r) => ({
        lNo: r.lNo,
        orderNo: r.orderNo,
        desc: r.desc,
        bale: r.bale,
        pieces: String(r.pieces),
        metres: r.metres,
        rate: r.rate,
        amount: r.amount,
        gstRate: r.gstRate,
        parts: (r.parts ?? []).map((p) => ({ lNo: p.lNo, pieces: String(p.pieces), metres: p.metres })),
      }));
    return {
      id: i.id,
      source: i.source,
      ref: invoiceRef(i),
      number: i.number,
      date: i.date.toISOString(),
      version: i.version,
      payStatus: i.payStatus,
      payMode: i.payMode,
      order: {
        id: i.orderId,
        ref: orderRefStr,
        date: toIsoDateTime(snap?.orderDate) ?? (row.order.orderedAt ?? row.order.placedAt).toISOString(),
        deliveryNote,
        deliveryNoteDate,
        baleNo,
      },
      slipRef: row.slipNumber ? slipRef(row.slipNumber) : null,
      ...(snap?.irn ? { irn: snap.irn } : {}),
      ...(snap?.ackNo ? { ackNo: snap.ackNo } : {}),
      ...(snap?.ackDate ? { ackDate: snap.ackDate } : {}),
      ...(snap?.qrCode ? { qrCode: snap.qrCode } : {}),
      ...(snap?.eWayBillNo ? { eWayBillNo: snap.eWayBillNo } : {}),
      ...(snap?.dispatchDocNo && snap.dispatchDocNo !== i.lr ? { dispatchDocNo: snap.dispatchDocNo } : {}),
      ...(snap?.paymentTerms ? { paymentTerms: snap.paymentTerms } : {}),
      customer: {
        id: i.customerId,
        business: snap?.buyerName || row.business,
        address: snap?.buyerAddress || row.address,
        gstNo: snap?.gstin || row.gstNo,
        city: snap?.buyerState || row.city,
        agentName: snap?.agentName || row.agentName,
      },
      fromPacking: fig.fromPacking,
      seller,
      lines,
      figures,
      asOrdered: i.subtotal,
      paid: i.paid,
      head: { transport: i.transport, bookedTo: i.bookedTo, lr: i.lr },
      // The order's fulfilment details, then the discounts this invoice shows.
      narration:
        snap?.narration ||
        narrate(row.order, {
          ...figures,
          discountLabel: row.order.discountLabel,
          discountOfferId: row.order.discountOfferId,
          proformaLabel: row.order.proformaLabel,
          proformaOfferId: row.order.proformaOfferId,
          appliedOffers: row.order.appliedOffers,
        }),
      edited: i.editedAt ? { at: i.editedAt.toISOString(), by: row.editorName, note: i.note } : null,
      needsReview: i.needsReview,
      restated: i.needsReview ? computed : null,
      payments: paymentRows.map((p) => ({ id: p.id, method: p.method, ref: p.ref, amount: p.amount, receivedAt: p.receivedAt.toISOString(), notes: p.notes })),
      reminder: reminders.remindersOn ? reminderOf(i, reminders.reminderDays) : null,
      hasProforma: completedSlips.length > 0 || linkedProformas.length > 0,
      defaultSlipId: i.slipId ?? row.order.proformaSlipId ?? completedSlips[0]?.id ?? null,
    };
  }

  // Transport, booking and LR are typed on the pad and saved as they are, so the printout carries them.
  setHead(actor: AuthUser, id: string, input: InvoiceHeadInput): Promise<InvoiceDetail> {
    return this.db.transaction(async (tx) => {
      const inv = await this.lock(tx, id, companyOf(actor));
      await tx.update(invoices).set(input).where(eq(invoices.id, id));
      await this.audit.record(tx, actor, changed(MODULE, invoiceRef(inv), { transport: inv.transport, bookedTo: inv.bookedTo, lr: inv.lr }, input, 'Edit invoice'));
      return this.detail(tx, id, companyOf(actor));
    });
  }

  // A manual correction stays until the office edits it again, even when the packing slip later changes.
  edit(actor: AuthUser, id: string, input: InvoiceEditInput): Promise<InvoiceDetail> {
    return this.db.transaction(async (tx) => {
      const inv = await this.lock(tx, id, companyOf(actor), input.version);
      const settled = inv.payStatus === 'Verified' || inv.payStatus === 'Closed';
      if (settled) throw new AppError('conflict', 409, `${invoiceRef(inv)} is ${inv.payStatus.toLowerCase()}, so it can't be edited now.`);
      await tx
        .update(invoices)
        .set({
          cgst: input.cgst,
          sgst: input.sgst,
          total: input.total,
          note: input.note,
          payStatus: payStatusFor(inv.paid, input.total),
          editedAt: new Date(),
          editedById: actor.id,
          needsReview: false,
          version: inv.version + 1,
        })
        .where(eq(invoices.id, id));
      const before = { cgst: inv.cgst, sgst: inv.sgst, total: inv.total, note: inv.note };
      await this.audit.record(tx, actor, changed(MODULE, invoiceRef(inv), before, { cgst: input.cgst, sgst: input.sgst, total: input.total, note: input.note }, 'Edit invoice'));
      return this.detail(tx, id, companyOf(actor));
    });
  }

  // Parties pay outside the platform; the office records each receipt against its invoice.
  recordPayment(actor: AuthUser, id: string, input: PaymentInput): Promise<InvoiceDetail> {
    return this.db.transaction(async (tx) => {
      const inv = await this.lock(tx, id, companyOf(actor), input.version);
      if (inv.source === 'app') throw new AppError('conflict', 409, 'Office copies are not receivables; record payments against the Tally invoice.');
      if (inv.payStatus !== 'Pending Payment' && inv.payStatus !== 'Partially Paid')
        throw new AppError('conflict', 409, `${invoiceRef(inv)} is ${inv.payStatus.toLowerCase()}, so no more payments can be recorded.`);
      const balance = Math.round((inv.total - inv.paid) * 100) / 100;
      if (input.amount > balance) throw new AppError('validation_failed', 400, `Amount exceeds balance of ${INR(balance)}.`, [{ path: 'amount', message: `Amount exceeds balance of ${INR(balance)}` }]);
      const [payment] = await tx.insert(payments).values({ invoiceId: id, method: input.method, ref: input.ref, amount: input.amount, notes: input.notes, recordedById: actor.id }).returning({ id: payments.id });
      // Payments travel both ways: the receipt is written to Tally by the connector.
      await enqueue(tx, inv.companyId, 'receipt', payment!.id);
      const paid = Math.round((inv.paid + input.amount) * 100) / 100;
      const payStatus = paid >= inv.total ? 'Fully Paid' : 'Partially Paid';
      await tx.update(invoices).set({ paid, payStatus, version: inv.version + 1 }).where(eq(invoices.id, id));
      await this.audit.record(tx, actor, changed(MODULE, invoiceRef(inv), { paid: inv.paid, payStatus: inv.payStatus }, { paid, payStatus }, 'Record payment'));
      return this.detail(tx, id, companyOf(actor));
    });
  }

  verify(actor: AuthUser, id: string, version: number): Promise<InvoiceDetail> {
    return this.db.transaction(async (tx) => {
      const inv = await this.lock(tx, id, companyOf(actor), version);
      if (inv.payStatus !== 'Fully Paid') throw new AppError('conflict', 409, `${invoiceRef(inv)} is ${inv.payStatus.toLowerCase()}; only a fully paid invoice can be verified.`);
      await tx.update(invoices).set({ payStatus: 'Verified', verifiedAt: new Date(), version: inv.version + 1 }).where(eq(invoices.id, id));
      await this.audit.record(tx, actor, changed(MODULE, invoiceRef(inv), { payStatus: inv.payStatus }, { payStatus: 'Verified' }, 'Payment status'));
      return this.detail(tx, id, companyOf(actor));
    });
  }

  // Closing a verified invoice settles its order too, whether it was invoiced or already dispatched.
  close(actor: AuthUser, id: string, version: number): Promise<InvoiceDetail> {
    return this.db.transaction(async (tx) => {
      const inv = await this.lock(tx, id, companyOf(actor), version);
      if (inv.payStatus !== 'Verified') throw new AppError('conflict', 409, `${invoiceRef(inv)} is ${inv.payStatus.toLowerCase()}; verify the payment before closing.`);
      await tx.update(invoices).set({ payStatus: 'Closed', version: inv.version + 1 }).where(eq(invoices.id, id));
      const [order] = await tx.select().from(orders).where(eq(orders.id, inv.orderId)).for('update');
      if (order && (order.status === 'Invoice Generated' || order.status === 'Dispatched')) {
        await tx.update(orders).set({ status: 'Closed', version: order.version + 1 }).where(eq(orders.id, order.id));
        await tx.insert(orderEvents).values({ orderId: order.id, state: 'Closed', note: 'Payment settled & verified', actorId: actor.id });
      }
      await this.audit.record(tx, actor, changed(MODULE, invoiceRef(inv), { payStatus: inv.payStatus }, { payStatus: 'Closed' }, 'Payment status'));
      return this.detail(tx, id, companyOf(actor));
    });
  }

  async overview(query: PaymentsQuery, viewer: AuthUser, now = Date.now()): Promise<PaymentsOverview> {
    const companyId = companyOf(viewer);
    const where = [...invoiceFilters(query, companyId), notInArray(orders.status, ['Cancelled', 'Rejected'])];
    if (query.invoiceId) where.push(eq(invoices.id, query.invoiceId));
    const filter = and(...where);
    const quarter = fyQuarterStart(now);
    const matchingIds = this.db
      .select({ id: invoices.id })
      .from(invoices)
      .innerJoin(customers, eq(customers.id, invoices.customerId))
      .innerJoin(orders, eq(orders.id, invoices.orderId))
      .leftJoin(customerCompanies, agentOfInvoice)
      .where(filter);
    // Every read is independent: receipts are found on the same filter as the invoices rather than by listing their ids.
    const [reminders, rows, records, [owed], [settledThisQuarter], options] = await Promise.all([
      this.settings.reminders(companyId),
      this.db
        .select({ invoice: invoices, business: customers.business, agentName: agents.name })
        .from(invoices)
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .leftJoin(customerCompanies, agentOfInvoice)
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(filter)
        .orderBy(desc(invoices.date)),
      this.db
        .select()
        .from(payments)
        .where(inArray(payments.invoiceId, matchingIds))
        .orderBy(desc(payments.receivedAt)),
      this.db
        .select({ amount: sql<number>`coalesce(sum(greatest(${invoices.total} - ${invoices.paid}, 0)), 0)`.mapWith(Number) })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .where(and(receivable, eq(invoices.companyId, companyId), ne(invoices.payStatus, 'Closed'), notInArray(orders.status, ['Cancelled', 'Rejected', 'Closed']))),
      this.db
        .select({ n: count() })
        .from(invoices)
        .where(and(receivable, eq(invoices.companyId, companyId), inArray(invoices.payStatus, ['Verified', 'Closed']), gte(sql`(${invoices.verifiedAt} at time zone 'Asia/Kolkata')::date`, quarter))),
      this.db
        .select({ id: invoices.id, number: invoices.number, business: customers.business })
        .from(invoices)
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .where(and(receivable, eq(invoices.companyId, companyId), notInArray(orders.status, ['Cancelled', 'Rejected'])))
        .orderBy(desc(invoices.date)),
    ]);
    const row = (r: (typeof rows)[number]) => ({
      id: r.invoice.id,
      number: invoiceRef(r.invoice),
      business: r.business,
      payMode: r.invoice.payMode,
      total: r.invoice.total,
      paid: r.invoice.paid,
      payStatus: r.invoice.payStatus,
      version: r.invoice.version,
      reminder: reminders.remindersOn ? reminderOf(r.invoice, reminders.reminderDays, now) : null,
    });
    const settled = (r: (typeof rows)[number]) => r.invoice.payStatus === 'Verified' || r.invoice.payStatus === 'Closed';
    const byId = new Map(rows.map((r) => [r.invoice.id, r]));
    return {
      outstanding: owed?.amount ?? 0,
      settledThisQuarter: settledThisQuarter?.n ?? 0,
      queue: rows.filter((r) => !settled(r)).map(row),
      settled: rows.filter(settled).map(row),
      records: records.map((p) => {
        const r = byId.get(p.invoiceId);
        return r && {
          id: p.id,
          invoiceId: p.invoiceId,
          invoiceNumber: invoiceRef(r.invoice),
          business: r.business,
          agentName: r.agentName,
          method: p.method,
          ref: p.ref,
          amount: p.amount,
          receivedAt: p.receivedAt.toISOString(),
          notes: p.notes,
          fromTally: Boolean(p.tallyVoucherGuid),
          payStatus: r.invoice.payStatus,
        };
      }).filter((record) => record !== undefined),
      invoices: options.map((o) => ({ id: o.id, number: o.number!, business: o.business })),
    };
  }

  async proformaPage(query: ProformaQuery, viewer: AuthUser): Promise<ProformaPage> {
    const companyId = companyOf(viewer);
    return this.proformaPageScoped(query, {
      tpScope: [eq(tallyProformas.companyId, companyId)],
      slipScope: [eq(orders.companyId, companyId)],
    });
  }

  async proformaPageScoped(
    query: ProformaQuery,
    scope: { tpScope: SQL[]; slipScope: SQL[] },
  ): Promise<ProformaPage> {
    const slipWhere: SQL[] = [
      ...scope.slipScope,
      eq(packingSlips.status, 'Completed'),
      notInArray(orders.status, ['Pending Approval', 'Cancelled', 'Rejected']),
    ];
    const tpWhere: SQL[] = [...scope.tpScope, eq(tallyProformas.cancelled, false)];
    if (query.q) {
      const like = `%${query.q}%`;
      const slash = query.q.indexOf('/');
      const prefixDigits = slash > 0 ? query.q.slice(0, slash).trim() : '';
      slipWhere.push(
        or(
          ilike(customers.business, like),
          ilike(orders.tallySoNumber, like),
          ilike(sql`'PS-' || ${packingSlips.number}`, like),
          ilike(sql`'ORD-' || coalesce(${orders.orderNumber}, ${orders.number})`, like),
          ...(prefixDigits ? [eq(sql`cast(coalesce(${orders.orderNumber}, ${orders.number}) as text)`, prefixDigits)] : []),
        )!,
      );
      tpWhere.push(
        or(
          ilike(tallyProformas.number, like),
          ilike(tallyProformas.party, like),
          ilike(tallyProformas.orderRef, like),
          ilike(customers.business, like),
          ilike(orders.tallySoNumber, like),
          ...(prefixDigits ? [eq(sql`cast(coalesce(${orders.orderNumber}, ${orders.number}) as text)`, prefixDigits)] : []),
        )!,
      );
    }
    if (query.customerId) {
      slipWhere.push(eq(orders.customerId, query.customerId));
      tpWhere.push(eq(tallyProformas.customerId, query.customerId));
    }
    if (query.agentIds) {
      const agentsList = query.agentIds.split(',');
      slipWhere.push(inArray(orders.agentId, agentsList));
      tpWhere.push(inArray(orders.agentId, agentsList));
    }
    if (query.payMode) {
      slipWhere.push(eq(orders.payMode, query.payMode));
      tpWhere.push(
        query.payMode === 'Proforma' ? or(eq(orders.payMode, query.payMode), isNull(tallyProformas.orderId))! : eq(orders.payMode, query.payMode),
      );
    }
    if (query.from) {
      slipWhere.push(sql`${packingSlips.date} >= ${query.from}`);
      tpWhere.push(sql`(${tallyProformas.date} at time zone 'Asia/Kolkata')::date >= ${query.from}::date`);
    }
    if (query.to) {
      slipWhere.push(sql`${packingSlips.date} <= ${query.to}`);
      tpWhere.push(sql`(${tallyProformas.date} at time zone 'Asia/Kolkata')::date <= ${query.to}::date`);
    }

    const [tallyRows, slipRows] = await Promise.all([
      this.db
        .select({
          tp: tallyProformas,
          order: orders,
          business: customers.business,
        })
        .from(tallyProformas)
        .leftJoin(orders, eq(orders.id, tallyProformas.orderId))
        .leftJoin(customers, eq(customers.id, tallyProformas.customerId))
        .where(and(...tpWhere))
        .orderBy(desc(tallyProformas.date), desc(tallyProformas.createdAt))
        .limit(500),
      this.db
        .select({
          slip: packingSlips,
          order: orders,
          business: customers.business,
          custGstNo: customers.gstNo,
          custAddress: customers.address,
          custCity: customers.city,
        })
        .from(packingSlips)
        .innerJoin(orders, eq(orders.id, packingSlips.orderId))
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(and(...slipWhere))
        .orderBy(desc(packingSlips.completedAt), desc(packingSlips.createdAt))
        .limit(500),
    ]);

    if (!tallyRows.length && !slipRows.length) return { items: [], total: 0 };
    const sellerCompanyIds = [...new Set(slipRows.map((r) => r.order.companyId))];
    const sellersByCompany = new Map(
      await Promise.all(sellerCompanyIds.map(async (cid) => [cid, await letterheadFor(this.db, cid)] as const)),
    );
    const orderIds = [
      ...new Set([
        ...tallyRows.map((t) => t.tp.orderId).filter((x): x is string => Boolean(x)),
        ...slipRows.map((r) => r.order.id),
      ]),
    ];
    const [allOrderLines, tallyInvRows, defaultSlips] = orderIds.length
      ? await Promise.all([
          this.db
            .select({
              orderId: orderItems.orderId,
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
            })
            .from(orderItems)
            .innerJoin(products, eq(products.id, orderItems.productId))
            .where(inArray(orderItems.orderId, orderIds))
            .orderBy(asc(orderItems.position)),
          this.db
            .select({ id: invoices.id, orderId: invoices.orderId, number: invoices.number, paid: invoices.paid, payStatus: invoices.payStatus })
            .from(invoices)
            .where(and(inArray(invoices.orderId, orderIds), receivable))
            .orderBy(asc(invoices.createdAt)),
          this.db
            .select({ id: packingSlips.id, orderId: packingSlips.orderId, number: packingSlips.number })
            .from(packingSlips)
            .where(and(inArray(packingSlips.orderId, orderIds), eq(packingSlips.status, 'Completed')))
            .orderBy(asc(packingSlips.number)),
        ])
      : [[], [], []];

    const linesByOrder = new Map<string, (typeof allOrderLines)[number][]>();
    for (const l of allOrderLines) {
      const list = linesByOrder.get(l.orderId) ?? [];
      list.push(l);
      linesByOrder.set(l.orderId, list);
    }
    const invByOrder = new Map<string, (typeof tallyInvRows)[number][]>();
    for (const inv of tallyInvRows) {
      const list = invByOrder.get(inv.orderId) ?? [];
      list.push(inv);
      invByOrder.set(inv.orderId, list);
    }
    const firstSlipByOrder = new Map<string, { id: string; number: number }>();
    for (const s of defaultSlips) {
      if (!firstSlipByOrder.has(s.orderId)) firstSlipByOrder.set(s.orderId, s);
    }

    const tallyOrderIds = new Set(tallyRows.map((t) => t.tp.orderId).filter((x): x is string => Boolean(x)));

    const tallyMapped = tallyRows.map((t) => {
      const { tp, order } = t;
      const snapLines = tp.snapshot?.lines ?? [];
      const packedMetres = Math.round(snapLines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0) * 100) / 100;
      const orderLines = tp.orderId ? (linesByOrder.get(tp.orderId) ?? []) : [];
      const orderedMetres = orderLines.length
        ? Math.round(orderLines.filter((l) => l.lineStatus !== 'rejected').reduce((sum, l) => sum + l.qty, 0) * 100) / 100
        : packedMetres;
      const invs = tp.orderId ? (invByOrder.get(tp.orderId) ?? []) : [];
      const invPaid = invs.reduce((s, inv) => s + inv.paid, 0);
      const paidAmt = Math.round(Math.max(order?.advanceAmount ?? 0, invPaid) * 100) / 100;
      const allInvsClosed = invs.length > 0 && invs.every((inv) => inv.payStatus === 'Closed');
      const payStatus: PayStatus =
        order?.status === 'Closed' || allInvsClosed
          ? 'Closed'
          : paidAmt >= tp.total - 0.01 && tp.total > 0
            ? 'Fully Paid'
            : paidAmt > 0
              ? 'Partially Paid'
              : 'Pending Payment';
      const firstInv = invs[0];
      const matchedSlip = tp.orderId ? firstSlipByOrder.get(tp.orderId) : undefined;
      return {
        id: tp.id,
        source: 'tally' as const,
        tallyNumber: tp.number,
        orderId: tp.orderId,
        orderRef: order ? orderLabel(order, order.orderedAt ?? order.placedAt) : tp.orderRef || 'Tally direct',
        slipId: matchedSlip?.id ?? null,
        slipRef: tp.number,
        date: tp.date.toISOString(),
        customerId: tp.customerId,
        business: t.business || tp.party || '—',
        payMode: (order?.payMode ?? 'Proforma') as PayMode,
        orderStatus: order?.status ?? null,
        orderedMetres,
        packedMetres,
        total: tp.total,
        paid: paidAmt,
        payStatus,
        tallyInvoiceId: firstInv?.id ?? null,
        tallyInvoiceNumber: firstInv?.number ?? null,
      };
    });

    const slipMapped = slipRows
      .filter((r) => !tallyOrderIds.has(r.order.id))
      .map((r) => {
        const orderLines = linesByOrder.get(r.order.id) ?? [];
        const ctx = buildInvoiceContext(r.order, orderLines, [r.slip]);
        const seller = sellersByCompany.get(r.order.companyId)!;
        const buyerGst = r.order.bookedGstNo || r.custGstNo;
        const interState = isInterStateSupply(seller.gstin, buyerGst, `${r.custCity ?? ''} ${r.custAddress ?? ''}`, r.order.deliveryPlace);
        const priced = ctx.order && ctx.slips[0] ? proformaFor(ctx.order, ctx.products, ctx.slips[0], interState) : null;
        const orderedMetres = Math.round(orderLines.filter((l) => l.lineStatus !== 'rejected').reduce((sum, l) => sum + l.qty, 0) * 100) / 100;
        const packedMetres = slipTotals({
          qualities: r.slip.qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) })),
        }).metres;
        const totalAmt = priced ? priced.totals.total : r.order.total;
        const invs = invByOrder.get(r.order.id) ?? [];
        const invPaid = invs.reduce((s, inv) => s + inv.paid, 0);
        const paidAmt = Math.round(Math.max(r.order.advanceAmount ?? 0, invPaid) * 100) / 100;
        const allInvsClosed = invs.length > 0 && invs.every((inv) => inv.payStatus === 'Closed');
        const payStatus: PayStatus =
          r.order.status === 'Closed' || allInvsClosed
            ? 'Closed'
            : paidAmt >= totalAmt - 0.01 && totalAmt > 0
              ? 'Fully Paid'
              : paidAmt > 0
                ? 'Partially Paid'
                : 'Pending Payment';
        const firstInv = invs[0];
        return {
          id: r.slip.id,
          source: 'slip' as const,
          tallyNumber: null,
          orderId: r.order.id,
          orderRef: orderLabel(r.order, r.order.orderedAt ?? r.order.placedAt),
          slipId: r.slip.id,
          slipRef: slipRef(r.slip.number),
          date: (r.slip.completedAt ?? r.slip.createdAt).toISOString(),
          customerId: r.order.customerId,
          business: r.business,
          payMode: r.order.payMode,
          orderStatus: r.order.status,
          orderedMetres,
          packedMetres,
          total: totalAmt,
          paid: paidAmt,
          payStatus,
          tallyInvoiceId: firstInv?.id ?? null,
          tallyInvoiceNumber: firstInv?.number ?? null,
        };
      });

    const mapped = [...tallyMapped, ...slipMapped]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((item) => !query.payStatus || item.payStatus === query.payStatus);

    return {
      items: mapped.slice(query.offset, query.offset + query.limit),
      total: mapped.length,
    };
  }

  proformaDetail(
    id: string,
    opts: string | { slipId?: string; proformaId?: string } | undefined,
    viewer: AuthUser,
  ): Promise<ProformaDetail> {
    const companyId = companyOf(viewer);
    return this.proformaDetailScoped(id, opts, {
      tpScope: [eq(tallyProformas.companyId, companyId)],
      slipScope: [eq(orders.companyId, companyId)],
    });
  }

  async proformaDetailScoped(
    id: string,
    opts: string | { slipId?: string; proformaId?: string } | undefined,
    scope: { tpScope: SQL[]; slipScope: SQL[] },
  ): Promise<ProformaDetail> {
    const { slipId, proformaId } = typeof opts === 'string' ? { slipId: opts, proformaId: undefined } : (opts ?? {});
    const tpLookup = proformaId
      ? and(eq(tallyProformas.id, proformaId), ...scope.tpScope, eq(tallyProformas.cancelled, false))
      : and(
          or(eq(tallyProformas.id, id), eq(tallyProformas.orderId, id)),
          ...scope.tpScope,
          eq(tallyProformas.cancelled, false),
        );
    const [tp] = await this.db
      .select()
      .from(tallyProformas)
      .where(tpLookup)
      .orderBy(desc(tallyProformas.date), desc(tallyProformas.createdAt))
      .limit(1);

    if (tp) {
      const targetOrderId = tp.orderId;
      const [seller, [row], [custRow], completedSlips, invRows, orderLineRows] = await Promise.all([
        letterheadFor(this.db, tp.companyId),
        targetOrderId
          ? this.db
              .select({
                order: orders,
                business: customers.business,
                address: customers.address,
                gstNo: customers.gstNo,
                city: customers.city,
                agentName: agents.name,
              })
              .from(orders)
              .innerJoin(customers, eq(customers.id, orders.customerId))
              .leftJoin(agents, eq(agents.id, orders.agentId))
              .where(and(eq(orders.id, targetOrderId), eq(orders.companyId, tp.companyId)))
          : Promise.resolve([]),
        !targetOrderId && tp.customerId
          ? this.db
              .select({
                id: customers.id,
                business: customers.business,
                address: customers.address,
                gstNo: customers.gstNo,
                city: customers.city,
                agentName: agents.name,
              })
              .from(customers)
              .leftJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, tp.companyId)))
              .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
              .where(eq(customers.id, tp.customerId))
              .limit(1)
          : Promise.resolve([]),
        targetOrderId
          ? this.db
              .select()
              .from(packingSlips)
              .where(and(eq(packingSlips.orderId, targetOrderId), eq(packingSlips.status, 'Completed')))
              .orderBy(asc(packingSlips.number))
          : Promise.resolve([]),
        targetOrderId
          ? this.db.select().from(invoices).where(and(eq(invoices.orderId, targetOrderId), receivable)).orderBy(asc(invoices.createdAt))
          : Promise.resolve([]),
        targetOrderId
          ? this.db
              .select({ qty: orderItems.qty, lineStatus: orderItems.lineStatus })
              .from(orderItems)
              .where(eq(orderItems.orderId, targetOrderId))
          : Promise.resolve([]),
      ]);
      const paymentRows = invRows.length
        ? await this.db
            .select()
            .from(payments)
            .where(inArray(payments.invoiceId, invRows.map((i) => i.id)))
            .orderBy(asc(payments.receivedAt))
        : [];
      const o = row?.order;
      const snap = tp.snapshot ?? {};
      const orderRefStr = o ? orderLabel(o, o.orderedAt ?? o.placedAt) : tp.orderRef || 'Tally direct';
      const targetSlip =
        (slipId ? completedSlips.find((s) => s.id === slipId) : undefined) ??
        (o?.proformaSlipId ? completedSlips.find((s) => s.id === o.proformaSlipId) : undefined) ??
        completedSlips[0];
      const lines =
        snapshotToInvoiceLines(snap, orderRefStr) ??
        [];
      const packedMetres = Math.round(lines.reduce((sum, l) => sum + (Number(l.metres) || 0), 0) * 100) / 100;
      const orderedMetres = orderLineRows.length
        ? Math.round(orderLineRows.filter((l) => l.lineStatus !== 'rejected').reduce((sum, l) => sum + (Number(l.qty) || 0), 0) * 100) / 100
        : packedMetres;
      const invPaid = invRows.reduce((s, inv) => s + inv.paid, 0);
      const paid = Math.round(Math.max(o?.advanceAmount ?? 0, invPaid) * 100) / 100;
      const balanceDue = Math.max(0, Math.round((tp.total - paid) * 100) / 100);
      const allInvsClosed = invRows.length > 0 && invRows.every((inv) => inv.payStatus === 'Closed');
      const payStatus: PayStatus =
        o?.status === 'Closed' || allInvsClosed
          ? 'Closed'
          : paid >= tp.total - 0.01 && tp.total > 0
            ? 'Fully Paid'
            : paid > 0
              ? 'Partially Paid'
              : 'Pending Payment';
      const firstInv = invRows[0];
      const orderOffers = o && Array.isArray(o.appliedOffers) ? o.appliedOffers : [];
      const slipBale = targetSlip ? parseBaleDescription(targetSlip.description).baleNo || targetSlip.serialNo : null;
      return {
        id: tp.id,
        source: 'tally',
        tallyNumber: tp.number,
        orderId: o?.id ?? null,
        orderRef: orderRefStr,
        orderDate: toIsoDateTime(snap.orderDate) ?? (o ? (o.orderedAt ?? o.placedAt).toISOString() : tp.date.toISOString()),
        orderStatus: o?.status ?? null,
        slipId: targetSlip?.id ?? null,
        slipRef: targetSlip ? slipRef(targetSlip.number) : tp.number,
        date: tp.date.toISOString(),
        deliveryNote: snap.deliveryNote || (targetSlip ? targetSlip.tallyDnNumber || slipRef(targetSlip.number) : null),
        deliveryNoteDate: snap.deliveryNoteDate || targetSlip?.date || null,
        dispatchDocNo: snap.dispatchDocNo && snap.dispatchDocNo !== tp.lr ? snap.dispatchDocNo : null,
        baleNo: snap.baleNo || slipBale || null,
        eWayBillNo: snap.eWayBillNo ?? null,
        paymentTerms: snap.paymentTerms ?? null,
        payMode: o?.payMode ?? 'Proforma',
        payStatus,
        tallyInvoiceId: firstInv?.id ?? null,
        tallyInvoiceNumber: firstInv?.number ?? null,
        seller,
        customer: {
          id: o?.customerId ?? tp.customerId,
          business: snap.buyerName || row?.business || custRow?.business || tp.party || 'Walk-in / Tally Party',
          address: snap.buyerAddress || row?.address || custRow?.address || '',
          gstNo: (tp.gstin || snap.gstin || o?.bookedGstNo || row?.gstNo || custRow?.gstNo) || null,
          city: snap.buyerState || row?.city || custRow?.city || tp.bookedTo || '',
          agentName: snap.agentName || row?.agentName || custRow?.agentName || null,
        },
        head: {
          transport: tp.transport || o?.transport || '',
          bookedTo: tp.bookedTo || o?.deliveryPlace || '',
          lr: tp.lr || o?.lr || '',
        },
        lines,
        orderedMetres,
        packedMetres,
        figures: {
          goods: tp.subtotal,
          discountPct:
            o && o.discount > 0
              ? Number(o.discountPct)
              : tp.discount > 0 && tp.subtotal > 0
                ? Math.round((tp.discount / tp.subtotal) * 10000) / 100
                : 0,
          discount: tp.discount,
          proformaPct: o ? Number(o.proformaPct) : 0,
          proformaDiscount: o ? Number(o.proformaDiscount) : 0,
          taxable: tp.taxable,
          cgst: tp.cgst,
          sgst: tp.sgst,
          igst: tp.igst,
          ...(snap.roundOff !== undefined ? { roundOff: snap.roundOff } : {}),
          total: tp.total,
          ...(snap.ledgerRows?.length ? { ledgerRows: snap.ledgerRows } : {}),
          ...(orderOffers.length ? { offers: orderOffers } : {}),
        },
        advance:
          o && o.advanceMethod && o.advanceAmount !== null && o.advanceAt
            ? { method: o.advanceMethod, ref: o.advanceRef, amount: o.advanceAmount, at: o.advanceAt.toISOString(), notes: o.advanceNotes }
            : null,
        paid,
        balanceDue,
        payments: paymentRows.map((p) => ({ id: p.id, method: p.method, ref: p.ref, amount: p.amount, receivedAt: p.receivedAt.toISOString(), notes: p.notes })),
        narration:
          snap.narration ||
          (o
            ? narrate(o, {
                discountPct: Number(o.discountPct),
                discount: tp.discount,
                proformaPct: Number(o.proformaPct),
                proformaDiscount: Number(o.proformaDiscount),
                discountLabel: o.discountLabel,
                discountOfferId: o.discountOfferId,
                proformaLabel: o.proformaLabel,
                proformaOfferId: o.proformaOfferId,
                appliedOffers: o.appliedOffers,
              })
            : ''),
      };
    }

    const orderId = id;
    const [[row], completedSlips, invRows] = await reads(
      this.db,
      () =>
        this.db
          .select({
            order: orders,
            business: customers.business,
            address: customers.address,
            gstNo: customers.gstNo,
            city: customers.city,
            agentName: agents.name,
          })
          .from(orders)
          .innerJoin(customers, eq(customers.id, orders.customerId))
          .leftJoin(agents, eq(agents.id, orders.agentId))
          .where(and(eq(orders.id, orderId), ...scope.slipScope)),
      () =>
        this.db
          .select()
          .from(packingSlips)
          .where(and(eq(packingSlips.orderId, orderId), eq(packingSlips.status, 'Completed')))
          .orderBy(asc(packingSlips.number)),
      () =>
        this.db
          .select()
          .from(invoices)
          .where(and(eq(invoices.orderId, orderId), receivable))
          .orderBy(asc(invoices.createdAt)),
    );
    if (!row) throw notFound('Order');
    const o = row.order;
    const targetSlip =
      (slipId ? completedSlips.find((s) => s.id === slipId) : undefined) ??
      (o.proformaSlipId ? completedSlips.find((s) => s.id === o.proformaSlipId) : undefined) ??
      completedSlips[0];
    if (!targetSlip) throw notFound('Packing slip');

    const [ctx, paymentRows, seller, partyState] = await Promise.all([
      invoiceContextOf(this.db, o),
      invRows.length
        ? this.db
            .select()
            .from(payments)
            .where(inArray(payments.invoiceId, invRows.map((i) => i.id)))
            .orderBy(asc(payments.receivedAt))
        : [],
      letterheadFor(this.db, o.companyId),
      partyLedgerState(this.db, o.companyId, o.customerId),
    ]);
    const ctxSlip = ctx.slips.find((s) => s.id === targetSlip.id)!;
    const buyerGst = o.bookedGstNo || row.gstNo;
    const interState = isInterStateSupply(seller.gstin, buyerGst, `${row.city ?? ''} ${row.address ?? ''}`, o.deliveryPlace, partyState);
    const priced = proformaFor(ctx.order!, ctx.products, ctxSlip, interState);
    const orderedMetres = Math.round(
      ctx.order!.items.filter((it) => it.lineStatus !== 'rejected').reduce((sum, it) => sum + (Number(it.qty) || 0), 0) * 100,
    ) / 100;
    const packedMetres = Math.round(priced.lines.reduce((sum, l) => sum + (Number(l.metres) || 0), 0) * 100) / 100;
    const baleNo = parseBaleDescription(targetSlip.description).baleNo || targetSlip.serialNo;
    const orderOffers = Array.isArray(o.appliedOffers) ? o.appliedOffers : [];
    const invPaid = invRows.reduce((s, inv) => s + inv.paid, 0);
    const paid = Math.round(Math.max(o.advanceAmount ?? 0, invPaid) * 100) / 100;
    const balanceDue = Math.max(0, Math.round((priced.totals.total - paid) * 100) / 100);
    const allInvsClosed = invRows.length > 0 && invRows.every((inv) => inv.payStatus === 'Closed');
    const payStatus: PayStatus =
      o.status === 'Closed' || allInvsClosed
        ? 'Closed'
        : paid >= priced.totals.total - 0.01 && priced.totals.total > 0
          ? 'Fully Paid'
          : paid > 0
            ? 'Partially Paid'
            : 'Pending Payment';
    const orderRefStr = orderLabel(o, o.orderedAt ?? o.placedAt);
    const firstInv = invRows[0];

    return {
      source: 'slip',
      tallyNumber: null,
      orderId: o.id,
      orderRef: orderRefStr,
      orderDate: (o.orderedAt ?? o.placedAt).toISOString(),
      orderStatus: o.status,
      slipId: targetSlip.id,
      slipRef: slipRef(targetSlip.number),
      date: (targetSlip.completedAt ?? targetSlip.createdAt).toISOString(),
      deliveryNote: targetSlip.tallyDnNumber || slipRef(targetSlip.number),
      deliveryNoteDate: targetSlip.date,
      dispatchDocNo: null,
      baleNo,
      eWayBillNo: null,
      paymentTerms: null,
      payMode: o.payMode,
      payStatus,
      tallyInvoiceId: firstInv?.id ?? null,
      tallyInvoiceNumber: firstInv?.number ?? null,
      seller,
      customer: {
        id: o.customerId,
        business: row.business,
        address: row.address,
        gstNo: buyerGst,
        city: row.city,
        agentName: row.agentName,
      },
      head: { transport: o.transport, bookedTo: o.deliveryPlace, lr: o.lr },
      lines: priced.lines.map((l) => {
        const prod = ctx.products.find((p) => p.id === l.productId);
        return {
          lNo: l.lNo,
          orderNo: orderRefStr,
          desc: l.desc,
          bale: baleNo,
          pieces: String(l.pieces),
          metres: l.metres,
          rate: l.rate,
          amount: l.amount,
          gstRate: prod?.gstRate,
          parts: [],
        };
      }),
      orderedMetres,
      packedMetres,
      figures: {
        goods: priced.totals.subtotal,
        discountPct: priced.totals.discountPct,
        discount: priced.totals.discount,
        proformaPct: priced.totals.proformaPct,
        proformaDiscount: priced.totals.proformaDiscount,
        taxable: priced.totals.taxable,
        cgst: priced.totals.cgst,
        sgst: priced.totals.sgst,
        igst: priced.totals.igst ?? 0,
        total: priced.totals.total,
        ...(orderOffers.length ? { offers: orderOffers } : {}),
      },
      advance:
        o.advanceMethod && o.advanceAmount !== null && o.advanceAt
          ? { method: o.advanceMethod, ref: o.advanceRef, amount: o.advanceAmount, at: o.advanceAt.toISOString(), notes: o.advanceNotes }
          : null,
      paid,
      balanceDue,
      payments: paymentRows.map((p) => ({ id: p.id, method: p.method, ref: p.ref, amount: p.amount, receivedAt: p.receivedAt.toISOString(), notes: p.notes })),
      narration: narrate(o, {
        discountPct: priced.totals.discountPct,
        discount: priced.totals.discount,
        proformaPct: priced.totals.proformaPct,
        proformaDiscount: priced.totals.proformaDiscount,
        discountLabel: o.discountLabel,
        discountOfferId: o.discountOfferId,
        proformaLabel: o.proformaLabel,
        proformaOfferId: o.proformaOfferId,
        appliedOffers: o.appliedOffers,
      }),
    };
  }

  // An office command reaches only an invoice of the company it works in.
  private async lock(tx: Tx, id: string, companyId: string, version?: number) {
    const [inv] = await tx
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, id), eq(invoices.companyId, companyId)))
      .for('update');
    if (!inv) throw notFound('Invoice');
    if (version !== undefined && inv.version !== version) throw new AppError('version_conflict', 409, 'This invoice changed since you opened it. Reload to see the latest.');
    return inv;
  }
}

