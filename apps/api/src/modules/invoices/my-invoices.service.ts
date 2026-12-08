import type { AgentOutstanding, MyInvoiceDetail, MyInvoices, ProformaDetail, ProformaPage, ProformaQuery } from '@cz/contracts';
import { avgPaymentDays, isLatePayer, parseOrderNumber, round2 } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, type SQL, sql } from 'drizzle-orm';
import { type AuthUser, companiesOf, companyOf, partyOf, readScope } from '../../common/auth/tokens.service.js';
import { notFound } from '../../common/errors/app-error.js';
import { INVOICE_PDFS, StorageService } from '../../common/storage/storage.service.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { customerCompanies, customers, invoices, orders, payments, tallyProformas, users } from '../../database/schema/index.js';
import { orderLabel } from '../orders/order-ref.js';
import { letterheadFor } from '../companies/companies.service.js';
import { FiguresService } from '../figures/figures.service.js';
import { type Reminders, SettingsService } from '../settings/settings.service.js';
import { InvoicesService, invoiceRef, receivable, reminderOf, snapshotToInvoiceLines } from './invoices.service.js';

// The customers an agent is assigned now in the company they work in.
const agentParties = (db: Db, user: AuthUser) =>
  db
    .select({ id: customerCompanies.customerId })
    .from(customerCompanies)
    .where(
      and(
        eq(customerCompanies.companyId, companyOf(user)),
        eq(customerCompanies.agentId, partyOf(user)),
        isNull(customerCompanies.removedAt),
      ),
    );

// A customer's own numbered invoices in every assigned company; an agent's are those of their customers in the company they work in.
function scope(db: Db, user: AuthUser): SQL {
  return user.role === 'agent'
    ? and(eq(invoices.companyId, companyOf(user)), inArray(invoices.customerId, agentParties(db, user)))!
    : and(eq(invoices.customerId, partyOf(user)), readScope(user, invoices.companyId))!;
}

