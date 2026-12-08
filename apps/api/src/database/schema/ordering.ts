import { type AppliedOffer } from '@cz/domain';
import { sql } from 'drizzle-orm';
import { boolean, date, index, integer, jsonb, numeric, primaryKey, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { products } from './catalog.js';
import { companies } from './companies.js';
import { devices } from './devices.js';
import { deliveryMode, lineStatus, orderStatus, payMethod, payMode } from './enums.js';
import { proformaOffers } from './finance.js';
import { packingSlips } from './fulfilment.js';
import { salespersons, users } from './identity.js';
import { agents, customers } from './parties.js';

// Requests and orders are numbered in their own series: a request takes the next REQ when it is placed, an order takes
// the next ORD when the office approves it, so a request that is rejected never burns an order number.
export const orderSeq = app.sequence('order_seq', { startWith: 1001 });

const money = (name: string) => numeric(name, { precision: 16, scale: 2, mode: 'number' });
const measure = (name: string) => numeric(name, { precision: 12, scale: 2, mode: 'number' });
const percent = (name: string) => numeric(name, { precision: 5, scale: 2, mode: 'number' });
// Events written in one transaction still get increasing times.
const eventTime = (name: string) => timestamp(name, { withTimezone: true }).notNull().default(sql`clock_timestamp()`);

export const orders = app.table(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // The request's number (`REQ-…`), handed out when the cart is placed.
    number: integer('number').notNull(),
    // The order's number (`ORD-…`), handed out when the request is approved; null until then, so it follows Tally's own
    // Sales Order sequence instead of counting requests that were never approved.
    orderNumber: integer('order_number'),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'restrict' }),
    agentId: uuid('agent_id').references(() => agents.id, { onDelete: 'restrict' }),
    // The party's GSTIN and phone exactly as Tally held them when the order was approved. Tally may correct the master
    // afterwards; the order keeps what it was actually booked on.
    bookedGstNo: text('booked_gst_no').notNull().default(''),
    bookedMobile: text('booked_mobile').notNull().default(''),
    status: orderStatus('status').notNull().default('Pending Approval'),
    version: integer('version').notNull().default(1),
    // When the customer or agency submitted the request. It never changes, so a request's own history stays readable
    // whatever the office does with it afterwards.
    placedAt: timestamp('placed_at', { withTimezone: true }).notNull().defaultNow(),
    // The official order date: the moment the office approved the request and the order came into being. Null while the
    // request still waits, and written once — edits, re-approvals and Tally synchronisation leave it alone.
    orderedAt: timestamp('ordered_at', { withTimezone: true }),
    placedBy: text('placed_by').notNull(),
    placedByUserId: uuid('placed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    salespersonId: uuid('salesperson_id').references(() => salespersons.id, { onDelete: 'restrict' }),
    payMode: payMode('pay_mode').notNull().default('Normal'),
    proformaOfferId: uuid('proforma_offer_id').references(() => proformaOffers.id, { onDelete: 'restrict' }),
    proformaLabel: text('proforma_label'),
    proformaPct: percent('proforma_pct').notNull().default(0),
    discountOfferId: uuid('discount_offer_id').references(() => proformaOffers.id, { onDelete: 'restrict' }),
    discountLabel: text('discount_label'),
    appliedOffers: jsonb('applied_offers').$type<AppliedOffer[]>().notNull().default([]),
    partial: boolean('partial').notNull().default(false),
    rejectReason: text('reject_reason').notNull().default(''),
    holdReason: text('hold_reason').notNull().default(''),
    deliveryMode: deliveryMode('delivery_mode').notNull().default('Ready Delivery'),
    deliveryDate: date('delivery_date'),
    expectedDelivery: date('expected_delivery'),
    transport: text('transport').notNull().default(''),
    // Typed on the order; blank means Tally gets the party's own address.
    deliveryPlace: text('delivery_place').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    cutLength: measure('cut_length'),
    tags: text('tags').array().notNull().default(sql`'{}'::text[]`),
    lr: text('lr').notNull().default(''),
    // A proforma is raised against one packing slip; the advance it asks for is recorded here when it arrives.
    proformaSlipId: uuid('proforma_slip_id').references((): AnyPgColumn => packingSlips.id, { onDelete: 'set null' }),
    advanceMethod: payMethod('advance_method'),
    advanceRef: text('advance_ref').notNull().default(''),
    advanceAmount: money('advance_amount'),
    advanceAt: timestamp('advance_at', { withTimezone: true }),
    advanceNotes: text('advance_notes').notNull().default(''),
    // Set while the customer edits the order in their cart; it keeps its number and leaves the approval queue.
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    // The Sales Order the connector raised in Tally for this order once it was approved.
    tallySoGuid: text('tally_so_guid'),
    tallySoNumber: text('tally_so_number'),
    tallySoMasterId: integer('tally_so_master_id'),
    tallySoAlterId: integer('tally_so_alter_id'),
    tallySoSyncedAt: timestamp('tally_so_synced_at', { withTimezone: true }),
    // The Order No. exactly as Tally holds it (3/24-25). A mill restarts that number each year, so the plain number alone cannot tell
    // this year's order 3 from last year's; an invoice is matched on this reference first.
    tallySoRef: text('tally_so_ref'),
    // The narration Tally holds for the Sales Order; the office may have rewritten it there.
    tallySoNarration: text('tally_so_narration').notNull().default(''),
    // Offline voucher numbering & client clock skew verification
    voucherNo: text('voucher_no'),
    deviceId: uuid('device_id').references(() => devices.id, { onDelete: 'restrict' }),
    deviceCode: text('device_code'),
    fy: text('fy'),
    counter: integer('counter'),
    deviceCreatedAt: timestamp('device_created_at', { withTimezone: true }),
    deviceSentAt: timestamp('device_sent_at', { withTimezone: true }),
    serverReceivedAt: timestamp('server_received_at', { withTimezone: true }).notNull().defaultNow(),
    correctedCreatedAt: timestamp('corrected_created_at', { withTimezone: true }),
    clockSkewFlag: boolean('clock_skew_flag').notNull().default(false),
    syncStatus: text('sync_status').$type<'pending' | 'syncing' | 'synced' | 'failed' | 'needs_review'>().notNull().default('pending'),
    subtotal: money('subtotal').notNull(),
    discountPct: percent('discount_pct').notNull(),
    discount: money('discount').notNull(),
    proformaDiscount: money('proforma_discount').notNull(),
    taxable: money('taxable').notNull(),
    cgst: money('cgst').notNull(),
    sgst: money('sgst').notNull(),
    igst: money('igst').notNull().default(0),
    total: money('total').notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('orders_company_number_idx').on(t.companyId, t.number),
    uniqueIndex('orders_company_order_number_idx').on(t.companyId, t.orderNumber).where(sql`${t.orderNumber} is not null`),
    uniqueIndex('orders_company_voucher_no_idx').on(t.companyId, t.voucherNo).where(sql`${t.voucherNo} is not null`),
    uniqueIndex('orders_device_fy_counter_idx').on(t.deviceId, t.fy, t.counter).where(sql`${t.counter} is not null`),
    index('orders_company_sync_status_idx').on(t.companyId, t.syncStatus, t.createdAt),
    index('orders_tally_ref_idx').on(t.companyId, t.tallySoRef),
    index('orders_status_idx').on(t.status, t.placedAt),
    index('orders_customer_idx').on(t.customerId, t.placedAt),
    index('orders_agent_idx').on(t.agentId, t.placedAt),
    index('orders_company_idx').on(t.companyId, t.placedAt),
    index('orders_company_ordered_idx').on(t.companyId, t.orderedAt),
    apiAccess(),
  ],
);

