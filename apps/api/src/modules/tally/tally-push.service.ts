import type { ConnectorBatch, ConnectorPick, TallyOutboxItem, TallyOutboxResult } from '@cz/contracts';
import { destinationState, isInterStateSupply, isPlaceholderVoucher, istDate, missingTaxLedgers, parseOrderNumber, realVoucherNo, stateNameFor, type Unit } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, ne, notInArray, sql } from 'drizzle-orm';
import { AuditService, changed } from '../../common/audit/audit.service.js';
import { AppError, isUniqueViolation, notFound } from '../../common/errors/app-error.js';
import type { Db, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agents,
  categories,
  companies,
  customerCompanies,
  customers,
  invoices,
  orderEvents,
  orderItems,
  orders,
  packingSlips,
  payments,
  products,
  settings,
  stockCategories,
  tallyErrors,
  tallyOutbox,
  tallyRuns,
} from '../../database/schema/index.js';
import { orderRef } from '../carts/carts.service.js';
import { partyLedgerState } from '../companies/companies.service.js';
import { orderLabel, orderNoOf } from '../orders/order-ref.js';
import { slipRef } from '../orders/orders.repository.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import { type SyncActor, TallyIngestService } from './tally-ingest.service.js';
import { salesOrderFields } from './sales-order-fields.js';
import { TallyMastersService } from './tally-masters.service.js';
import { categoryInstruction, gaveUpAfter, missingLedger, missingStockCategory, missingStockGroup, missingStockItem } from './tally-refusal.js';

type OutboxRow = typeof tallyOutbox.$inferSelect;
type OutboxBase = Omit<TallyOutboxItem, 'ref' | 'guid' | 'tallyName'>;
type OutboxItemOrReason = TallyOutboxItem | string;
type OutboxBuildResult = TallyOutboxItem | TallyPushBuildError | string;
type CompanyRow = typeof companies.$inferSelect;

// Groups and categories go before the items filed under them, and parties and items before the Sales Orders that name them.
const KIND_ORDER = sql`case ${tallyOutbox.kind} when 'stock_group' then 0 when 'stock_category' then 1 when 'ledger' then 2 when 'stock_item' then 3 else 4 end`;
const MAX_ATTEMPTS = 5;

// Tally's symbols for the platform's units; the connector adds them to Tally when missing.
export const TALLY_UNITS: Record<Unit, string> = {
  Meters: 'Mtr',
  Kgs: 'Kgs',
  Pieces: 'Pcs',
  Pairs: 'PAIR',
  Bundles: 'Bdl',
};

const lower = (value: string) => value.trim().toLowerCase();
const round2 = (value: number) => Math.round(value * 100) / 100;
// A stock item goes by the platform's name, unless Tally already names it by its short number.
const itemName = (p: { name: string; shortNo: string; tallyName: string | null }) => (p.tallyName && lower(p.tallyName) === lower(p.shortNo) ? p.tallyName : p.name);
// A party ledger keeps the name Tally holds it under; a new one takes the business name.
const ledgerName = (a: { tallyGuid: string | null; tallyLedgerName: string }, business: string) => (a.tallyGuid && a.tallyLedgerName ? a.tallyLedgerName : business);
// What the error log names a change by: the record as it was when last built.
const refOf = (row: OutboxRow) => (row.payload as Partial<TallyOutboxItem>).ref ?? row.refId;

// The queue's one-change-per-record key: a record may have only one change waiting, however many times it was refused.
const outboxKey = (row: { companyId: string; kind: string; refId: string }) => `${row.companyId}:${row.kind}:${row.refId}`;

// Platform changes on their way into Tally: the connector picks them per company, writes each one, and reports what Tally made of it.
function outboxDoneNote(outcome: string, kind: string, number?: string | null): string {
  if (outcome === 'linked') return 'Linked to what Tally already had';
  if (kind === 'sales_order' && number) return `Sales Order ${number}`;
  if (kind === 'receipt') return `Receipt ${number || 'posted'} in Tally`;
  return 'Written to Tally';
}

// Tally shows an item with no category as "Not Applicable", a built-in marker no import can name.
const notApplicable = (category: string | null | undefined) => (category ?? '').trim().toLowerCase() === 'not applicable';

export const TALLY_PUSH_ERR_UNAPPROVED_ORDER = 'ERR_UNAPPROVED_ORDER';

export type TallyPushBuildError = {
  code: typeof TALLY_PUSH_ERR_UNAPPROVED_ORDER;
  message: string;
};

export function isPushBuildError(item: unknown): item is TallyPushBuildError {
  return typeof item === 'object' && item !== null && (item as Record<string, unknown>).code === TALLY_PUSH_ERR_UNAPPROVED_ORDER;
}

