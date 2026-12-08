import { randomBytes, randomUUID } from 'node:crypto';
import type {
  ConnectorFinishInput,
  ConnectorHeartbeat,
  ConnectorHeartbeatInput,
  ConnectorProgressInput,
  ConnectorRunInput,
  ManualInvoiceInput,
  PdfUpload,
  TallyCommand,
  TallyCompanyReport,
  TallyError,
  TallyInvoiceVoucher,
  TallyKey,
  ConfirmBrakeInput,
  TallyReceiptVoucher,
  TallyRun,
  TallySettingsInput,
  TallySync,
  TallyView,
} from '@cz/contracts';
import { istDate, parseOrderNumber } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, gte, inArray, isNull, max, min, ne, or, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { hashConnectorKey } from '../../common/auth/connector-auth.service.js';
import { type AuthUser, companyOf, TokensService } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { INVOICE_PDFS, StorageService } from '../../common/storage/storage.service.js';
import type { Db, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  companies,
  connectors,
  invoices,
  orderEvents,
  orders,
  reconciliationRuns,
  tallyCommands,
  tallyErrors,
  tallyMissingVouchers,
  tallyOutbox,
  tallyRuns,
  tallySettings,
} from '../../database/schema/index.js';
import { orderRef } from '../carts/carts.service.js';
import { orderNoOf } from '../orders/order-ref.js';
import { CONNECTOR_RELEASE } from './connector-release.js';
import { connectorAtLeast, ITEM_FIELDS_MIN_VERSION, ITEM_LABELS, STOCK_ITEM_FIELDS } from './item-fields.js';
import { Rejected, TallyIngestService } from './tally-ingest.service.js';
import { TallyPushService } from './tally-push.service.js';

const MODULE = 'Tally';
// 15 minutes tolerance prevents premature "offline" and "not loaded" flickering during long sync runs.
const ONLINE_MS = 15 * 60_000;
// The version of the stock-item field list companies are read with. Bump it whenever STOCK_ITEM_FIELDS changes: every
// company then reads its items again from the start, so a name added here reaches items nobody has edited since — with
// no connector to replace on the client's PC. The marker lives beside the cursors, which the run's finish already saves.
const STOCK_ITEM_READ = 7;
const ITEM_READ_KEY = 'itemread';
// The version of the invoice and payment reading companies have been read with, kept beside the cursors like the item one.
// Bump it whenever the platform starts taking invoices or payments it used to leave out: every company then reads them
// again from the books' first day, once, on its next full sync. 1 took invoices raised in Tally without a Sales Order.
const VOUCHER_READ_KEY = 'voucherread';
const VOUCHER_READ = 1;
// The first connector that reads an invoice's lines, which an order made from that invoice is built from.
const VOUCHER_READ_MIN_VERSION = '1.2.13';
// The version of the party reading companies have been read with, kept beside the cursors like the others. Bump it whenever
// the platform starts holding a ledger field it used to leave out: every company then reads its parties again from the
// books' first day, once, on its next full sync, so a party nobody has edited since still brings the new field.
const PARTY_READ_KEY = 'partyread';
const PARTY_READ = 8;
const PARTY_READ_MIN_VERSION = '1.2.48';
// Sweep existing Tally Sales Orders from alterId 0 once so unlinked orders (e.g. LEGACY/ placeholders) match Tally's books.
const SALES_ORDER_READ_KEY = 'soread';
const SALES_ORDER_READ = 1;

type RunRow = typeof tallyRuns.$inferSelect;
type CompanyRow = typeof companies.$inferSelect;
type ErrorRow = typeof tallyErrors.$inferSelect;

const runView = (r: RunRow): TallyRun => ({
  id: r.id,
  type: r.type,
  trigger: r.trigger,
  status: r.status,
  step: r.step,
  pct: r.pct,
  records: r.records,
  invoices: r.invoices,
  error: r.error,
  startedAt: r.startedAt.toISOString(),
  finishedAt: r.finishedAt?.toISOString() ?? null,
});

function commandState(pickedAt: Date | null, runStatus?: string): 'queued' | 'running' | 'done' {
  if (!pickedAt) return 'queued';
  if (!runStatus || runStatus === 'Running') return 'running';
  return 'done';
}

// A company's name without the year-book or demo ending Tally adds: "X - (from 1-Apr-24)" and "X (Demo)" are both X.
const baseName = (name: string) =>
  name
    .replace(/ - \(from[^)]*\)/i, '')
    .replace(/ \(demo\)/gi, '')
    .trim()
    .toLowerCase();

// The cursor key the connector reads each voucher kind under: a kind's generation is bumped there to read it again, and the
// sweep has to zero that same key (READ_GENERATION in apps/tally-connector/src/sync.ts).
const VOUCHER_KEYS: Record<string, string> = { sales_order: 'sales_order@4', sales: 'sales@2', receipt: 'receipt@2', ledger: 'ledger@3' };

// 1 April of the financial year before the current one (Indian financial years start in April), at midnight IST.
function lastFinancialYearStart(now: Date) {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const startYear = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return Date.UTC(startYear - 1, 3, 1) - 330 * 60_000;
}