export const orderItems = app.table(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    color: text('color'),
    size: text('size'),
    gsm: integer('gsm'),
    qty: measure('qty').notNull(),
    price: numeric('price', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    // The rate the line was priced at, so a later catalogue change never restates the order.
    gstRate: percent('gst_rate').notNull(),
    tan: measure('tan'),
    cutPiece: measure('cut_piece'),
    cutLen: measure('cut_len'),
    lineStatus: lineStatus('line_status').notNull().default('approved'),
    rejectReason: text('reject_reason').notNull().default(''),
  },
  (t) => [uniqueIndex('order_items_position_key').on(t.orderId, t.position), index('order_items_product_idx').on(t.productId), apiAccess()],
);

export const orderEvents = app.table(
  'order_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    at: eventTime('at'),
    state: orderStatus('state').notNull(),
    note: text('note').notNull().default(''),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [index('order_events_order_idx').on(t.orderId, t.at), apiAccess()],
);

// A retried "place order" with the same Idempotency-Key returns the order it already created.
export const orderIdempotency = app.table(
  'order_idempotency',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    // A customer's cart spanning several companies places one order per company; the extra ones are kept for the replay.
    alsoOrderIds: uuid('also_order_ids').array().notNull().default(sql`'{}'::uuid[]`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] }), apiAccess()],
);

// One cart per app user; the agent's cart also names the customer it is for.
export const carts = app.table(
  'carts',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    payMode: payMode('pay_mode').notNull().default('Normal'),
    deliveryMode: deliveryMode('delivery_mode').notNull().default('Ready Delivery'),
    deliveryDate: date('delivery_date'),
    transport: text('transport').notNull().default(''),
    deliveryPlace: text('delivery_place').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    editingOrderId: uuid('editing_order_id').references(() => orders.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  () => [apiAccess()],
);

export const cartItems = app.table(
  'cart_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => carts.userId, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    // The product's company, so an agent's cart shows only the company they are working in.
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    color: text('color'),
    size: text('size'),
    gsm: integer('gsm'),
    qty: measure('qty').notNull(),
    tan: measure('tan'),
    cutPiece: measure('cut_piece'),
    cutLen: measure('cut_len'),
    createdAt: eventTime('created_at'),
  },
  (t) => [index('cart_items_user_idx').on(t.userId, t.companyId, t.createdAt), apiAccess()],
);