@Injectable()
export class MyInvoicesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: SettingsService,
    private readonly figures: FiguresService,
    private readonly storage: StorageService,
    private readonly invoicesService: InvoicesService,
  ) {}

  // Each invoice counts down against its own company's credit period.
  async list(user: AuthUser, now = Date.now()): Promise<MyInvoices> {
    const [rows, reminders] = await Promise.all([
      this.rows(and(receivable, scope(this.db, user))!),
      this.remindersOf(companiesOf(user)),
    ]);
    return {
      items: rows.map((r) => {
        const own = reminders.get(r.invoice.companyId);
        return { ...this.toRow(r), reminder: own?.remindersOn ? reminderOf(r.invoice, own.reminderDays, now) : null };
      }),
      remindersOn: [...reminders.values()].some((r) => r.remindersOn),
    };
  }

  // The company of one of the user's own numbered invoices; any other invoice is not found.
  async companyOfOwn(user: AuthUser, id: string): Promise<string> {
    const [row] = await this.db
      .select({ companyId: invoices.companyId })
      .from(invoices)
      .where(and(receivable, scope(this.db, user), eq(invoices.id, id)));
    if (!row) throw notFound('Invoice');
    return row.companyId;
  }

  async detail(user: AuthUser, id: string): Promise<MyInvoiceDetail> {
    const [row] = await this.rows(and(receivable, scope(this.db, user), eq(invoices.id, id))!);
    if (!row) throw notFound('Invoice');
    const i = row.invoice;
    const snap = i.source === 'tally' ? i.tallySnapshot : null;
    const baseRow = this.toRow(row);
    const snapLines = snapshotToInvoiceLines(snap, baseRow.orderRef) ?? undefined;
    const snapOrderDate = snap?.orderDate
      ? /^\d{4}-\d{2}-\d{2}$/.test(snap.orderDate)
        ? new Date(`${snap.orderDate}T00:00:00+05:30`).toISOString()
        : snap.orderDate
      : null;
    const [paymentRows, reminders, seller, pdfUrl] = await Promise.all([
      this.db.select().from(payments).where(eq(payments.invoiceId, i.id)).orderBy(asc(payments.receivedAt)),
      this.settings.reminders(i.companyId),
      letterheadFor(this.db, i.companyId),
      i.pdfPath ? this.storage.downloadUrl(INVOICE_PDFS, i.pdfPath) : null,
    ]);
    return {
      ...baseRow,
      seller,
      // The office's own PDF for a manually entered invoice, so the party downloads exactly what was filed.
      pdfUrl,
      reminder: reminders.remindersOn ? reminderOf(i, reminders.reminderDays) : null,
      remindersOn: reminders.remindersOn,
      gstNo: snap?.gstin || row.gstNo,
      totals: {
        subtotal: i.subtotal,
        discountPct: i.discountPct,
        discount: i.discount,
        proformaPct: i.proformaPct,
        proformaDiscount: i.proformaDiscount,
        taxable: i.taxable,
        cgst: i.cgst,
        sgst: i.sgst,
        igst: i.igst,
        ...(snap?.roundOff !== undefined ? { roundOff: snap.roundOff } : {}),
        total: i.total,
      },
      ...(snapLines ? { lines: snapLines } : {}),
      ...(snap?.ledgerRows?.length ? { ledgerRows: snap.ledgerRows } : {}),
      ...(snap?.irn ? { irn: snap.irn } : {}),
      ...(snap?.ackNo ? { ackNo: snap.ackNo } : {}),
      ...(snap?.ackDate ? { ackDate: snap.ackDate } : {}),
      ...(snap?.qrCode ? { qrCode: snap.qrCode } : {}),
      ...(snap?.eWayBillNo ? { eWayBillNo: snap.eWayBillNo } : {}),
      ...(snap?.dispatchDocNo && snap.dispatchDocNo !== i.lr ? { dispatchDocNo: snap.dispatchDocNo } : {}),
      ...(snap?.baleNo ? { baleNo: snap.baleNo } : {}),
      ...(snap?.deliveryNote ? { deliveryNote: snap.deliveryNote } : {}),
      ...(snap?.deliveryNoteDate ? { deliveryNoteDate: snap.deliveryNoteDate } : {}),
      orderDate: snapOrderDate ?? (row.orderedAt ?? row.placedAt).toISOString(),
      ...(snap?.agentName ? { agentName: snap.agentName } : {}),
      ...(snap?.paymentTerms ? { paymentTerms: snap.paymentTerms } : {}),
      payments: paymentRows.map((p) => ({
        id: p.id,
        method: p.method,
        ref: p.ref,
        amount: p.amount,
        receivedAt: p.receivedAt.toISOString(),
        notes: p.notes,
      })),
    };
  }

  private proformaScope(user: AuthUser) {
    if (user.role === 'agent') {
      const companyId = companyOf(user);
      return {
        tpScope: [eq(tallyProformas.companyId, companyId), inArray(tallyProformas.customerId, agentParties(this.db, user))],
        slipScope: [eq(orders.companyId, companyId), inArray(orders.customerId, agentParties(this.db, user)), isNull(orders.withdrawnAt)],
      };
    }
    return {
      tpScope: [eq(tallyProformas.customerId, partyOf(user)), readScope(user, tallyProformas.companyId)],
      slipScope: [eq(orders.customerId, partyOf(user)), readScope(user, orders.companyId), isNull(orders.withdrawnAt)],
    };
  }

  proformas(user: AuthUser, query: ProformaQuery): Promise<ProformaPage> {
    return this.invoicesService.proformaPageScoped(query, this.proformaScope(user));
  }

  proformaDetail(user: AuthUser, id: string, opts?: { slipId?: string; proformaId?: string }): Promise<ProformaDetail> {
    return this.invoicesService.proformaDetailScoped(id, opts, this.proformaScope(user));
  }

  // The agent's collection book, customer by customer, with the most urgent reminder of each.
  async agentOutstanding(user: AuthUser, now = Date.now()): Promise<AgentOutstanding> {
    const companyId = companyOf(user);
    const [parties, ledger, reminders] = await Promise.all([
      this.db
        .select({ id: customers.id, business: customers.business })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .where(inArray(customers.id, agentParties(this.db, user)))
        .orderBy(asc(sql`length(${users.loginId})`), asc(users.loginId)),
      this.figures.ledger(
        and(eq(invoices.companyId, companyId), inArray(invoices.customerId, agentParties(this.db, user))),
      ),
      this.settings.reminders(companyId),
    ]);
    const rows = parties.map((c) => {
      const own = ledger.filter((i) => i.customerId === c.id);
      const open = own.filter((i) => i.total > i.paid);
      const worst = open
        .map((i) => reminderOf({ ...i, date: new Date(i.date) }, reminders.reminderDays, now))
        .filter((r) => r !== null)
        .sort((a, b) => a.left - b.left)[0];
      return {
        id: c.id,
        business: c.business,
        amount: round2(own.reduce((sum, i) => sum + Math.max(0, i.total - i.paid), 0)),
        openInvoices: open.length,
        avgDays: avgPaymentDays(c.id, own),
        reminder: reminders.remindersOn ? (worst ?? null) : null,
        latePayer: isLatePayer(c.id, own, reminders.reminderDays, now),
      };
    });
    const spans = rows.map((r) => r.avgDays).filter((v) => v !== null);
    return {
      outstanding: round2(rows.reduce((sum, r) => sum + r.amount, 0)),
      receipts: round2(ledger.reduce((sum, i) => sum + Math.min(i.paid, i.total), 0)),
      avgDays: spans.length ? Math.round(spans.reduce((a, b) => a + b, 0) / spans.length) : null,
      latePayers: rows.filter((r) => r.latePayer).length,
      creditDays: reminders.reminderDays,
      remindersOn: reminders.remindersOn,
      customers: rows
        .filter((r) => r.amount > 0)
        .sort((a, b) => b.amount - a.amount)
        .map(({ latePayer: _, ...r }) => r),
    };
  }

  private async remindersOf(companyIds: readonly string[]) {
    return new Map<string, Reminders>(
      await Promise.all(companyIds.map(async (id) => [id, await this.settings.reminders(id)] as const)),
    );
  }

  private rows(where: SQL) {
    return this.db
      .select({
        invoice: invoices,
        business: customers.business,
        gstNo: customers.gstNo,
        requestNumber: orders.number,
        orderNumber: orders.orderNumber,
        tallySoNumber: orders.tallySoNumber,
        orderedAt: orders.orderedAt,
        placedAt: orders.placedAt,
      })
      .from(invoices)
      .innerJoin(customers, eq(customers.id, invoices.customerId))
      .innerJoin(orders, eq(orders.id, invoices.orderId))
      .where(where)
      .orderBy(desc(invoices.date));
  }

  private toRow(r: Awaited<ReturnType<MyInvoicesService['rows']>>[number]) {
    const i = r.invoice;
    const numbered = r.orderNumber != null || (r.tallySoNumber != null && parseOrderNumber(r.tallySoNumber) !== null);
    return {
      id: i.id,
      number: invoiceRef(i),
      date: i.date.toISOString(),
      orderRef: numbered ? orderLabel({ number: r.requestNumber, orderNumber: r.orderNumber, tallySoNumber: r.tallySoNumber }, r.orderedAt ?? r.placedAt) : 'Tally direct',
      customerId: i.customerId,
      business: r.business,
      total: i.total,
      paid: i.paid,
      payStatus: i.payStatus,
    };
  }
}