@Injectable()
export class TallyPushService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly ingest: TallyIngestService,
    private readonly masters: TallyMastersService,
  ) {}

  // Enqueue any approved orders for this company that have no Tally sales order yet and are not currently waiting in the outbox.
  async enqueueMissingSalesOrders(companyId: string) {
    const missing = await this.db
      .select({ id: orders.id, customerId: orders.customerId })
      .from(orders)
      .where(
        and(
          eq(orders.companyId, companyId),
          inArray(orders.status, ['Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched']),
          isNull(orders.tallySoGuid),
          isNull(orders.withdrawnAt),
        ),
      );

    if (!missing.length) return;

    const existingOutbox = await this.db
      .select({ refId: tallyOutbox.refId })
      .from(tallyOutbox)
      .where(
        and(
          eq(tallyOutbox.companyId, companyId),
          eq(tallyOutbox.kind, 'sales_order'),
          inArray(tallyOutbox.status, ['pending', 'picked', 'syncing', 'needs_review', 'synced', 'failed']),
        ),
      );
    const existingRefIds = new Set(existingOutbox.map((r) => r.refId));

    const toEnqueue = missing.filter((order) => !existingRefIds.has(order.id));
    await Promise.all(
      toEnqueue.map(async (order) => {
        const [party] = await this.db
          .select({ guid: customerCompanies.tallyGuid })
          .from(customerCompanies)
          .where(and(eq(customerCompanies.customerId, order.customerId), eq(customerCompanies.companyId, companyId)));
        if (!party?.guid) {
          await enqueue(this.db, companyId, 'ledger', order.customerId);
        }
        const groups = await this.db
          .selectDistinct({ id: categories.id })
          .from(orderItems)
          .innerJoin(products, eq(products.id, orderItems.productId))
          .innerJoin(categories, eq(categories.id, products.categoryId))
          .where(and(eq(orderItems.orderId, order.id), eq(orderItems.lineStatus, 'approved'), isNull(categories.tallyGuid), isNull(categories.deletedAt)));
        await Promise.all(groups.map((group) => enqueue(this.db, companyId, 'stock_group', group.id)));
        const fabrics = await this.db
          .selectDistinct({ id: products.id })
          .from(orderItems)
          .innerJoin(products, eq(products.id, orderItems.productId))
          .where(and(eq(orderItems.orderId, order.id), eq(orderItems.lineStatus, 'approved'), isNull(products.tallyGuid)));
        await Promise.all(fabrics.map((fabric) => enqueue(this.db, companyId, 'stock_item', fabric.id)));
        await enqueue(this.db, companyId, 'sales_order', order.id, 'create');
      }),
    );
  }

  // Emergency hold: pause all App -> Tally pushes on Vercel until TALLY_PUSH_ENABLED=true is explicitly set.
  private tallyPushHeld() {
    return process.env.VERCEL === '1' && process.env.TALLY_PUSH_ENABLED !== 'true';
  }

  // Each change is built from the record as it stands now, so edits made while it waited are written together.
  async pick(runId: string, limit: number, expectedCompanyId?: string): Promise<ConnectorPick> {
    if (this.tallyPushHeld()) return { items: [] };
    const run = await this.pushRun(runId, expectedCompanyId);
    const [company] = await this.db.select().from(companies).where(eq(companies.id, run.companyId));
    if (!company?.offlineSyncV2) {
      await this.enqueueMissingSalesOrders(run.companyId);
    }

    // When offline_sync_v2 is enabled, sales_order rows are handled exclusively by claimOutbox (run-v2);
    // legacy pick() still handles receipts, ledgers, stock_groups, and stock_items.
    const kindFilter = company?.offlineSyncV2 ? sql`and kind <> 'sales_order'` : sql``;
    const { rows } = await this.db.execute<{ id: string }>(
      sql`update app.tally_outbox set status = 'picked', picked_at = now(), run_id = ${runId}, attempts = attempts + 1, updated_at = now()
          where id in (
            select id from app.tally_outbox
            where company_id = ${run.companyId} and status = 'pending' ${kindFilter}
            order by ${KIND_ORDER}, created_at limit ${limit} for update skip locked
          )
          returning id`,
    );

    if (!rows.length) return { items: [] };
    const picked = await this.db
      .select()
      .from(tallyOutbox)
      .where(
        inArray(
          tallyOutbox.id,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(KIND_ORDER, asc(tallyOutbox.createdAt));
    const built = await Promise.all(picked.map((row) => this.processPickedRow(row, company!, runId)));
    return { items: built.filter((item): item is TallyOutboxItem => item !== null) };
  }

  private async processPickedRow(row: OutboxRow, company: CompanyRow, runId: string): Promise<TallyOutboxItem | null> {
    const item = await this.build(row, company);
    if (isPushBuildError(item)) {
      await this.fail(row, runId, `${item.code}: ${item.message}`);
      return null;
    }
    if (typeof item === 'string') {
      await this.db.update(tallyOutbox).set({ status: 'done', doneAt: new Date(), result: item }).where(eq(tallyOutbox.id, row.id));
      return null;
    }
    await this.db.update(tallyOutbox).set({ payload: item }).where(eq(tallyOutbox.id, row.id));
    if (row.kind === 'sales_order' && row.action !== 'cancel' && item.salesOrder) {
      if (item.salesOrder.total <= 0) {
        await this.fail(row, runId, `Sales Order ${item.ref} is worth nothing; give its lines a price before it can go to Tally`);
        return null;
      }
      const unconfigured = missingTaxLedgers(item.salesOrder);
      if (unconfigured) {
        await this.fail(row, runId, `${item.ref}: ${unconfigured}`);
        return null;
      }
    }
    if (row.attempts > MAX_ATTEMPTS) {
      await this.fail({ ...row, payload: item }, runId, gaveUpAfter(MAX_ATTEMPTS, row.result));
      return null;
    }
    return item;
  }

  private async ackSingleResult(
    runId: string,
    companyId: string,
    actor: SyncActor,
    result: TallyOutboxResult,
  ): Promise<'accepted' | 'failed' | 'skip'> {
    const [row] = await this.db
      .select()
      .from(tallyOutbox)
      .where(and(eq(tallyOutbox.id, result.id), eq(tallyOutbox.companyId, companyId)));
    if (!row) return 'skip';
    if (row.status !== 'picked') return 'accepted';
    if (result.outcome === 'failed') {
      await this.fail(row, runId, result.message || 'Tally refused the change');
      return 'failed';
    }
    try {
      await this.db.transaction(async (tx) => {
        const note = outboxDoneNote(result.outcome, row.kind, result.number);
        await tx.update(tallyOutbox).set({ status: 'done', doneAt: new Date(), result: note }).where(eq(tallyOutbox.id, row.id));
        await this.store(tx, runId, row, result, actor);
        await tx
          .update(tallyErrors)
          .set({ resolvedAt: new Date(), resolution: 'Synced' })
          .where(and(eq(tallyErrors.companyId, row.companyId), eq(tallyErrors.direction, 'push'), eq(tallyErrors.kind, row.kind), eq(tallyErrors.ref, refOf(row)), isNull(tallyErrors.resolvedAt)));
      });
      return 'accepted';
    } catch (error_) {
      if (!isUniqueViolation(error_)) throw error_;
      await this.fail(row, runId, `Tally's ${result.name} is already linked to another record on the platform`);
      return 'failed';
    }
  }

  // A resent acknowledgement finds its change already settled and changes nothing.
  async ack(runId: string, results: readonly TallyOutboxResult[], expectedCompanyId?: string): Promise<ConnectorBatch> {
    const run = await this.pushRun(runId, expectedCompanyId);
    const actor = await this.ingest.actor(run.companyId);
    let accepted = 0;
    let failed = 0;
    await results.reduce<Promise<void>>(
      (chain, result) =>
        chain.then(async () => {
          const outcome = await this.ackSingleResult(runId, run.companyId, actor, result);
          if (outcome === 'accepted') accepted += 1;
          else if (outcome === 'failed') failed += 1;
        }),
      Promise.resolve(),
    );
    await this.ingest.count(runId, accepted, 0);
    return { accepted, failed };
  }

  // Changes picked by a run that is no longer running go back to the queue, unless a newer change replaced them.
  async release() {
    const orphaned = await this.db
      .select({ id: tallyOutbox.id, companyId: tallyOutbox.companyId, kind: tallyOutbox.kind, refId: tallyOutbox.refId })
      .from(tallyOutbox)
      .where(and(eq(tallyOutbox.status, 'picked'), sql`not exists (select 1 from app.tally_runs r where r.id = ${tallyOutbox.runId} and r.status = 'Running')`))
      .orderBy(asc(tallyOutbox.createdAt), asc(tallyOutbox.id));
    if (!orphaned.length) return;
    const waitingRows = await this.db
      .select({ companyId: tallyOutbox.companyId, kind: tallyOutbox.kind, refId: tallyOutbox.refId })
      .from(tallyOutbox)
      .where(eq(tallyOutbox.status, 'pending'));
    const waiting = new Set(waitingRows.map(outboxKey));
    // The queue holds one change per record, so the last orphan of a record goes back and every earlier one closes as replaced.
    const last = new Map<string, string>();
    for (const row of orphaned) last.set(outboxKey(row), row.id);
    const closes = orphaned.filter((row) => waiting.has(outboxKey(row)) || last.get(outboxKey(row)) !== row.id).map((row) => row.id);
    const queues = orphaned.filter((row) => !waiting.has(outboxKey(row)) && last.get(outboxKey(row)) === row.id).map((row) => row.id);
    if (closes.length) await this.db.update(tallyOutbox).set({ status: 'done', doneAt: new Date(), result: 'Replaced by a later change' }).where(inArray(tallyOutbox.id, closes));
    if (queues.length) await this.db.update(tallyOutbox).set({ status: 'pending', pickedAt: null, runId: null }).where(inArray(tallyOutbox.id, queues));
  }

  // Retry puts a refused change back in the queue as it stands now.
  async requeue(outboxId: string) {
    const [row] = await this.db.select().from(tallyOutbox).where(eq(tallyOutbox.id, outboxId));
    if (row?.status !== 'failed' && row?.status !== 'needs_review') return;
    const [newer] = await this.db
      .select({ id: tallyOutbox.id })
      .from(tallyOutbox)
      .where(and(eq(tallyOutbox.companyId, row.companyId), eq(tallyOutbox.kind, row.kind), eq(tallyOutbox.refId, row.refId), eq(tallyOutbox.status, 'pending')));
    if (newer) await this.db.update(tallyOutbox).set({ status: 'done', doneAt: new Date(), result: 'Replaced by a later change' }).where(eq(tallyOutbox.id, row.id));
    else {
      await this.db
        .update(tallyOutbox)
        .set({ status: 'pending', attempts: 0, retryCount: 0, nextRetryAt: new Date(), errorCode: null, errorMessage: null, pickedAt: null, runId: null, result: '' })
        .where(eq(tallyOutbox.id, row.id));
      if (row.orderId) {
        await this.db.update(orders).set({ syncStatus: 'pending' }).where(eq(orders.id, row.orderId));
      }
    }
  }

  // A newer connector may fix why changes were refused, so every refused change gets another go without the office retrying it.
  async requeueFailed() {
    const rows = await this.db
      .select({ id: tallyOutbox.id, companyId: tallyOutbox.companyId, kind: tallyOutbox.kind, refId: tallyOutbox.refId, createdAt: tallyOutbox.createdAt })
      .from(tallyOutbox)
      .where(eq(tallyOutbox.status, 'failed'));
    if (!rows.length) return;
    const pending = await this.db
      .select({ companyId: tallyOutbox.companyId, kind: tallyOutbox.kind, refId: tallyOutbox.refId })
      .from(tallyOutbox)
      .where(eq(tallyOutbox.status, 'pending'));
    const waiting = new Set(pending.map(outboxKey));
    // One record refusing twice leaves two rows, and a queue may hold only one: the newest goes back, the earlier ones close as replaced.
    const latest = new Map<string, string>();
    const replaced: string[] = [];
    for (const row of [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
      const key = outboxKey(row);
      if (waiting.has(key)) continue;
      const earlier = latest.get(key);
      if (earlier) replaced.push(earlier);
      latest.set(key, row.id);
    }
    if (replaced.length)
      await this.db
        .update(tallyOutbox)
        .set({ status: 'done', doneAt: new Date(), result: 'Replaced by a later change' })
        .where(inArray(tallyOutbox.id, replaced));
    const ids = [...latest.values()];
    if (ids.length)
      await this.db
        .update(tallyOutbox)
        .set({ status: 'pending', attempts: 0, retryCount: 0, nextRetryAt: new Date(), errorCode: null, errorMessage: null, pickedAt: null, runId: null, result: '' })
        .where(inArray(tallyOutbox.id, ids));
  }

  // A payment recorded in the app, written as a Receipt against the Tally invoice it settles: cash to the cash ledger, anything else to the bank.
  private async buildReceipt(row: OutboxRow, company: CompanyRow, base: Omit<TallyOutboxItem, 'ref' | 'guid' | 'tallyName' | 'receipt'> & { receipt: null }): Promise<TallyOutboxItem | string> {
    const [found] = await this.db
      .select({ payment: payments, invoice: invoices, business: customers.business, assignment: customerCompanies })
      .from(payments)
      .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
      .innerJoin(customers, eq(customers.id, invoices.customerId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, invoices.customerId), eq(customerCompanies.companyId, invoices.companyId)))
      .where(eq(payments.id, row.refId));
    if (!found) return 'No longer on the platform';
    const { payment, invoice } = found;
    // A receipt that came from Tally is already there.
    if (payment.tallyVoucherGuid) return 'Already in Tally';
    if (!invoice.number) return 'Its invoice is not a Tally invoice, so there is nothing to settle in Tally';
    const ledgers = company.tallyLedgers as unknown as Record<string, string | undefined>;
    return {
      ...base,
      ref: payment.ref,
      guid: null,
      tallyName: null,
      receipt: {
        ref: payment.ref,
        date: istDate(payment.receivedAt.getTime()),
        party: ledgerName(found.assignment, found.business),
        ledger: payment.method === 'Cash' ? (ledgers.cash ?? 'Cash') : (ledgers.bank ?? 'Bank'),
        amount: payment.amount,
        invoice: invoice.number,
        narration: [`${payment.method} ${payment.ref}`, 'recorded in the platform', payment.notes].filter(Boolean).join(' — '),
      },
    };
  }

  private async buildLedger(row: OutboxRow, company: CompanyRow, base: OutboxBase): Promise<OutboxItemOrReason> {
    const [party] = await this.db
      .select({ customer: customers, assignment: customerCompanies })
      .from(customerCompanies)
      .innerJoin(customers, eq(customers.id, customerCompanies.customerId))
      .where(and(eq(customerCompanies.customerId, row.refId), eq(customerCompanies.companyId, row.companyId)));
    if (!party || party.assignment.removedAt) return 'No longer assigned to this company';
    const { customer: c, assignment: a } = party;
    const [terms] = await this.db.select({ days: settings.reminderDays }).from(settings).where(eq(settings.companyId, row.companyId));
    return {
      ...base,
      ref: c.business,
      guid: a.tallyGuid,
      tallyName: a.tallyGuid ? a.tallyLedgerName : null,
      ledger: {
        name: ledgerName(a, c.business),
        // The group Tally files the party under, such as a branch under Sundry Debtors; a new party goes under Sundry Debtors.
        parent: a.tallyLedgerGroup || company.tallyLedgers.debtors,
        mailingName: c.business,
        address: c.address
          .split(',')
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 5),
        state: stateNameFor(c.gstNo ?? ''),
        pin: /(\d{6})\D*$/.exec(c.address)?.[1] ?? '',
        gstin: c.gstNo ?? '',
        registrationType: c.gstNo ? 'Regular' : 'Unregistered',
        contact: c.contact,
        mobile: c.mobile,
        email: c.email ?? '',
        // A new party starts on the company's credit period; one Tally already has keeps the period its accountant set.
        creditDays: a.tallyGuid ? 0 : (terms?.days ?? 30),
      },
    };
  }

  private async buildStockItem(row: OutboxRow, base: OutboxBase): Promise<OutboxItemOrReason> {
    const [item] = await this.db
      .select({ product: products, group: categories.name })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.id, row.refId));
    if (!item) return 'No longer on the platform';
    const p = item.product;
    if (row.action === 'delete' ? !p.tallyGuid : p.deletedAt) return 'Deleted before it reached Tally';
    return {
      ...base,
      ref: p.shortNo,
      guid: p.tallyGuid,
      tallyName: p.tallyName,
      stockItem: {
        name: itemName(p),
        alias: '',
        partNo: '',
        sortNo: p.sortNo,
        width: Number(p.wth) ? String(Number(p.wth)) : '',
        reorder: p.benchmark > 0 ? String(p.benchmark) : '',
        group: item.group ?? '',
        category: notApplicable(p.tallyCategory) ? '' : p.tallyCategory,
        unit: TALLY_UNITS[p.unit],
        gstRate: p.gstRate,
        hsn: '',
        rate: Number(p.price),
        priceLevel: p.tallyPriceLevel,
        batchEnabled: p.batchEnabled,
        description: p.description,
      },
    };
  }

  private async buildStockGroup(row: OutboxRow, base: OutboxBase): Promise<OutboxItemOrReason> {
    const [group] = await this.db.select().from(categories).where(eq(categories.id, row.refId));
    if (!group) return 'No longer on the platform';
    if (row.action === 'delete' ? !group.tallyGuid : group.deletedAt) return 'Deleted before it reached Tally';
    return { ...base, ref: group.name, guid: group.tallyGuid, tallyName: group.tallyName, stockGroup: { name: group.name, parent: '' } };
  }

  private async buildStockCategory(row: OutboxRow, base: OutboxBase): Promise<OutboxItemOrReason> {
    const [category] = await this.db.select().from(stockCategories).where(eq(stockCategories.id, row.refId));
    if (!category) return 'No longer on the platform';
    if (row.action === 'delete' ? !category.tallyGuid : category.deletedAt) return 'Deleted before it reached Tally';
    return { ...base, ref: category.name, guid: category.tallyGuid, tallyName: category.tallyName, stockCategory: { name: category.name } };
  }

  private async build(row: OutboxRow, company: CompanyRow): Promise<OutboxBuildResult> {
    const base = { id: row.id, kind: row.kind, action: row.action, ledger: null, stockGroup: null, stockCategory: null, stockItem: null, salesOrder: null, deliveryNote: null, receipt: null };
    if (row.kind === 'ledger') return this.buildLedger(row, company, base);
    if (row.kind === 'stock_group') return this.buildStockGroup(row, base);
    if (row.kind === 'stock_category') return this.buildStockCategory(row, base);
    if (row.kind === 'stock_item') return this.buildStockItem(row, base);
    if (row.kind === 'delivery_note') return this.buildDeliveryNote(row, company, base);
    if (row.kind === 'receipt') return this.buildReceipt(row, company, base);
    return this.buildSalesOrder(row, company, base);
  }

  private async buildDeliveryNote(row: OutboxRow, company: CompanyRow, base: OutboxBase): Promise<OutboxItemOrReason> {
    const [slipRow] = await this.db
      .select({ slip: packingSlips, order: orders, business: customers.business, address: customers.address, gstNo: customers.gstNo, assignment: customerCompanies })
      .from(packingSlips)
      .innerJoin(orders, eq(orders.id, packingSlips.orderId))
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, orders.companyId)))
      .where(eq(packingSlips.id, row.refId));
    if (!slipRow) return 'Packing slip no longer exists';
    const { slip, order: o, assignment, business, address, gstNo } = slipRow;
    if (slip.status !== 'Completed') return 'Packing slip is still a draft';
    const ordNo = orderNoOf(o);
    if (ordNo == null) return 'Order has no approved order number';
    const ref = orderRef(ordNo, o.placedAt);
    const orderLines = await this.db
      .select({ name: products.name, tallyName: products.tallyName, unit: products.unit, price: orderItems.price })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, o.id), eq(orderItems.lineStatus, 'approved')));
    const lineByName = new Map(orderLines.map((l) => [lower(l.name), l]));
    const ledgers = company.tallyLedgers as unknown as Record<string, string | undefined>;
    const partyState = await partyLedgerState(this.db, company.id, o.customerId);
    const sellerState = company.tallySnapshot?.state ?? '';
    const isInterstate = (o.igst ?? 0) > 0 || isInterStateSupply(company.gstin, gstNo, address, o.deliveryPlace, partyState, sellerState);
    const salesLedger = this.resolveSalesLedger(ledgers, isInterstate);
    const lines = slip.qualities.map((q) => {
      const matched = lineByName.get(lower(q.quality));
      const pieces = q.pieces
        .filter((p) => (p.metres ?? 0) > 0)
        .map((p, idx) => ({ slNo: idx + 1, metres: p.metres!, pcs: 1 }));
      const qty = round2(pieces.reduce((s, p) => s + p.metres, 0));
      const rate = q.rate ?? matched?.price ?? 0;
      return {
        item: matched?.tallyName || q.quality,
        qty,
        unit: TALLY_UNITS[matched?.unit ?? 'Meters'] ?? 'Mtr',
        rate,
        amount: round2(qty * rate),
        pcs: pieces.length,
        pieces,
      };
    });
    const dnRef = slip.tallyDnNumber || slip.serialNo || slipRef(slip.number);
    return {
      ...base,
      ref: dnRef,
      guid: slip.tallyDnGuid,
      tallyName: slip.tallyDnNumber,
      deliveryNote: {
        ref: dnRef,
        serialNo: slip.serialNo || slipRef(slip.number),
        date: slip.date,
        orderRef: o.tallySoRef || ref,
        dueDate: o.deliveryDate || slip.date,
        party: ledgerName(assignment, business),
        baleNo: slip.description,
        packingType: slip.packingType,
        nettWt: slip.nettWt,
        grossWt: slip.grossWt,
        narration: `Packing slip ${slipRef(slip.number)} for Order ${o.tallySoRef || ref}`,
        transporter: o.transport,
        deliveryPlace: o.deliveryPlace,
        salesLedger,
        lines,
        address: (address || '').split(',').map((l) => l.trim()).filter(Boolean).slice(0, 5),
        state: destinationState(gstNo, o.deliveryPlace, address, stateNameFor(company.gstin ?? '') || 'Tamil Nadu'),
        pin: /(\d{6})\D*$/.exec(address || '')?.[1] ?? '',
        gstin: gstNo ?? '',
      },
    };
  }

  private validateSalesOrderOutbox(
    row: OutboxRow,
    o: typeof orders.$inferSelect,
  ): { ref: string } | OutboxBuildResult {
    const ordNo = orderNoOf(o);
    if (ordNo == null) {
      return {
        code: TALLY_PUSH_ERR_UNAPPROVED_ORDER,
        message: 'Order has no approved order number — cannot raise in Tally without an order number',
      };
    }
    // Tally's Order No. is the order's own approved number, never the draft request number.
    const ref = orderRef(ordNo, o.placedAt);
    // A rejected order has no Sales Order in Tally: a queued create is dropped, and one already raised is cancelled there.
    if (row.action === 'cancel') {
      if (!o.tallySoGuid) return 'No Sales Order in Tally to cancel';
    } else if (o.status === 'Rejected' || o.status === 'Cancelled') {
      return 'Order rejected — no Sales Order is raised in Tally';
    }
    // An order already linked to a Tally Sales Order is altered, never raised again; a queued create only reports the link.
    if (o.tallySoGuid && row.action === 'create') return `Already in Tally as Sales Order ${o.tallySoNumber}`;
    return { ref };
  }

  private async buildSalesOrder(
    row: OutboxRow,
    company: CompanyRow,
    base: OutboxBase,
  ): Promise<OutboxBuildResult> {
    const [order] = await this.db
      .select({ order: orders, business: customers.business, address: customers.address, gstNo: customers.gstNo, agentName: agents.name, assignment: customerCompanies })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(agents, eq(agents.id, orders.agentId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, orders.customerId), eq(customerCompanies.companyId, orders.companyId)))
      .where(eq(orders.id, row.refId));
    if (!order) return 'No longer on the platform';
    const o = order.order;
    const validated = this.validateSalesOrderOutbox(row, o);
    if (typeof validated === 'string' || !('ref' in validated)) return validated;
    const { ref } = validated;
    const lines = await this.db
      .select({ name: products.name, shortNo: products.shortNo, tallyName: products.tallyName, unit: products.unit, qty: orderItems.qty, price: orderItems.price })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, o.id), eq(orderItems.lineStatus, 'approved')))
      .orderBy(asc(orderItems.position));
    const ledgers = company.tallyLedgers as unknown as Record<string, string | undefined>;
    // Dispatch Details and the narration come from the order's fulfilment details and discounts.
    const fields = salesOrderFields(o, order.address, order.agentName);
    // The accountant's own narration in Tally is kept; the platform's version is written only when the office types remarks.
    const narration = !o.remarks.trim() && o.tallySoNarration.trim() ? o.tallySoNarration.trim() : fields.narration;
    const partyState = await partyLedgerState(this.db, company.id, o.customerId);
    const sellerState = company.tallySnapshot?.state ?? '';
    const isInterstate =
      (o.igst ?? 0) > 0 ||
      isInterStateSupply(company.gstin, order.gstNo, order.address, fields.deliveryPlace, partyState, sellerState);
    const salesLedger = this.resolveSalesLedger(ledgers, isInterstate);
    const destination = destinationState(
      order.gstNo,
      fields.deliveryPlace,
      order.address,
      sellerState || stateNameFor(company.gstin ?? '') || 'Tamil Nadu',
      partyState,
    );

    return {
      ...base,
      ref,
      // A linked order is altered by Tally's own identity, so an edited order reference can't raise a second Sales Order.
      guid: o.tallySoGuid,
      tallyName: o.tallySoNumber,
      salesOrder: {
        ref,
        date: istDate((o.orderedAt ?? o.placedAt).getTime()),
        dueDate: o.deliveryDate ?? '',
        party: ledgerName(order.assignment, order.business),
        narration,
        transporter: fields.transporterName,
        deliveryPlace: fields.deliveryPlace,
        agent: fields.lineAgentName,
        lines: lines.map((l) => ({ item: itemName(l), qty: l.qty, unit: TALLY_UNITS[l.unit], rate: l.price, amount: round2(l.qty * l.price) })),
        // Intelligently select Intra-State or Interstate Sales ledger
        salesLedger,
        discountLedger: '',
        cgstLedger: ledgers.cgst ?? '',
        sgstLedger: ledgers.sgst ?? '',
        igstLedger: ledgers.igst ?? '',
        discount: 0,
        cgst: o.cgst,
        sgst: o.sgst,
        igst: o.igst ?? 0,
        total: round2(lines.reduce((sum, l) => sum + round2(l.qty * l.price), 0) + o.cgst + o.sgst + (o.igst ?? 0)),
        address: (order.address || '')
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 5),
        state: destination,
        pin: /(\d{6})\D*$/.exec(order.address || '')?.[1] ?? '',
        gstin: order.gstNo ?? '',
      },
    };
  }

  private async storeSalesOrderResult(tx: Tx, row: OutboxRow, result: TallyOutboxResult, actor: SyncActor) {
    const [order] = await tx.select().from(orders).where(eq(orders.id, row.refId)).for('update');
    if (!order) return;
    let newOrdNo = order.orderNumber;
    if (order.orderNumber == null) {
      const tallyNo = parseOrderNumber(result.number);
      if (tallyNo !== null) {
        const [taken] = await tx
          .select({ id: orders.id })
          .from(orders)
          .where(and(eq(orders.companyId, order.companyId), eq(orders.orderNumber, tallyNo), ne(orders.id, order.id)))
          .limit(1);
        if (!taken) newOrdNo = tallyNo;
      }
    }
    await tx
      .update(orders)
      .set({
        tallySoGuid: result.guid,
        tallySoNumber: result.number,
        tallySoMasterId: result.masterId,
        tallySoAlterId: result.alterId,
        tallySoSyncedAt: new Date(),
        ...(newOrdNo !== order.orderNumber ? { orderNumber: newOrdNo } : {}),
      })
      .where(eq(orders.id, order.id));
    await tx
      .insert(orderEvents)
      .values({ orderId: order.id, state: order.status, note: order.tallySoGuid ? `Sales Order ${result.number} updated in Tally` : `Sales Order ${result.number} raised in Tally`, actorId: null });
    await this.audit.recordAs(tx, actor, changed('Orders', orderLabel(order, order.placedAt), { salesOrder: '—' }, { salesOrder: result.number }, 'Tally sync — sales order'));
  }

  private async storeCancelResult(tx: Tx, row: OutboxRow, result: TallyOutboxResult, actor: SyncActor) {
    const [order] = await tx.select().from(orders).where(eq(orders.id, row.refId)).for('update');
    if (!order) return;
    await tx
      .update(orders)
      .set({ tallySoGuid: null, tallySoNumber: null, tallySoMasterId: null, tallySoAlterId: null, tallySoSyncedAt: null, version: order.version + 1 })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values({ orderId: order.id, state: order.status, note: `Sales Order ${result.number} cancelled in Tally`, actorId: null });
    await this.audit.recordAs(
      tx,
      actor,
      changed('Orders', orderLabel(order, order.placedAt), { salesOrder: result.number }, { salesOrder: '—' }, 'Tally sync — sales order cancelled'),
    );
  }

  private async storeMasterResult(tx: Tx, runId: string, row: OutboxRow, result: TallyOutboxResult, actor: SyncActor) {
    const linked = result.outcome === 'linked';
    const identity = { tallyMasterId: result.masterId, tallyAlterId: linked ? null : result.alterId, tallySyncedAt: new Date() };
    if (row.kind === 'ledger') {
      await tx
        .update(customerCompanies)
        .set({ ...identity, tallyGuid: result.guid, tallyLedgerName: result.name })
        .where(and(eq(customerCompanies.customerId, row.refId), eq(customerCompanies.companyId, row.companyId)));
      if (linked && result.ledger) await this.masters.adoptLedger(tx, runId, row.companyId, result.ledger, actor);
    } else if (row.kind === 'stock_group') {
      await tx
        .update(categories)
        .set({ ...identity, tallyGuid: result.guid, tallyName: result.name })
        .where(eq(categories.id, row.refId));
      if (linked && result.stockGroup) await this.masters.adoptStockGroup(tx, runId, row.companyId, result.stockGroup, actor);
    } else if (row.kind === 'stock_category') {
      await tx
        .update(stockCategories)
        .set({ ...identity, tallyGuid: result.guid, tallyName: result.name })
        .where(eq(stockCategories.id, row.refId));
    } else if (row.kind === 'stock_item') {
      await tx
        .update(products)
        .set({ ...identity, tallyGuid: result.guid, tallyName: result.name })
        .where(eq(products.id, row.refId));
      if (linked && result.stockItem) await this.masters.adoptStockItem(tx, runId, row.companyId, result.stockItem, actor);
    }
  }

  // Tally's identity is kept on the record; a master Tally already had is taken as Tally holds it.
  private async store(tx: Tx, runId: string, row: OutboxRow, result: TallyOutboxResult, actor: SyncActor) {
    if (row.kind === 'receipt') {
      // The receipt the connector reads back later carries this GUID, so it links to this payment instead of adding another.
      await tx.update(payments).set({ tallyVoucherGuid: result.guid }).where(eq(payments.id, row.refId));
    } else if (row.kind === 'delivery_note') {
      const [slip] = await tx.select().from(packingSlips).where(eq(packingSlips.id, row.refId)).for('update');
      if (slip) {
        await tx
          .update(packingSlips)
          .set({
            tallyDnGuid: result.guid,
            tallyDnNumber: result.number,
            tallyDnMasterId: result.masterId,
            tallyDnAlterId: result.alterId,
            tallyDnSyncedAt: new Date(),
          })
          .where(eq(packingSlips.id, slip.id));
        await tx.insert(orderEvents).values({
          orderId: slip.orderId,
          state: 'Packed',
          note: `Delivery Note ${result.number} (${slipRef(slip.number)}) synced to Tally`,
          actorId: null,
        });
      }
    } else if (row.kind === 'sales_order') {
      if (row.action === 'cancel') {
        await this.storeCancelResult(tx, row, result, actor);
      } else {
        await this.storeSalesOrderResult(tx, row, result, actor);
      }
    } else {
      await this.storeMasterResult(tx, runId, row, result, actor);
    }
  }

  // One open entry per record: a change refused again updates its entry rather than adding another.
  private async fail(row: OutboxRow, runId: string, message: string) {
    const shown = await this.explain(row, message);
    await this.db.update(tallyOutbox).set({ status: 'failed', result: shown }).where(eq(tallyOutbox.id, row.id));
    const ref = refOf(row);
    const [open] = await this.db
      .select({ id: tallyErrors.id })
      .from(tallyErrors)
      .where(and(eq(tallyErrors.companyId, row.companyId), eq(tallyErrors.direction, 'push'), eq(tallyErrors.kind, row.kind), eq(tallyErrors.ref, ref), isNull(tallyErrors.resolvedAt)));
    if (open) await this.db.update(tallyErrors).set({ at: new Date(), runId, message: shown, outboxId: row.id }).where(eq(tallyErrors.id, open.id));
    else await this.db.insert(tallyErrors).values({ companyId: row.companyId, runId, direction: 'push', outboxId: row.id, kind: row.kind, ref, message: shown });
    await this.healMissingMasters(row, message);
  }

  // Tally's refusal stands on its own when the platform can send the missing master itself. A stock category nobody has named
  // on the platform has no row to queue, so nothing can heal it: the message has to say what to add and where.
  private async explain(row: OutboxRow, message: string) {
    const missing = missingStockCategory(message);
    if (!missing) return message;
    const [known] = await this.knownCategory(row.companyId, missing);
    return known ? message : `${message} — ${categoryInstruction(missing)}`;
  }

  // The platform's Categories screen owns this master, so a Tally that hasn't got it is one this company can still be sent.
  private knownCategory(companyId: string, name: string) {
    return this.db
      .select({ id: stockCategories.id })
      .from(stockCategories)
      .where(and(eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt), sql`lower(${stockCategories.name}) = ${lower(name)}`))
      .limit(1);
  }

  // Tally refusing a write for a master it hasn't got means the platform never sent that master here.
  // Queue the party, the group, the category or the fabric it is filed under, and let the record try again behind them instead of sitting refused.
  private async healMissingMasters(row: OutboxRow, message: string) {
    if (!/does not exist/i.test(message)) return;
    const missingGroup = missingStockGroup(message);
    const missingCategory = missingStockCategory(message);
    if (row.kind === 'stock_item') {
      await this.healStockItemMaster(row, missingGroup, missingCategory);
      return;
    }
    if (row.kind !== 'sales_order') return;
    await this.healSalesOrderMasters(row, message, missingGroup, missingCategory);
  }

  private async healStockItemMaster(row: OutboxRow, missingGroup: string | null, missingCategory: string | null) {
    if (missingGroup) {
      const [product] = await this.db.select({ categoryId: products.categoryId }).from(products).where(eq(products.id, row.refId));
      const [group] = product?.categoryId
        ? await this.db.select({ id: categories.id, name: categories.name }).from(categories).where(eq(categories.id, product.categoryId))
        : [];
      if (!group || lower(group.name) !== lower(missingGroup)) return;
      await this.db.update(categories).set({ tallyGuid: null, tallyName: null }).where(eq(categories.id, group.id));
      await enqueue(this.db, row.companyId, 'stock_group', group.id);
      await this.db.update(tallyOutbox).set({ status: 'pending', pickedAt: null, runId: null, result: '' }).where(eq(tallyOutbox.id, row.id));
      return;
    }
    if (missingCategory) await this.healCategoryOf(row, row.refId, missingCategory);
  }

  private async healMissingGroup(row: OutboxRow, missingGroup: string | null): Promise<boolean> {
    if (!missingGroup) return false;
    const groups = await this.db
      .selectDistinct({ id: categories.id, name: categories.name })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(and(eq(orderItems.orderId, row.refId), eq(orderItems.lineStatus, 'approved')));
    const matched = groups.filter((g) => lower(g.name) === lower(missingGroup));
    await Promise.all(
      matched.map(async (group) => {
        await this.db.update(categories).set({ tallyGuid: null, tallyName: null }).where(eq(categories.id, group.id));
        await enqueue(this.db, row.companyId, 'stock_group', group.id);
      }),
    );
    return matched.length > 0;
  }

  private async healMissingCategory(row: OutboxRow, missingCategory: string | null): Promise<boolean> {
    if (!missingCategory) return false;
    const lines = await this.db
      .selectDistinct({ productId: orderItems.productId })
      .from(orderItems)
      .where(and(eq(orderItems.orderId, row.refId), eq(orderItems.lineStatus, 'approved')));
    const results = await Promise.all(lines.map((line) => this.healCategoryOf(row, line.productId, missingCategory)));
    return results.some(Boolean);
  }

  private async healSalesOrderMasters(row: OutboxRow, message: string, missingGroup: string | null, missingCategory: string | null) {
    let healed = (await this.healMissingGroup(row, missingGroup)) || (await this.healMissingCategory(row, missingCategory));
    const [order] = await this.db.select({ customerId: orders.customerId }).from(orders).where(eq(orders.id, row.refId));
    if (!order) return;
    const missing = missingLedger(message);
    if (missing) {
      const [party] = await this.db
        .select({ business: customers.business, tallyGuid: customerCompanies.tallyGuid, tallyLedgerName: customerCompanies.tallyLedgerName })
        .from(customerCompanies)
        .innerJoin(customers, eq(customers.id, order.customerId))
        .where(and(eq(customerCompanies.customerId, order.customerId), eq(customerCompanies.companyId, row.companyId)))
        .limit(1);
      if (party && lower(ledgerName(party, party.business)) === lower(missing)) {
        await enqueue(this.db, row.companyId, 'ledger', order.customerId);
        healed = true;
      }
    }
    const missingItem = missingStockItem(message);
    if (missingItem) {
      const named = await this.db
        .select({ id: products.id, name: products.name, tallyName: products.tallyName })
        .from(orderItems)
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(and(eq(orderItems.orderId, row.refId), eq(orderItems.lineStatus, 'approved')));
      const toReset = named.filter((f) => lower(f.name) === lower(missingItem) || lower(f.tallyName ?? '') === lower(missingItem));
      await Promise.all(
        toReset.map((fabric) => this.db.update(products).set({ tallyGuid: null, tallyName: null }).where(eq(products.id, fabric.id))),
      );
    }
    const fabrics = await this.db
      .selectDistinct({ id: products.id })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, row.refId), eq(orderItems.lineStatus, 'approved'), isNull(products.tallyGuid)));
    if (fabrics.length > 0) {
      await Promise.all(fabrics.map((fabric) => enqueue(this.db, row.companyId, 'stock_item', fabric.id)));
      healed = true;
    }
    if (healed) await this.db.update(tallyOutbox).set({ status: 'pending', pickedAt: null, runId: null, result: '' }).where(eq(tallyOutbox.id, row.id));
  }

  // An item filed under a category this Tally hasn't got: send the category the platform holds for the company, then let the
  // refused record try again behind it. Nothing is sent when the platform has never been told about that category either.
  private async healCategoryOf(row: OutboxRow, productId: string, name: string) {
    const [product] = await this.db.select({ tallyCategory: products.tallyCategory }).from(products).where(eq(products.id, productId));
    if (lower(product?.tallyCategory ?? '') !== lower(name)) return false;
    const [known] = await this.knownCategory(row.companyId, name);
    if (!known) return false;
    await this.db.update(stockCategories).set({ tallyGuid: null, tallyName: null }).where(eq(stockCategories.id, known.id));
    await enqueue(this.db, row.companyId, 'stock_category', known.id);
    await this.db.update(tallyOutbox).set({ status: 'pending', pickedAt: null, runId: null, result: '' }).where(eq(tallyOutbox.id, row.id));
    return true;
  }

  private async pushRun(id: string, expectedCompanyId?: string) {
    const [run] = await this.db.select({ companyId: tallyRuns.companyId, direction: tallyRuns.direction, status: tallyRuns.status }).from(tallyRuns).where(eq(tallyRuns.id, id));
    if (!run) throw notFound('Sync run');
    if (expectedCompanyId && run.companyId !== expectedCompanyId) {
      throw new AppError('forbidden', 403, 'Connector token is not authorized for this company.');
    }
    if (run.status !== 'Running' || run.direction !== 'push') throw new AppError('conflict', 409, 'This is not a push run in progress.');
    return run;
  }

  // Atomically claim outbox events using DB function app.claim_outbox with sequential enforcement
  async claimOutbox(connectorId: string, companyId: string, batchSize = 20) {
    if (this.tallyPushHeld()) return { items: [] };
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId));
    if (!company?.offlineSyncV2) {
      return { items: [] };
    }

    const { rows } = await this.db.execute<{
      outbox_id: string;
      order_id: string | null;
      event_seq: number;
      event_type: string;
      tally_guid: string;
      voucher_no: string | null;
      payload: Record<string, unknown> | null;
      retry_count: number;
      attempts: number;
    }>(sql`
      SELECT * FROM app.claim_outbox(${connectorId}, ${companyId}::uuid, ${batchSize})
    `);

    const items = (
      await Promise.all(
        rows.map(async (r) => {
          let payload = r.payload;
          if (r.order_id) {
            payload = await this.buildV2OrderPayload(r.order_id, r.event_type, company, r.payload, r.outbox_id);
            if (!payload) return null;
          }
          return {
            outboxId: r.outbox_id,
            orderId: r.order_id,
            eventSeq: r.event_seq,
            eventType: r.event_type,
            tallyGuid: r.tally_guid,
            voucherNo: r.voucher_no,
            payload,
            retryCount: r.retry_count,
            attempts: r.attempts,
          };
        }),
      )
    ).filter((item): item is NonNullable<typeof item> => item !== null);

    return { items };
  }

  private resolveSalesLedger(ledgers: Record<string, string | undefined>, isInterstate: boolean): string {
    if (isInterstate) {
      if (ledgers.interstateSales) return ledgers.interstateSales;
      return ledgers.sales && !/Sales Order/i.test(ledgers.sales) && !/Intra/i.test(ledgers.sales) ? ledgers.sales : 'Interstate Sales';
    }
    return ledgers.sales && !/Sales Order/i.test(ledgers.sales) ? ledgers.sales : 'Intra State Sales';
  }

  private resolveOrderVoucherMeta(
    o: typeof orders.$inferSelect,
    existingPayload: Record<string, unknown> | null,
    ref: string,
  ) {
    const cleanExistingVoucher = realVoucherNo(existingPayload?.voucherNo as string | undefined) ?? undefined;
    const cleanOrderVoucher = realVoucherNo(o.voucherNo);
    // For any approved Web Admin order (non-device), the Tally voucher number MUST equal the Order No. (ref).
    const voucherNo = !o.deviceId && ref ? ref : cleanOrderVoucher || ref || cleanExistingVoucher || '';
    const cleanTallyVoucherNo = realVoucherNo(o.tallySoNumber) ?? undefined;
    return {
      voucherNo,
      cleanTallyVoucherNo,
      tallyGuid: o.tallySoGuid || o.id,
      basePayload: existingPayload && typeof existingPayload === 'object' ? existingPayload : {},
    };
  }

  private async buildV2OrderPayload(
    orderId: string,
    eventType: string,
    company: CompanyRow,
    existingPayload: Record<string, unknown> | null,
    _outboxId?: string,
  ): Promise<Record<string, unknown> | null> {
    const [order] = await this.db
      .select({
        order: orders,
        business: customers.business,
        address: customers.address,
        gstNo: customers.gstNo,
        agentName: agents.name,
        assignment: customerCompanies,
      })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(agents, eq(agents.id, orders.agentId))
      .leftJoin(
        customerCompanies,
        and(
          eq(customerCompanies.customerId, orders.customerId),
          eq(customerCompanies.companyId, orders.companyId),
        ),
      )
      .where(eq(orders.id, orderId));

    if (!order) {
      return null;
    }

    const o = order.order;
    const ordNo = orderNoOf(o);
    const ref = ordNo != null ? orderRef(ordNo, o.orderedAt ?? o.placedAt) : '';
    const { voucherNo, cleanTallyVoucherNo, tallyGuid, basePayload } = this.resolveOrderVoucherMeta(o, existingPayload, ref);
    const party = order.assignment ? ledgerName(order.assignment, order.business) : order.business;
    const dateStr = istDate((o.orderedAt ?? o.placedAt ?? new Date()).getTime());

    if (eventType === 'cancel') {
      return {
        ...basePayload,
        voucherType: 'App Sales Order',
        voucherNo,
        orderRef: ref,
        ...(cleanTallyVoucherNo ? { tallyVoucherNo: cleanTallyVoucherNo } : {}),
        tallyGuid,
        date: dateStr,
        action: 'cancel',
        party,
        reason: o.rejectReason || existingPayload?.reason || 'Order cancelled',
      };
    }

    const lines = await this.db
      .select({
        name: products.name,
        shortNo: products.shortNo,
        tallyName: products.tallyName,
        unit: products.unit,
        qty: orderItems.qty,
        price: orderItems.price,
        gstRate: products.gstRate,
      })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(eq(orderItems.orderId, o.id), ne(orderItems.lineStatus, 'rejected')))
      .orderBy(asc(orderItems.position));

    const ledgers = company.tallyLedgers as unknown as Record<string, string | undefined>;
    const fields = salesOrderFields(o, order.address, order.agentName);
    const narration = !o.remarks?.trim() && o.tallySoNarration?.trim() ? o.tallySoNarration.trim() : fields.narration;
    const partyState = await partyLedgerState(this.db, company.id, o.customerId);
    const sellerState = company.tallySnapshot?.state ?? '';
    const isInterstate =
      (o.igst ?? 0) > 0 ||
      isInterStateSupply(company.gstin, order.gstNo, order.address, fields.deliveryPlace, partyState, sellerState);

    const cgst = o.cgst;
    const sgst = o.sgst;
    const igst = o.igst ?? 0;
    const goodsTotal = round2(lines.reduce((sum, l) => sum + round2(l.qty * l.price), 0));
    const total = round2(goodsTotal + cgst + sgst + igst);
    const destination = destinationState(
      order.gstNo,
      fields.deliveryPlace,
      order.address,
      sellerState || stateNameFor(company.gstin ?? '') || 'Tamil Nadu',
      partyState,
    );

    return {
      ...basePayload,
      voucherType: 'App Sales Order',
      voucherNo,
      orderRef: ref,
      tallyGuid,
      date: dateStr,
      dueDate: o.deliveryDate ?? '',
      party,
      address: (order.address || '').split(',').map((l: string) => l.trim()).filter(Boolean).slice(0, 5),
      state: destination,
      pin: /(\d{6})\D*$/.exec(order.address || '')?.[1] ?? '',
      gstin: order.gstNo ?? '',
      narration,
      transporter: fields.transporterName,
      deliveryPlace: fields.deliveryPlace,
      agent: fields.lineAgentName,
      salesLedger: this.resolveSalesLedger(ledgers, isInterstate),
      discountLedger: '',
      cgstLedger: ledgers.cgst ?? '',
      sgstLedger: ledgers.sgst ?? '',
      igstLedger: ledgers.igst ?? '',
      discount: 0,
      cgst,
      sgst,
      igst,
      total,
      ...(cleanTallyVoucherNo ? { tallyVoucherNo: cleanTallyVoucherNo } : {}),
      lines: lines.map((l) => ({
        item: itemName(l),
        qty: l.qty,
        unit: TALLY_UNITS[l.unit] || 'Mtr',
        rate: l.price,
        amount: round2(l.qty * l.price),
      })),
    };
  }

  private resolveSyncedOrderIdentifiers(
    ord: {
      tallySoGuid: string | null;
      tallySoNumber: string | null;
      tallySoRef: string | null;
      voucherNo: string | null;
      orderNumber: number | null;
      orderedAt: Date | null;
      placedAt: Date;
    } | undefined,
    row: OutboxRow,
    tallyGuid?: string,
    tallyVoucherNo?: string,
  ) {
    const ref = ord?.orderNumber != null ? orderRef(ord.orderNumber, ord.orderedAt ?? ord.placedAt) : null;
    const existingSoNo = realVoucherNo(ord?.tallySoNumber);
    const existingOrdVoucher = realVoucherNo(ord?.voucherNo);
    const resolvedSoNumber = tallyVoucherNo ?? existingSoNo ?? ref ?? existingOrdVoucher ?? null;
    const existingTallyGuid = ord?.tallySoGuid && ord.tallySoGuid !== row.orderId ? ord.tallySoGuid : null;
    const resolvedGuid = tallyGuid ?? existingTallyGuid ?? ord?.tallySoGuid ?? row.tallyGuid ?? row.orderId;
    return {
      ref,
      resolvedSoNumber,
      resolvedGuid,
      shouldSetSoRef: Boolean(ref && !ord?.tallySoRef),
      shouldUpdateVoucher: Boolean(tallyVoucherNo && (!ord?.voucherNo || isPlaceholderVoucher(ord.voucherNo))),
    };
  }

  private async syncOrderAfterOutbox(
    tx: Tx,
    row: OutboxRow,
    tallyAlterid: number | undefined,
    now: Date,
    tallyGuid?: string,
    tallyVoucherNo?: string,
    numberingWarning?: string,
  ) {
    if (!row.orderId) return;
    const remaining = await tx
      .select({ id: tallyOutbox.id })
      .from(tallyOutbox)
      .where(and(eq(tallyOutbox.orderId, row.orderId), notInArray(tallyOutbox.status, ['synced', 'done'])));

    const [ord] = await tx
      .select({
        tallySoGuid: orders.tallySoGuid,
        tallySoNumber: orders.tallySoNumber,
        tallySoRef: orders.tallySoRef,
        voucherNo: orders.voucherNo,
        orderNumber: orders.orderNumber,
        orderedAt: orders.orderedAt,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .where(eq(orders.id, row.orderId))
      .for('update');

    const { ref, resolvedSoNumber, resolvedGuid, shouldSetSoRef, shouldUpdateVoucher } = this.resolveSyncedOrderIdentifiers(
      ord,
      row,
      tallyGuid,
      tallyVoucherNo,
    );

    const patch: Partial<typeof orders.$inferInsert> = {};
    if (!remaining.length) patch.syncStatus = 'synced';
    if (row.eventType !== 'cancel') {
      patch.tallySoGuid = resolvedGuid;
      patch.tallySoNumber = resolvedSoNumber;
      if (shouldSetSoRef && ref) patch.tallySoRef = ref;
      if (shouldUpdateVoucher && tallyVoucherNo) {
        const colliding = await tx
          .select({ id: orders.id })
          .from(orders)
          .where(and(eq(orders.companyId, row.companyId), eq(orders.voucherNo, tallyVoucherNo), ne(orders.id, row.orderId)));
        if (colliding.length === 0) patch.voucherNo = tallyVoucherNo;
      }
    }
    if (tallyAlterid) {
      patch.tallySoAlterId = tallyAlterid;
      patch.tallySoSyncedAt = now;
    }

    if (Object.keys(patch).length > 0) {
      await tx.update(orders).set(patch).where(eq(orders.id, row.orderId));
    }

    if (numberingWarning) {
      await this.ingest.log(null, row.companyId, 'sales_order', resolvedSoNumber ?? row.refId, numberingWarning, null, tx);
    }
  }

  private async handleReportSynced(
    tx: Tx,
    row: OutboxRow,
    tallyAlterid: number | undefined,
    now: Date,
    tallyGuid?: string,
    tallyVoucherNo?: string,
    numberingWarning?: string,
  ) {
    await tx
      .update(tallyOutbox)
      .set({
        status: 'synced',
        syncedAt: now,
        tallyAlterid,
        errorCode: null,
        errorMessage: null,
        claimedBy: null,
        claimedUntil: null,
        updatedAt: now,
      })
      .where(eq(tallyOutbox.id, row.id));

    await this.syncOrderAfterOutbox(tx, row, tallyAlterid, now, tallyGuid, tallyVoucherNo, numberingWarning);
    return { status: 'synced', retryCount: row.retryCount, alreadySettled: false };
  }

  private async settleOrderFailure(
    tx: Tx,
    row: OutboxRow,
    syncStatus: 'needs_review' | 'failed',
    message: string,
  ) {
    if (row.orderId) {
      await tx.select({ id: orders.id }).from(orders).where(eq(orders.id, row.orderId)).for('update');
      await tx.update(orders).set({ syncStatus }).where(eq(orders.id, row.orderId));
    }
    await this.ingest.log(null, row.companyId, 'sales_order', row.refId, message, null, tx);
  }

  // Idempotently report push result with row-locked transactional lease verification and order state settlement.
  async reportResult(
    input: {
      connectorId: string;
      outboxId: string;
      status: 'synced' | 'needs_review' | 'failed' | 'not_ready';
      tallyAlterid?: number;
      tallyGuid?: string;
      tallyVoucherNo?: string;
      numberingWarning?: string;
      errorCode?: 'LOCKED_PERIOD' | 'LEDGER_MISSING' | 'ITEM_MISSING' | 'DUPLICATE_NUMBER' | 'UNKNOWN';
      errorMessage?: string;
    },
    overrideConnectorId?: string,
    callerCompanyId?: string,
  ) {
    const connectorId = overrideConnectorId || input.connectorId;
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(tallyOutbox).where(eq(tallyOutbox.id, input.outboxId)).for('update');
      if (!row) throw notFound('Outbox item');

      // Reject cross-tenant reportResult attempt
      if (callerCompanyId && row.companyId !== callerCompanyId) {
        throw new AppError('forbidden', 403, 'Cross-tenant outbox result rejected.');
      }

      // Idempotency: already settled as requested
      if (row.status === 'synced' && input.status === 'synced') {
        return { status: row.status, retryCount: row.retryCount, alreadySettled: true };
      }

      // Verify lease: claimed_by matches caller and lease has not expired
      const now = new Date();
      if (row.claimedBy !== connectorId || !row.claimedUntil || row.claimedUntil <= now) {
        throw new AppError('conflict', 409, 'Lease expired or claimed by another worker');
      }

      if (input.status === 'not_ready') {
        // Tally was offline / company not loaded: release lease without incrementing retry_count
        await tx
          .update(tallyOutbox)
          .set({
            status: 'pending',
            claimedBy: null,
            claimedUntil: null,
            updatedAt: now,
          })
          .where(eq(tallyOutbox.id, row.id));

        return { status: 'pending', retryCount: row.retryCount, alreadySettled: false, notReady: true };
      }

      if (input.status === 'synced') {
        return this.handleReportSynced(tx, row, input.tallyAlterid, now, input.tallyGuid, input.tallyVoucherNo, input.numberingWarning);
      }

      if (input.status === 'needs_review') {
        await tx
          .update(tallyOutbox)
          .set({
            status: 'needs_review',
            errorCode: input.errorCode,
            errorMessage: input.errorMessage,
            claimedBy: null,
            claimedUntil: null,
            updatedAt: now,
          })
          .where(eq(tallyOutbox.id, row.id));

        await this.settleOrderFailure(tx, row, 'needs_review', input.errorMessage || input.errorCode || 'V2 sync needs review');
        return { status: 'needs_review', retryCount: row.retryCount, alreadySettled: false };
      }

      // Status is 'failed'
      const newRetryCount = row.retryCount + 1;
      if (newRetryCount >= MAX_ATTEMPTS) {
        // 5 failed attempts: move to terminal 'failed' status (requires human review)
        await tx
          .update(tallyOutbox)
          .set({
            status: 'failed',
            retryCount: newRetryCount,
            errorCode: input.errorCode,
            errorMessage: input.errorMessage,
            claimedBy: null,
            claimedUntil: null,
            updatedAt: now,
          })
          .where(eq(tallyOutbox.id, row.id));

        await this.settleOrderFailure(tx, row, 'failed', input.errorMessage || input.errorCode || 'V2 sync failed after 5 attempts');
        return { status: 'failed', retryCount: newRetryCount, alreadySettled: false };
      }

      // Exponential backoff: 30s, 60s, 120s, 240s
      const delaySeconds = Math.min(3600, 30 * Math.pow(2, newRetryCount - 1));
      const nextRetry = new Date(now.getTime() + delaySeconds * 1000);
      await tx
        .update(tallyOutbox)
        .set({
          status: 'pending',
          retryCount: newRetryCount,
          nextRetryAt: nextRetry,
          errorCode: input.errorCode,
          errorMessage: input.errorMessage,
          claimedBy: null,
          claimedUntil: null,
          updatedAt: now,
        })
        .where(eq(tallyOutbox.id, row.id));

      return { status: 'pending', retryCount: newRetryCount, nextRetryAt: nextRetry.toISOString(), alreadySettled: false };
    });
  }
}