@Injectable()
export class TallyService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly ingest: TallyIngestService,
    private readonly storage: StorageService,
    private readonly push: TallyPushService,
    private readonly tokens: TokensService,
  ) {}

  // The connector is shared; runs, errors, "Sync now" and the last sync belong to the company being worked in.
  async view(viewer: AuthUser, now = Date.now()): Promise<TallyView> {
    const companyId = companyOf(viewer);
    // The admin polls this during a sync, so the reads go out together.
    const [s, [company], runs, errors, [queued], [waiting]] = await Promise.all([
      this.settings(),
      this.db.select().from(companies).where(eq(companies.id, companyId)),
      this.db
        .select()
        .from(tallyRuns)
        .where(eq(tallyRuns.companyId, companyId))
        .orderBy(desc(tallyRuns.startedAt))
        .limit(20),
      this.db
        .select()
        .from(tallyErrors)
        .where(
          and(
            or(eq(tallyErrors.companyId, companyId), isNull(tallyErrors.companyId)),
            or(ne(tallyErrors.kind, 'receipt'), sql`${tallyErrors.payload}->>'reason' is null`),
          ),
        )
        .orderBy(desc(tallyErrors.at))
        .limit(50),
      this.db
        .select({ id: tallyCommands.id })
        .from(tallyCommands)
        .where(and(eq(tallyCommands.companyId, companyId), isNull(tallyCommands.pickedAt)))
        .limit(1),
      this.db
        .select({ n: count() })
        .from(tallyOutbox)
        .where(and(eq(tallyOutbox.companyId, companyId), inArray(tallyOutbox.status, ['pending', 'picked', 'syncing']))),
    ]);
    const running = runs.find((r) => r.status === 'Running');
    return {
      url: s.url,
      syncUser: s.syncUser,
      autoSync: s.autoSync,
      intervalMinutes: s.intervalMinutes,
      keyHint: s.keyHint,
      keyIssuedAt: s.keyIssuedAt?.toISOString() ?? null,
      seenAt: s.seenAt?.toISOString() ?? null,
      online: s.seenAt !== null && now - s.seenAt.getTime() < ONLINE_MS,
      tallyReachable: s.tallyReachable,
      company: company!.tallyName,
      loaded: company!.loadedAt !== null && now - company!.loadedAt.getTime() < ONLINE_MS,
      salesLedgerConfigured: Boolean(company!.tallyLedgers?.sales?.trim()),
      pendingPush: waiting?.n ?? 0,
      connectorVersion: s.connectorVersion,
      lastSyncAt: company!.lastSyncAt?.toISOString() ?? null,
      queued: Boolean(queued),
      running: running ? runView(running) : null,
      runs: runs.filter((r) => r.status !== 'Running').map(runView),
      errors: await this.errorViews(companyId, errors),
    };
  }

  // Tally URL, sync user and schedule are saved together with a button, not on every keystroke (D20).
  async saveSettings(actor: AuthUser, input: TallySettingsInput) {
    const before = await this.settings();
    await this.db.transaction(async (tx) => {
      await tx.update(tallySettings).set(input).where(eq(tallySettings.id, 1));
      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          'Connection settings',
          {
            url: before.url,
            syncUser: before.syncUser,
            autoSync: before.autoSync,
            intervalMinutes: before.intervalMinutes,
          },
          input,
          'Save settings',
        ),
      );
    });
    return this.view(actor);
  }

  // A new key retires the old one at once; it is shown this one time and only its hash is kept.
  async issueKey(actor: AuthUser): Promise<TallyKey> {
    const before = await this.settings();
    const key = `cztally_${randomBytes(24).toString('base64url')}`;
    const hint = key.slice(-4);
    await this.db.transaction(async (tx) => {
      await tx
        .update(tallySettings)
        .set({ keyHash: hashConnectorKey(key), keyHint: hint, keyIssuedAt: new Date() })
        .where(eq(tallySettings.id, 1));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: 'Issue connector key',
        ref: 'Connector key',
        before: before.keyHint ? `…${before.keyHint}` : '—',
        after: `…${hint}`,
      });
    });
    return { key, hint };
  }

  // Manually enter or update the connector key (e.g. to match what is configured on the client's PC).
  async setKey(actor: AuthUser, key: string): Promise<TallyKey> {
    const before = await this.settings();
    const cleanKey = key.trim();
    const hint = cleanKey.slice(-4);
    await this.db.transaction(async (tx) => {
      await tx
        .update(tallySettings)
        .set({ keyHash: hashConnectorKey(cleanKey), keyHint: hint, keyIssuedAt: new Date() })
        .where(eq(tallySettings.id, 1));
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: 'Update connector key',
        ref: 'Connector key',
        before: before.keyHint ? `…${before.keyHint}` : '—',
        after: `…${hint}`,
      });
    });
    return { key: cleanKey, hint };
  }

  // "Sync now" waits for the connector's next check-in and syncs the company being worked in; asking twice keeps one request.
  async syncNow(actor: AuthUser): Promise<TallySync> {
    const companyId = companyOf(actor);
    const [co] = await this.db.select({ offlineSyncV2: companies.offlineSyncV2 }).from(companies).where(eq(companies.id, companyId));
    if (!co?.offlineSyncV2) {
      await this.push.enqueueMissingSalesOrders(companyId);
    }
    const s = await this.settings();
    if (!s.keyHash)
      throw new AppError('conflict', 409, 'Issue a connector key and install the connector on the Tally PC first.');
    const [waiting] = await this.db
      .select({ id: tallyCommands.id })
      .from(tallyCommands)
      .where(and(eq(tallyCommands.companyId, companyId), isNull(tallyCommands.pickedAt)))
      .limit(1);
    if (waiting) return { commandId: waiting.id };
    const [command] = await this.db
      .insert(tallyCommands)
      .values({ companyId, requestedById: actor.id })
      .returning({ id: tallyCommands.id });
    return { commandId: command!.id };
  }

  async command(viewer: AuthUser, id: string): Promise<TallyCommand> {
    const [row] = await this.db
      .select()
      .from(tallyCommands)
      .where(and(eq(tallyCommands.id, id), eq(tallyCommands.companyId, companyOf(viewer))));
    if (!row) throw notFound('Sync request');
    const [run] = row.runId ? await this.db.select().from(tallyRuns).where(eq(tallyRuns.id, row.runId)) : [];
    const state = commandState(row.pickedAt, run?.status);
    return { state, run: run ? runView(run) : null };
  }

  // A logged voucher is processed again; errors without one (the connector's own) ask for a fresh sync instead.
  async retry(actor: AuthUser, id: string) {
    const error = await this.openError(actor, id);
    if (error.direction === 'push') {
      // A refused write goes back in the queue as the record stands now; a note about Tally's own copy is fixed in Tally.
      if (!error.outboxId) throw new AppError('conflict', 409, 'Make this change in Tally, then mark it resolved.');
      await this.push.requeue(error.outboxId);
      await this.db
        .update(tallyErrors)
        .set({ resolvedAt: new Date(), resolvedById: actor.id, resolution: 'Retried' })
        .where(eq(tallyErrors.id, id));
    } else if (error.payload) {
      const done = await this.ingest.replay(id, actor.id, 'Retried');
      if (!done) {
        const [after] = await this.db
          .select({ message: tallyErrors.message })
          .from(tallyErrors)
          .where(eq(tallyErrors.id, id));
        throw new AppError('conflict', 409, after!.message);
      }
    } else {
      await this.syncNow(actor);
      await this.db
        .update(tallyErrors)
        .set({ resolvedAt: new Date(), resolvedById: actor.id, resolution: 'Retried' })
        .where(eq(tallyErrors.id, id));
    }
    return this.view(actor);
  }

  async resolve(actor: AuthUser, id: string, resolution: string) {
    await this.openError(actor, id);
    await this.db
      .update(tallyErrors)
      .set({ resolvedAt: new Date(), resolvedById: actor.id, resolution })
      .where(eq(tallyErrors.id, id));
    return this.view(actor);
  }

  async confirmBrakeCancellations(actor: AuthUser, errorId: string, input: ConfirmBrakeInput) {
    if (input.confirmation !== 'CONFIRM_CANCEL') {
      throw new AppError('validation_failed', 400, 'Confirmation token must be CONFIRM_CANCEL.');
    }
    if (!input.reason || input.reason.trim().length < 3) {
      throw new AppError('validation_failed', 400, 'A reason with at least 3 characters must be provided.');
    }
    const error = await this.openError(actor, errorId);
    if (error.ref !== 'MASS_CANCEL_BRAKE') {
      throw new AppError('validation_failed', 400, 'This action is only valid for MASS_CANCEL_BRAKE errors.');
    }
    const companyId = error.companyId ?? companyOf(actor);
    const payload = (error.payload as Record<string, unknown> | null) ?? {};
    const storedIds: string[] = (payload.orderIds as string[] | undefined) ?? [];

    // Refuse if the submitted order IDs do not match the stored list staff saw
    const storedSet = new Set(storedIds);
    const inputSet = new Set(input.orderIds);
    if (storedSet.size === 0 || storedSet.size !== inputSet.size || !storedIds.every((id) => inputSet.has(id))) {
      throw new AppError(
        'validation_failed',
        400,
        'The submitted order IDs do not match the orders flagged by the mass-cancel brake.',
      );
    }

    const now = new Date();
    const reasonText = `Deleted in Tally (confirmed by ${actor.name}): ${input.reason}`;
    await this.db.transaction(async (tx) => {
      const targetOrders = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.companyId, companyId), inArray(orders.id, storedIds)));

      if (targetOrders.length !== storedIds.length) {
        throw new AppError('validation_failed', 400, 'The order list is stale: some orders could not be found.');
      }

      const storedVersions: Record<string, number> = (payload.versions as Record<string, number> | undefined) ?? {};
      const storedUpdatedAts: Record<string, string> = (payload.updatedAts as Record<string, string> | undefined) ?? {};
      this.assertBrakeOrdersFresh(targetOrders, storedVersions, storedUpdatedAts);
      await this.assertBrakeOrdersCancellable(tx, targetOrders);

      await targetOrders.reduce(
        (chain, order) =>
          chain.then(async () => {
            await tx.insert(orderEvents).values({
              orderId: order.id,
              state: 'Cancelled',
              note: reasonText,
              actorId: actor.id,
              at: now,
            });

            await tx
              .update(orders)
              .set({
                status: 'Cancelled',
                rejectReason: reasonText,
                tallySoGuid: null,
                tallySoNumber: null,
                tallySoRef: null,
                tallySoMasterId: null,
                tallySoAlterId: null,
                tallySoSyncedAt: null,
                version: order.version + 1,
                updatedAt: now,
              })
              .where(eq(orders.id, order.id));
          }),
        Promise.resolve(),
      );

      await tx
        .update(tallyMissingVouchers)
        .set({ resolvedAt: now, resolution: reasonText, updatedAt: now })
        .where(
          and(
            eq(tallyMissingVouchers.companyId, companyId),
            eq(tallyMissingVouchers.kind, 'sales_order'),
            inArray(tallyMissingVouchers.orderId, storedIds),
            isNull(tallyMissingVouchers.resolvedAt),
          ),
        );

      await tx
        .update(tallyErrors)
        .set({ resolvedAt: now, resolvedById: actor.id, resolution: reasonText })
        .where(eq(tallyErrors.id, error.id));
    });

    return this.view(actor);
  }

  private assertBrakeOrdersFresh(
    targetOrders: (typeof orders.$inferSelect)[],
    storedVersions: Record<string, number>,
    storedUpdatedAts: Record<string, string>,
  ) {
    for (const order of targetOrders) {
      const expectedVersion = storedVersions[order.id];
      if (expectedVersion !== undefined && order.version !== expectedVersion) {
        throw new AppError(
          'validation_failed',
          409,
          `The order list is stale: order ${order.orderNumber ?? order.number} was modified (version changed from ${expectedVersion} to ${order.version}) after the brake was raised. Please refresh before confirming.`,
        );
      }
      const expectedUpdatedAt = storedUpdatedAts[order.id];
      if (expectedUpdatedAt && order.updatedAt) {
        const actualIso = order.updatedAt instanceof Date ? order.updatedAt.toISOString() : String(order.updatedAt);
        if (actualIso !== expectedUpdatedAt) {
          throw new AppError(
            'validation_failed',
            409,
            `The order list is stale: order ${order.orderNumber ?? order.number} was modified (timestamp changed from ${expectedUpdatedAt} to ${actualIso}) after the brake was raised. Please refresh before confirming.`,
          );
        }
      }
    }
  }

  private async assertBrakeOrdersCancellable(tx: Parameters<Parameters<Db['transaction']>[0]>[0], targetOrders: (typeof orders.$inferSelect)[]) {
    const cancellable = new Set(['Pending Approval', 'On Hold', 'Approved', 'Packed']);
    const packedIds: string[] = [];
    for (const order of targetOrders) {
      if (!cancellable.has(order.status)) {
        throw new AppError(
          'validation_failed',
          400,
          `Cannot cancel order ${order.orderNumber ?? order.number}: status is '${order.status}' which cannot be cancelled automatically.`,
        );
      }
      if (order.status === 'Packed') packedIds.push(order.id);
    }
    if (!packedIds.length) return;
    const invoicedRows = await tx
      .select({ orderId: invoices.orderId })
      .from(invoices)
      .where(inArray(invoices.orderId, packedIds));
    const invoicedSet = new Set(invoicedRows.map((r) => r.orderId));
    for (const order of targetOrders) {
      if (order.status === 'Packed' && (order.lr || invoicedSet.has(order.id))) {
        throw new AppError(
          'validation_failed',
          400,
          `Cannot cancel order ${order.orderNumber ?? order.number}: order is packed with documents (LR: ${order.lr || 'invoice'}) and cannot be cancelled.`,
        );
      }
    }
  }

  // Typed in from Tally's PDF while Tally is out of reach; the next sync merges the voucher by its number.
  async manualInvoice(actor: AuthUser, input: ManualInvoiceInput) {
    if (
      input.pdfPath &&
      !(input.pdfPath.startsWith('manual/') && (await this.storage.exists(INVOICE_PDFS, input.pdfPath)))
    )
      throw new AppError('validation_failed', 400, 'Upload the PDF again.', [
        { path: 'pdfPath', message: 'Upload the PDF again' },
      ]);
    const companyId = companyOf(actor);
    const [order] = await this.db
      .select({ number: orders.number, orderNumber: orders.orderNumber })
      .from(orders)
      .where(and(eq(orders.id, input.orderId), eq(orders.companyId, companyId)));
    if (!order) throw notFound('Order');
    try {
      await this.db.transaction(async (tx) => {
        await this.ingest.attach(
          tx,
          companyId,
          { ...input, guid: null, orderRef: orderRef(orderNoOf(order)), gstin: '', igst: 0 },
          'manual_pdf',
          {
            name: actor.name,
            role: 'Invoice entered manually',
            companyId,
          },
        );
        if (input.errorId)
          await tx
            .update(tallyErrors)
            .set({ resolvedAt: new Date(), resolvedById: actor.id, resolution: 'Entered manually' })
            .where(and(eq(tallyErrors.id, input.errorId), eq(tallyErrors.companyId, companyId)));
      });
    } catch (error_) {
      if (error_ instanceof Rejected) throw new AppError('conflict', 409, error_.message);
      throw error_;
    }
    return this.view(actor);
  }

  async pdfUpload(): Promise<PdfUpload> {
    const path = `manual/${randomUUID()}.pdf`;
    return { uploadUrl: await this.storage.uploadUrl(INVOICE_PDFS, path, 'application/pdf'), path };
  }

  // The connector reports in with every company loaded in Tally and learns, for each one the office has switched on, how far it has read and what waits.
  async heartbeat(input: ConnectorHeartbeatInput, expectedCompanyId?: string): Promise<ConnectorHeartbeat> {
    const now = new Date();
    const before = await this.settings();
    if (!expectedCompanyId) {
      await this.db
        .update(tallySettings)
        .set({ seenAt: now, connectorVersion: input.version, tallyReachable: input.tallyReachable })
        .where(eq(tallySettings.id, 1));
    }
    // One at a time: two of a firm's year-books checking in together must never race for the same platform company.
    const loaded: CompanyRow[] = [];
    await input.companies.reduce<Promise<void>>(
      (chain, report) =>
        chain.then(async () => {
          const row = await this.seen(report, now, expectedCompanyId);
          if (row?.enabled && (!expectedCompanyId || row.id === expectedCompanyId)) loaded.push(row);
        }),
      Promise.resolve(),
    );
    // A new connector may fix why changes were refused; those rows get another go instead of waiting for a manual Retry.
    if (!expectedCompanyId) {
      if (before.connectorVersion !== input.version) await this.push.requeueFailed();
      await this.push.release();
    }
    const s = await this.settings();
    const v2Ids = new Set(loaded.filter((c) => c.offlineSyncV2).map((c) => c.id));
    const waiting = loaded.length
      ? await this.db
          .select({ companyId: tallyOutbox.companyId, kind: tallyOutbox.kind, n: count() })
          .from(tallyOutbox)
          .where(
            and(
              inArray(
                tallyOutbox.companyId,
                loaded.map((c) => c.id),
              ),
              eq(tallyOutbox.status, 'pending'),
            ),
          )
          .groupBy(tallyOutbox.companyId, tallyOutbox.kind)
      : [];
    const pendingFor = (companyId: string) =>
      waiting
        .filter((w) => w.companyId === companyId && (!v2Ids.has(companyId) || w.kind !== 'sales_order'))
        .reduce((sum, w) => sum + w.n, 0);
    const list = await Promise.all(
      loaded.map(async (company) => {
        const { rows } = await this.db.execute<{ id: string }>(
          sql`update app.tally_commands set picked_at = now() where id = (select id from app.tally_commands where picked_at is null and company_id = ${company.id} order by requested_at limit 1 for update skip locked) returning id`,
        );
        // Reading starts a month before the company's first order, which leaves out the years of vouchers no platform order
        // can own, and never later than the start of last financial year, so a company with no orders yet still has an
        // invoice entered late, or a voucher edited, inside the window.
        const [first] = await this.db
          .select({ at: min(orders.placedAt) })
          .from(orders)
          .where(eq(orders.companyId, company.id));
        const fyFloor = lastFinancialYearStart(now);
        return {
          id: company.id,
          tallyName: company.tallyName,
          cursors: this.sweepCursors(company),
          since: istDate(Math.min(first?.at ? first.at.getTime() - 30 * 86_400_000 : Date.now(), fyFloor)),
          pending: pendingFor(company.id),
          commandId: rows[0]?.id ?? null,
          offlineSyncV2: company.offlineSyncV2,
        };
      }),
    );
    // The names the platform wants read off every stock item travel with the check-in, so the field vocabulary lives here.
    return {
      url: s.url,
      autoSync: s.autoSync,
      intervalMinutes: s.intervalMinutes,
      itemFields: STOCK_ITEM_FIELDS,
      itemLabels: ITEM_LABELS,
      update: CONNECTOR_RELEASE,
      companies: list,
    };
  }

  // A company switched on before its whole book was read sweeps it: the connector takes a zero cursor as "nothing read yet",
  // so its next pull reads the invoices, payments and parties from the first day of the books, not from an older cursor.
  // Items are swept the same way whenever the platform's field list changed after this company was last read.
  private sweepCursors(company: CompanyRow) {
    const cursors = { ...company.cursors };
    const sweep = (kinds: string[]) => {
      for (const kind of kinds) cursors[`${company.tallyName}:${VOUCHER_KEYS[kind] ?? kind}`] = 0;
    };
    // Everything a company's books hold: parties, groups, categories, Sales Orders, invoices and payments.
    if (!company.historySyncedAt) sweep(['ledger', 'stockgroup', 'stockcategory', 'sales_order', 'sales', 'receipt']);
    if ((company.cursors[ITEM_READ_KEY] ?? 0) < STOCK_ITEM_READ) sweep(['stockitem']);
    if ((company.cursors[VOUCHER_READ_KEY] ?? 0) < VOUCHER_READ) sweep(['sales', 'receipt']);
    if ((company.cursors[SALES_ORDER_READ_KEY] ?? 0) < SALES_ORDER_READ) sweep(['sales_order']);
    if ((company.cursors[PARTY_READ_KEY] ?? 0) < PARTY_READ) sweep(['ledger']);
    return cursors;
  }

  // A run left open by a connector that stopped mid-way is closed as failed when the next run of that company and direction starts.
  async startRun(input: ConnectorRunInput, expectedCompanyId?: string) {
    if (expectedCompanyId && input.companyId !== expectedCompanyId) {
      throw new AppError('forbidden', 403, 'Connector token is not authorized for this company.');
    }
    const [company] = await this.db
      .select({ enabled: companies.enabled })
      .from(companies)
      .where(eq(companies.id, input.companyId));
    if (!company?.enabled) throw new AppError('conflict', 409, 'This company is not switched on for sync.');
    const staleBefore = new Date(Date.now() - 15 * 60_000);
    const [active] = await this.db
      .select({ id: tallyRuns.id })
      .from(tallyRuns)
      .where(
        and(
          eq(tallyRuns.status, 'Running'),
          eq(tallyRuns.companyId, input.companyId),
          eq(tallyRuns.direction, input.direction),
          gte(tallyRuns.startedAt, staleBefore),
        ),
      )
      .limit(1);
    if (active) throw new AppError('conflict', 409, 'A sync run is already in progress for this company.');
    await this.db
      .update(tallyRuns)
      .set({ status: 'Failed', finishedAt: new Date(), error: 'Interrupted — the connector stopped mid-run' })
      .where(
        and(
          eq(tallyRuns.status, 'Running'),
          eq(tallyRuns.companyId, input.companyId),
          eq(tallyRuns.direction, input.direction),
        ),
      );
    const [run] = await this.db
      .insert(tallyRuns)
      .values({
        companyId: input.companyId,
        direction: input.direction,
        type: input.type,
        trigger: input.trigger,
        step: 'Connecting to Tally server…',
        pct: 2,
      })
      .returning({ id: tallyRuns.id });
    if (input.commandId)
      await this.db
        .update(tallyCommands)
        .set({ runId: run!.id })
        .where(and(eq(tallyCommands.id, input.commandId), eq(tallyCommands.companyId, input.companyId)));
    return { id: run!.id };
  }

  async progress(id: string, input: ConnectorProgressInput, expectedCompanyId?: string) {
    await this.openRun(id, expectedCompanyId);
    await this.db.update(tallyRuns).set(input).where(eq(tallyRuns.id, id));
  }

  // Cursors and the last sync belong to the run's company; only a pull reads vouchers, so only a pull replays the open ones.
  async finishRun(id: string, input: ConnectorFinishInput, expectedCompanyId?: string) {
    const run = await this.openRun(id, expectedCompanyId);
    if (run.direction === 'pull') await this.ingest.retryOpen(id, run.companyId);
    const [open] = await this.db
      .select({ n: count() })
      .from(tallyErrors)
      .where(
        and(
          eq(tallyErrors.runId, id),
          isNull(tallyErrors.resolvedAt),
          ne(tallyErrors.kind, 'connector'),
        ),
      );
    const status = input.status === 'Success' && open!.n > 0 ? 'Partial' : input.status;
    await this.db.transaction(async (tx) => {
      await tx
        .update(tallyRuns)
        .set({ status, error: input.error, pct: 100, step: '', finishedAt: new Date() })
        .where(eq(tallyRuns.id, id));
      if (status === 'Success') {
        await tx
          .update(tallyErrors)
          .set({ resolvedAt: new Date(), resolution: 'Auto-resolved on successful sync' })
          .where(
            and(
              eq(tallyErrors.companyId, run.companyId),
              isNull(tallyErrors.resolvedAt),
              or(
                eq(tallyErrors.kind, 'connector'),
                eq(tallyErrors.ref, 'DELETION_CHECK_DISABLED'),
              ),
            ),
          );
      }
      const pulled = run.direction === 'pull' && status !== 'Failed';
      // Only a full sync reads the book and the items; the Sales Order watch is a pull that reads neither.
      const full = pulled && run.type === 'Full sync';
      // The item sweep only counts as done when the connector that ran it understands the field names, so a PC still on
      // an older connector keeps re-reading its items instead of marking the list as covered without having asked for it.
      const version = full ? (await this.settings()).connectorVersion : null;
      const fieldsRead = full && connectorAtLeast(version, ITEM_FIELDS_MIN_VERSION);
      const vouchersRead = full && connectorAtLeast(version, VOUCHER_READ_MIN_VERSION);
      const partiesRead = full && connectorAtLeast(version, PARTY_READ_MIN_VERSION);
      await tx
        .update(companies)
        .set({
          cursors: sql`${companies.cursors} || ${JSON.stringify({ ...input.cursors, ...(fieldsRead ? { [ITEM_READ_KEY]: STOCK_ITEM_READ } : {}), ...(vouchersRead ? { [VOUCHER_READ_KEY]: VOUCHER_READ } : {}), ...(full ? { [SALES_ORDER_READ_KEY]: SALES_ORDER_READ } : {}), ...(partiesRead ? { [PARTY_READ_KEY]: PARTY_READ } : {}) })}::jsonb`,
          ...(pulled ? { lastSyncAt: new Date() } : {}),
          // A pull that ran to its end has read the company's whole book; one that failed sweeps again on the next check-in.
          ...(full ? { historySyncedAt: sql`coalesce(${companies.historySyncedAt}, now())` } : {}),
        })
        .where(eq(companies.id, run.companyId));
    });
  }

  // The run a batch belongs to, which also names the company the batch was read from.
  async ensureRun(id: string, expectedCompanyId?: string) {
    return (await this.openRun(id, expectedCompanyId)).companyId;
  }

  async connectorError(runId: string | null, ref: string, message: string, expectedCompanyId?: string) {
    const [run] = runId
      ? await this.db.select({ companyId: tallyRuns.companyId }).from(tallyRuns).where(eq(tallyRuns.id, runId))
      : [];
    if (runId && expectedCompanyId) {
      if (!run) throw notFound('Sync run');
      if (run.companyId !== expectedCompanyId) {
        throw new AppError('forbidden', 403, 'Connector token is not authorized for this company.');
      }
    }
    await this.ingest.log(runId, run?.companyId ?? expectedCompanyId ?? null, 'connector', ref, message);
  }

  // A loaded company is matched by its Tally GUID, then by name; one the platform hasn't met is added switched off. A firm
  // keeps each run of years as its own Tally company ("… - (from 1-Apr-24)"), so a platform company already tied to one
  // Tally company is never taken over by another, and a looser name match only fills a platform company not tied to any.
  private async seen(report: TallyCompanyReport, now: Date, expectedCompanyId?: string): Promise<CompanyRow | null> {
    const guid = report.guid.trim() || null;
    const cleanName = report.name.trim();
    const tallySnapshot = {
      formalName: report.formalName,
      mailingName: report.mailingName,
      address: report.address,
      state: report.state,
      pin: report.pin,
      gstin: report.gstin,
      ...(report.email ? { email: report.email } : {}),
      ...(report.cin ? { cin: report.cin } : {}),
      ...(report.udyam ? { udyam: report.udyam } : {}),
      ...(report.bank ? { bank: report.bank } : {}),
    };
    const autoFillFor = (row: CompanyRow) => ({
      ...(!row.gstin && report.gstin ? { gstin: report.gstin } : {}),
      ...(!row.email && report.email ? { email: report.email } : {}),
      ...(!row.cin && report.cin ? { cin: report.cin } : {}),
      ...(!row.udyam && report.udyam ? { udyam: report.udyam } : {}),
      ...(!row.bank && report.bank ? { bank: report.bank } : {}),
      ...(!row.addr && report.address.length ? { addr: [...report.address, [report.state, report.pin].filter(Boolean).join(' – ')].filter(Boolean).join(', ') } : {}),
    });
    if (expectedCompanyId) {
      const [scoped] = await this.db.select().from(companies).where(eq(companies.id, expectedCompanyId));
      if (!scoped) return null;
      const base = baseName(cleanName);
      const matchesGuid = Boolean(guid && scoped.tallyGuid && scoped.tallyGuid === guid);
      const matchesName =
        !scoped.tallyGuid &&
        (scoped.tallyName.trim().toLowerCase() === cleanName.toLowerCase() || (base.length >= 3 && baseName(scoped.tallyName) === base));
      if (!matchesGuid && !matchesName) return null;
      const [row] = await this.db
        .update(companies)
        .set({ tallyName: cleanName, tallyGuid: guid ?? scoped.tallyGuid, tallySnapshot, loadedAt: now, ...autoFillFor(scoped) })
        .where(eq(companies.id, scoped.id))
        .returning();
      return row!;
    }
    const [byGuid] = guid ? await this.db.select().from(companies).where(eq(companies.tallyGuid, guid)) : [];
    let known = byGuid;
    if (!known) {
      const [byName] = await this.db
        .select()
        .from(companies)
        .where(sql`lower(trim(${companies.tallyName})) = lower(${cleanName})`);
      // The same name tied to another Tally company is a second set of books under that name; it is left alone rather than
      // read into the first.
      if (byName && guid && byName.tallyGuid && byName.tallyGuid !== guid) return null;
      known = byName;
    }
    if (!known) {
      const base = baseName(cleanName);
      if (base.length >= 3) {
        const untied = await this.db.select().from(companies).where(isNull(companies.tallyGuid));
        const same = untied.filter((company) => baseName(company.tallyName) === base);
        // Two candidates is a choice for the office, not a guess: the company comes in as its own, switched off.
        if (same.length === 1) known = same[0];
      }
    }
    if (known) {
      const [row] = await this.db
        .update(companies)
        .set({ tallyName: cleanName, tallyGuid: guid ?? known.tallyGuid, tallySnapshot, loadedAt: now, ...autoFillFor(known) })
        .where(eq(companies.id, known.id))
        .returning();
      return row!;
    }
    const [last] = await this.db.select({ sort: max(companies.sort) }).from(companies);
    const [row] = await this.db
      .insert(companies)
      .values({
        tallyName: cleanName,
        tallyGuid: guid,
        tallySnapshot,
        loadedAt: now,
        sort: (last?.sort ?? 0) + 1,
        gstin: report.gstin,
        email: report.email ?? '',
        cin: report.cin ?? '',
        udyam: report.udyam ?? '',
        bank: report.bank ?? null,
        addr: [...report.address, [report.state, report.pin].filter(Boolean).join(' – ')].filter(Boolean).join(', '),
      })
      .returning();
    return row!;
  }

  private async settings() {
    const [row] = await this.db.select().from(tallySettings).where(eq(tallySettings.id, 1));
    return row!;
  }

  private async openRun(id: string, expectedCompanyId?: string) {
    const [run] = await this.db
      .select({
        status: tallyRuns.status,
        companyId: tallyRuns.companyId,
        direction: tallyRuns.direction,
        type: tallyRuns.type,
      })
      .from(tallyRuns)
      .where(eq(tallyRuns.id, id));
    if (!run) throw notFound('Sync run');
    if (expectedCompanyId && run.companyId !== expectedCompanyId) {
      throw new AppError('forbidden', 403, 'Connector token is not authorized for this company.');
    }
    if (run.status !== 'Running') throw new AppError('conflict', 409, 'This sync run has already finished.');
    return run;
  }

  // An error of the company being worked in, or one of the connector's own.
  private async openError(actor: AuthUser, id: string) {
    const [error] = await this.db
      .select()
      .from(tallyErrors)
      .where(
        and(eq(tallyErrors.id, id), or(eq(tallyErrors.companyId, companyOf(actor)), isNull(tallyErrors.companyId))),
      );
    if (!error) throw notFound('Sync error');
    if (error.resolvedAt) throw new AppError('conflict', 409, `${error.ref} is already resolved.`);
    return error;
  }

  // Failed vouchers carry their figures, so "Enter manually" starts from what Tally sent.
  private async errorViews(companyId: string, rows: ErrorRow[]): Promise<TallyError[]> {
    const invoicesOf = rows
      .filter((e) => e.kind === 'invoice' && e.payload)
      .map((e) => e.payload as TallyInvoiceVoucher);
    const receiptsOf = rows
      .filter((e) => e.kind === 'receipt' && e.payload)
      .map((e) => e.payload as TallyReceiptVoucher);
    const numbers = invoicesOf.map((v) => parseOrderNumber(v.orderRef) ?? 0).filter((n) => n > 0);
    const bills = receiptsOf.flatMap((v) => v.bills.map((b) => b.number));
    const [orderIds, invoiceIds] = await Promise.all([
      // The order number an invoice cites is the ORD Tally holds, not the request the order was placed under.
      numbers.length
        ? this.db
            .select({
              id: orders.id,
              number: sql<number>`coalesce(${orders.orderNumber}, ${orders.number})`.mapWith(Number),
            })
            .from(orders)
            .where(
              and(
                eq(orders.companyId, companyId),
                inArray(sql`coalesce(${orders.orderNumber}, ${orders.number})`, numbers),
              ),
            )
        : [],
      bills.length
        ? this.db
            .select({ id: invoices.id, number: invoices.number })
            .from(invoices)
            .where(and(eq(invoices.companyId, companyId), inArray(invoices.number, bills), ne(invoices.source, 'app')))
        : [],
    ]);
    return rows.map((e) => {
      const v = e.kind === 'invoice' && e.payload ? (e.payload as TallyInvoiceVoucher) : null;
      const r = e.kind === 'receipt' && e.payload ? (e.payload as TallyReceiptVoucher) : null;
      const number = v ? (parseOrderNumber(v.orderRef) ?? 0) : 0;
      const bill = r?.bills.find((b) => b.amount > 0);
      return {
        id: e.id,
        at: e.at.toISOString(),
        kind: e.kind,
        ref: e.ref,
        message: e.message,
        resolved: e.resolvedAt !== null,
        resolution: e.resolution,
        invoice: v
          ? {
              orderId: orderIds.find((o) => o.number === number)?.id ?? null,
              orderRef: number ? orderRef(number) : v.orderRef,
              number: v.number,
              date: v.date,
              subtotal: v.subtotal,
              discount: v.discount,
              taxable: v.taxable,
              cgst: v.cgst,
              sgst: v.sgst,
              igst: v.igst ?? 0,
              total: v.total,
              transport: v.transport,
              bookedTo: v.bookedTo,
              lr: v.lr,
            }
          : null,
        receipt:
          r && bill && bill.number && r.method && r.ref
            ? {
                invoiceId: invoiceIds.find((i) => i.number === bill.number)?.id ?? null,
                invoiceNumber: bill.number,
                method: r.method,
                ref: r.ref,
                amount: bill.amount,
              }
            : null,
      };
    });
  }

  // Record nightly reconciliation run comparison with Tally
  async postReconciliation(input: {
    companyId: string;
    voucherType?: string;
    appCount: number;
    tallyCount: number;
    appTotalAmount: number;
    tallyTotalAmount: number;
    maxTallyAlterid: number;
    discrepancies?: unknown[];
    status: 'matched' | 'discrepancy_detected';
  }) {
    const [run] = await this.db
      .insert(reconciliationRuns)
      .values({
        companyId: input.companyId,
        voucherType: input.voucherType ?? 'App Sales Order',
        appCount: input.appCount,
        tallyCount: input.tallyCount,
        appTotalAmount: input.appTotalAmount,
        tallyTotalAmount: input.tallyTotalAmount,
        maxTallyAlterid: input.maxTallyAlterid ?? (input as { maxTallyAlterId?: number }).maxTallyAlterId ?? 0,
        discrepancies: input.discrepancies ?? [],
        status: input.status,
        ranAt: new Date(),
      })
      .returning({ id: reconciliationRuns.id, status: reconciliationRuns.status });
    return run;
  }

  async registerConnector(actor: AuthUser, input: { companyId: string; connectorId: string; name: string }) {
    if (actor.role !== 'admin') {
      throw new AppError('forbidden', 403, 'Only admins can register connectors.');
    }
    return await this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(connectors)
        .where(and(eq(connectors.companyId, input.companyId), eq(connectors.connectorId, input.connectorId)));
      if (existing) {
        throw new AppError('conflict', 409, `Connector ${input.connectorId} is already registered for this company.`);
      }

      const [row] = await tx
        .insert(connectors)
        .values({
          companyId: input.companyId,
          connectorId: input.connectorId,
          name: input.name,
          status: 'active',
        })
        .returning();

      await this.audit.record(
        tx,
        actor,
        created(MODULE, `Connector ${input.connectorId}`, 'Connector registered'),
      );
      return row!;
    });
  }

  private async rotateConnectorToken(
    tx: Tx,
    connector: typeof connectors.$inferSelect,
    companyId: string,
    connectorId: string,
    gracePeriodHours: number,
  ) {
    const tokenId = randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const token = await this.tokens.signConnectorToken(connectorId, companyId, tokenId);
    const gracePeriodMs = gracePeriodHours * 3600 * 1000;
    const previousTokenId = connector.tokenId ?? null;
    const previousTokenExpiresAt = connector.tokenId
      ? new Date(Math.min(connector.expiresAt?.getTime() ?? Date.now() + gracePeriodMs, Date.now() + gracePeriodMs))
      : null;

    await tx
      .update(connectors)
      .set({
        tokenId,
        issuedAt: new Date(),
        expiresAt,
        previousTokenId,
        previousTokenExpiresAt,
        updatedAt: new Date(),
      })
      .where(eq(connectors.id, connector.id));

    return { token, tokenId, expiresAt, previousTokenExpiresAt };
  }

  async issueConnectorToken(actor: AuthUser, companyId: string, connectorId: string, gracePeriodHours = 48) {
    if (actor.role !== 'admin') {
      throw new AppError('forbidden', 403, 'Only admins can issue connector tokens.');
    }
    return await this.db.transaction(async (tx) => {
      const [connector] = await tx
        .select()
        .from(connectors)
        .where(and(eq(connectors.companyId, companyId), eq(connectors.connectorId, connectorId)))
        .for('update');
      if (!connector) {
        throw notFound('Connector');
      }
      if (connector.status === 'revoked') {
        throw new AppError('conflict', 409, 'Cannot issue token for revoked connector.');
      }

      const { token, tokenId, expiresAt, previousTokenExpiresAt } = await this.rotateConnectorToken(
        tx,
        connector,
        companyId,
        connectorId,
        gracePeriodHours,
      );

      await this.audit.record(
        tx,
        actor,
        changed(MODULE, `Connector ${connectorId}`, { tokenId: connector.tokenId }, { tokenId }, 'Connector token issued (30d expiry)'),
      );

      return {
        token,
        expiresAt: expiresAt.toISOString(),
        previousTokenExpiresAt: previousTokenExpiresAt?.toISOString() ?? null,
      };
    });
  }

  // Issues or rotates an auto-managed V2 token for the legacy connector loop so one connector process handles all companies.
  async issueAutoV2Token(companyId: string) {
    const connectorId = 'tally-v2-auto';
    return await this.db.transaction(async (tx) => {
      const [company] = await tx.select({ id: companies.id, enabled: companies.enabled }).from(companies).where(eq(companies.id, companyId));
      if (!company?.enabled) throw notFound('Company');

      let [connector] = await tx
        .select()
        .from(connectors)
        .where(and(eq(connectors.companyId, companyId), eq(connectors.connectorId, connectorId)))
        .for('update');

      if (!connector) {
        const [inserted] = await tx
          .insert(connectors)
          .values({ companyId, connectorId, name: 'Auto Multi-Company Connector', status: 'active' })
          .returning();
        connector = inserted!;
      } else if (connector.status === 'revoked') {
        throw new AppError('conflict', 409, 'Auto connector is revoked for this company.');
      }

      const { token, expiresAt } = await this.rotateConnectorToken(tx, connector, companyId, connectorId, 48);
      return { token, expiresAt: expiresAt.toISOString() };
    });
  }

  async listConnectors(actor: AuthUser, companyId: string) {
    if (actor.role !== 'admin') {
      throw new AppError('forbidden', 403, 'Only admins can view connectors.');
    }
    const rows = await this.db
      .select()
      .from(connectors)
      .where(eq(connectors.companyId, companyId));

    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 3600 * 1000;

    return rows.map((r) => {
      const msUntilExpiry = r.expiresAt ? r.expiresAt.getTime() - now : null;
      const isExpiringSoon = msUntilExpiry !== null && msUntilExpiry > 0 && msUntilExpiry <= sevenDaysMs;
      const isExpired = msUntilExpiry !== null && msUntilExpiry <= 0;

      let expiryWarning: string | null = null;
      if (isExpiringSoon) {
        expiryWarning = `Token expires on ${r.expiresAt!.toISOString()} (within 7 days). Please rotate token.`;
      } else if (isExpired) {
        expiryWarning = 'Token has expired.';
      }

      return {
        id: r.id,
        companyId: r.companyId,
        connectorId: r.connectorId,
        name: r.name,
        status: r.status,
        issuedAt: r.issuedAt?.toISOString() ?? null,
        expiresAt: r.expiresAt?.toISOString() ?? null,
        lastSeenAt: r.lastSeenAt?.toISOString() ?? null,
        isExpiringSoon,
        isExpired,
        expiryWarning,
      };
    });
  }

  async revokeConnector(actor: AuthUser, companyId: string, connectorId: string) {
    if (actor.role !== 'admin') {
      throw new AppError('forbidden', 403, 'Only admins can revoke connectors.');
    }
    return await this.db.transaction(async (tx) => {
      const [connector] = await tx
        .select()
        .from(connectors)
        .where(and(eq(connectors.companyId, companyId), eq(connectors.connectorId, connectorId)))
        .for('update');
      if (!connector) {
        throw notFound('Connector');
      }

      await tx
        .update(connectors)
        .set({
          status: 'revoked',
          revokedAt: new Date(),
          revokedBy: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(connectors.id, connector.id));

      await this.audit.record(
        tx,
        actor,
        changed(MODULE, `Connector ${connectorId}`, { status: connector.status }, { status: 'revoked' }, 'Connector revoked'),
      );

      return { success: true };
    });
  }
}
