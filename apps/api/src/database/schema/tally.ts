import type { TallyErrorKind } from '@cz/domain';
import { sql } from 'drizzle-orm';
import { type AnyPgColumn, bigint, boolean, check, index, integer, jsonb, numeric, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';
import { tallyRunStatus } from './enums.js';
import { users } from './identity.js';
import { orders } from './ordering.js';

// One row for the connector: where it finds Tally, how often it syncs, and a hash of the key it signs in with; per-company state lives on companies.
export const tallySettings = app.table(
  'tally_settings',
  {
    id: integer('id').primaryKey().default(1),
    url: text('url').notNull().default('http://localhost:9000'),
    syncUser: text('sync_user').notNull().default('sync_bot'),
    autoSync: boolean('auto_sync').notNull().default(true),
    intervalMinutes: integer('interval_minutes').notNull().default(30),
    keyHash: text('key_hash'),
    keyHint: text('key_hint').notNull().default(''),
    keyIssuedAt: timestamp('key_issued_at', { withTimezone: true }),
    seenAt: timestamp('seen_at', { withTimezone: true }),
    connectorVersion: text('connector_version').notNull().default(''),
    tallyReachable: boolean('tally_reachable').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [check('tally_settings_single_row', sql`${t.id} = 1`), apiAccess()],
);

export type TallyDirection = 'pull' | 'push';

export const tallyRuns = app.table(
  'tally_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    // A pull reads Tally's books into the platform; a push writes the platform's outbox into Tally.
    direction: text('direction').$type<TallyDirection>().notNull().default('pull'),
    type: text('type').notNull(),
    trigger: text('trigger').$type<'auto' | 'manual'>().notNull(),
    status: tallyRunStatus('status').notNull().default('Running'),
    step: text('step').notNull().default(''),
    pct: integer('pct').notNull().default(0),
    records: integer('records').notNull().default(0),
    // Invoices pulled in this run, for the "N invoices pulled" result.
    invoices: integer('invoices').notNull().default(0),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    error: text('error').notNull().default(''),
  },
  (t) => [
    index('tally_runs_started_idx').on(t.startedAt),
    index('tally_runs_company_idx').on(t.companyId, t.startedAt),
    apiAccess(),
  ],
);

export const tallyErrors = app.table(
  'tally_errors',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    // Null for connector-level failures that belong to no company.
    companyId: uuid('company_id').references(() => companies.id, { onDelete: 'restrict' }),
    direction: text('direction').$type<TallyDirection>().notNull().default('pull'),
    runId: uuid('run_id').references(() => tallyRuns.id, { onDelete: 'set null' }),
    // The outbox row a push failure came from, so Retry can queue that exact row again.
    outboxId: uuid('outbox_id').references(() => tallyOutbox.id, { onDelete: 'set null' }),
    kind: text('kind').$type<TallyErrorKind>().notNull(),
    ref: text('ref').notNull(),
    message: text('message').notNull(),
    // The voucher as Tally sent it, processed again on Retry.
    payload: jsonb('payload'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolvedById: uuid('resolved_by_id').references(() => users.id, { onDelete: 'set null' }),
    resolution: text('resolution').notNull().default(''),
  },
  (t) => [index('tally_errors_at_idx').on(t.at), index('tally_errors_company_idx').on(t.companyId, t.at), apiAccess()],
);

export type TallyOutboxKind = 'ledger' | 'stock_group' | 'stock_category' | 'stock_item' | 'sales_order' | 'delivery_note' | 'receipt';
export type TallyOutboxStatus = 'pending' | 'picked' | 'done' | 'failed' | 'syncing' | 'synced' | 'needs_review';
export type TallyOutboxEventType = 'create' | 'alter' | 'cancel' | 'verify_manual';
export type TallyOutboxErrorCode = 'LOCKED_PERIOD' | 'LEDGER_MISSING' | 'ITEM_MISSING' | 'DUPLICATE_NUMBER' | 'UNKNOWN';

// Platform changes waiting to be written into Tally, queued in the same transaction as the change itself.
export const tallyOutbox = app.table(
  'tally_outbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    kind: text('kind').$type<TallyOutboxKind>().notNull(),
    // The customer, category, product or order the row is about.
    refId: uuid('ref_id').notNull(),
    action: text('action').$type<'upsert' | 'delete' | 'create' | 'cancel'>().notNull(),
    payload: jsonb('payload').notNull(),
    status: text('status').$type<TallyOutboxStatus>().notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    pickedAt: timestamp('picked_at', { withTimezone: true }),
    runId: uuid('run_id').references(() => tallyRuns.id, { onDelete: 'set null' }),
    doneAt: timestamp('done_at', { withTimezone: true }),
    result: text('result').notNull().default(''),
    // Offline sync and sequential outbox enhancements
    orderId: uuid('order_id').references((): AnyPgColumn => orders.id, { onDelete: 'restrict' }),
    eventSeq: integer('event_seq').notNull().default(1),
    eventType: text('event_type').$type<TallyOutboxEventType>().notNull().default('create'),
    tallyGuid: text('tally_guid').notNull().default(''),
    tallyAlterid: bigint('tally_alterid', { mode: 'number' }),
    claimedBy: text('claimed_by'),
    claimedUntil: timestamp('claimed_until', { withTimezone: true }),
    nextRetryAt: timestamp('next_retry_at', { withTimezone: true }).notNull().defaultNow(),
    retryCount: integer('retry_count').notNull().default(0),
    errorCode: text('error_code').$type<TallyOutboxErrorCode>(),
    errorMessage: text('error_message'),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    syncedAt: timestamp('synced_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    // Edits made before the connector picks a row up fold into it instead of queueing again (for non-order masters).
    uniqueIndex('tally_outbox_pending_key')
      .on(t.companyId, t.kind, t.refId)
      .where(sql`${t.status} = 'pending' and ${t.orderId} is null`),
    uniqueIndex('tally_outbox_order_seq_idx').on(t.orderId, t.eventSeq).where(sql`${t.orderId} is not null`),
    index('tally_outbox_pick_idx').on(t.companyId, t.status, t.createdAt),
    index('tally_outbox_claimable_idx')
      .on(t.companyId, t.nextRetryAt, t.eventSeq)
      .where(sql`${t.status} = 'pending'`),
    apiAccess(),
  ],
);

// Sundry Debtors read from Tally that match no platform customer, kept for the office to link or promote.
export const tallyParties = app.table(
  'tally_parties',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    tallyGuid: text('tally_guid').notNull(),
    name: text('name').notNull(),
    // Tally's own ledger group for this party, kept so an imported customer arrives with its group.
    tallyLedgerGroup: text('tally_ledger_group').notNull().default(''),
    gstin: text('gstin').notNull().default(''),
    mailingName: text('mailing_name').notNull().default(''),
    address: text('address').notNull().default(''),
    state: text('state').notNull().default(''),
    pin: text('pin').notNull().default(''),
    contact: text('contact').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    email: text('email').notNull().default(''),
    // The party's own Delivery Place and Transport Name from its ledger's Mailing Details.
    deliveryPlace: text('delivery_place').notNull().default(''),
    transportName: text('transport_name').notNull().default(''),
    // Every Mailing Details field Tally returned, by tag name, so a field spelled differently by another build is readable
    // without waiting for a connector release.
    mailingDetails: jsonb('mailing_details').$type<Record<string, string>>().notNull().default({}),
    tallyAlterId: integer('tally_alter_id').notNull().default(0),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull().defaultNow(),
    // Set once the office links the party to a customer; the row then stays only as history.
    customerId: uuid('customer_id'),
  },
  (t) => [uniqueIndex('tally_parties_guid_key').on(t.companyId, t.tallyGuid), apiAccess()],
);

// "Sync now" waits here until the connector's next check-in picks it up.
export const tallyCommands = app.table(
  'tally_commands',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    requestedById: uuid('requested_by_id').references(() => users.id, { onDelete: 'set null' }),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
    pickedAt: timestamp('picked_at', { withTimezone: true }),
    runId: uuid('run_id').references(() => tallyRuns.id, { onDelete: 'set null' }),
  },
  () => [apiAccess()],
);

// Dedicated persistence for vouchers observed missing in Tally syncs.
// Replaces transient in-memory observation so multi-instance/serverless deployments survive restarts
// without polluting tally_errors (Needs-Attention) or marking runs as Partial.
export const tallyMissingVouchers = app.table(
  'tally_missing_vouchers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<'sales_order' | 'sales'>().notNull(),
    guid: text('guid').notNull(),
    ref: text('ref').notNull(),
    orderId: uuid('order_id'),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    syncCount: integer('sync_count').notNull().default(1),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolution: text('resolution'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('tally_missing_vouchers_active_idx').on(t.companyId, t.kind, t.guid).where(sql`${t.resolvedAt} is null`),
    apiAccess(),
  ],
);

// Master Cache: Tally Ledgers, Items, Tax Ledgers, UOMs
export const masterCache = app.table(
  'master_cache',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    kind: text('kind').$type<'ledger' | 'item' | 'unit' | 'tax'>().notNull(),
    tallyGuid: text('tally_guid').notNull(),
    name: text('name').notNull(),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    tallyAlterid: bigint('tally_alterid', { mode: 'number' }).notNull().default(sql`0`),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('master_cache_company_kind_guid_idx').on(t.companyId, t.kind, t.tallyGuid),
    index('master_cache_lookup_idx').on(t.companyId, t.kind, t.name),
    apiAccess(),
  ],
);

// Nightly Reconciliation Runs
export const reconciliationRuns = app.table(
  'reconciliation_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    voucherType: text('voucher_type').notNull().default('App Sales Order'),
    appCount: integer('app_count').notNull(),
    tallyCount: integer('tally_count').notNull(),
    appTotalAmount: numeric('app_total_amount', { precision: 16, scale: 2, mode: 'number' }).notNull(),
    tallyTotalAmount: numeric('tally_total_amount', { precision: 16, scale: 2, mode: 'number' }).notNull(),
    maxTallyAlterid: bigint('max_tally_alterid', { mode: 'number' }).notNull(),
    discrepancies: jsonb('discrepancies').$type<unknown[]>().notNull().default([]),
    status: text('status').$type<'matched' | 'discrepancy_detected'>().notNull(),
    ranAt: timestamp('ran_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('reconciliation_runs_company_idx').on(t.companyId, t.ranAt),
    apiAccess(),
  ],
);

// Registered Connector instances and token revocation/rotation
export const connectors = app.table(
  'connectors',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    connectorId: text('connector_id').notNull(),
    name: text('name').notNull(),
    status: text('status').$type<'active' | 'revoked'>().notNull().default('active'),
    tokenId: text('token_id'),
    issuedAt: timestamp('issued_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    previousTokenId: text('previous_token_id'),
    previousTokenExpiresAt: timestamp('previous_token_expires_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: uuid('revoked_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_connectors_company_connector_idx').on(t.companyId, t.connectorId),
    index('idx_connectors_company_status').on(t.companyId, t.status),
    apiAccess(),
  ],
);
