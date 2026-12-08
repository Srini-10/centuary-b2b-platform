import type { TallyLedgerRow, TallySalesOrderLine } from '@cz/contracts';
import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, numeric, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export interface TallyInvoiceSnapshot {
  voucherType?: string;
  orderDate?: string;
  deliveryNote?: string;
  deliveryNoteDate?: string;
  dispatchDocNo?: string;
  baleNo?: string;
  eWayBillNo?: string;
  agentName?: string;
  paymentTerms?: string;
  irn?: string;
  ackNo?: string;
  ackDate?: string;
  qrCode?: string;
  buyerName?: string;
  buyerAddress?: string;
  buyerState?: string;
  gstin?: string;
  roundOff?: number;
  narration?: string;
  ledgerRows?: TallyLedgerRow[];
  lines?: TallySalesOrderLine[];
}
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';
import { invoiceSource, payMethod, payMode, payStatus } from './enums.js';
import { packingSlips } from './fulfilment.js';
import { users } from './identity.js';
import { orders } from './ordering.js';
import { customers } from './parties.js';

// Office copies carry an internal COPY- reference; only Tally numbers the real GST invoices.
export const invoiceCopySeq = app.sequence('invoice_copy_seq', { startWith: 1 });

const money = (name: string) => numeric(name, { precision: 16, scale: 2, mode: 'number' });
const percent = (name: string) => numeric(name, { precision: 5, scale: 2, mode: 'number' });

export const invoices = app.table(
  'invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    source: invoiceSource('source').notNull(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    // Tally's own invoice number, unique within its company; office copies have none.
    number: text('number'),
    copyNumber: integer('copy_number').unique(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'restrict' }),
    // An office copy is priced from one packing slip; a Tally invoice from every completed slip of its order.
    slipId: uuid('slip_id').references(() => packingSlips.id, { onDelete: 'set null' }),
    date: timestamp('date', { withTimezone: true }).notNull(),
    subtotal: money('subtotal').notNull(),
    discountPct: percent('discount_pct').notNull(),
    discount: money('discount').notNull(),
    proformaPct: percent('proforma_pct').notNull().default(0),
    proformaDiscount: money('proforma_discount').notNull().default(0),
    taxable: money('taxable').notNull(),
    cgst: money('cgst').notNull(),
    sgst: money('sgst').notNull(),
    igst: money('igst').notNull().default(0),
    total: money('total').notNull(),
    paid: money('paid').notNull().default(0),
    payStatus: payStatus('pay_status').notNull().default('Pending Payment'),
    payMode: payMode('pay_mode').notNull().default('Normal'),
    transport: text('transport').notNull().default(''),
    bookedTo: text('booked_to').notNull().default(''),
    lr: text('lr').notNull().default(''),
    // A manual correction survives later slip changes; a changed slip flags the invoice for review instead.
    note: text('note').notNull().default(''),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    editedById: uuid('edited_by_id').references(() => users.id, { onDelete: 'set null' }),
    needsReview: boolean('needs_review').notNull().default(false),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    tallyVoucherGuid: text('tally_voucher_guid').unique(),
    tallySnapshot: jsonb('tally_snapshot').$type<TallyInvoiceSnapshot | null>(),
    // The invoice PDF the office uploaded while Tally was out of reach.
    pdfPath: text('pdf_path'),
    version: integer('version').notNull().default(1),
    ...timestamps,
  },
  (t) => [
    index('invoices_customer_idx').on(t.customerId, t.date),
    index('invoices_order_idx').on(t.orderId),
    index('invoices_company_idx').on(t.companyId, t.date),
    uniqueIndex('invoices_number_key').on(t.companyId, t.number),
    uniqueIndex('invoices_copy_per_slip_key').on(t.slipId).where(sql`source = 'app'`),
    apiAccess(),
  ],
);

export const payments = app.table(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoices.id, { onDelete: 'cascade' }),
    method: payMethod('method').notNull(),
    ref: text('ref').notNull(),
    amount: money('amount').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    notes: text('notes').notNull().default(''),
    recordedById: uuid('recorded_by_id').references(() => users.id, { onDelete: 'set null' }),
    // A Tally receipt can settle several invoices; each share is one payment.
    tallyVoucherGuid: text('tally_voucher_guid'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('payments_invoice_idx').on(t.invoiceId, t.receivedAt),
    uniqueIndex('payments_tally_share_key').on(t.tallyVoucherGuid, t.invoiceId),
    apiAccess(),
  ],
);

// Tally Vch Type = PROFORMA (Optional vouchers) mirrored verbatim from Tally.
export const tallyProformas = app.table(
  'tally_proformas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'restrict' }),
    tallyVoucherGuid: text('tally_voucher_guid').notNull().unique(),
    number: text('number').notNull(),
    date: timestamp('date', { withTimezone: true }).notNull(),
    orderRef: text('order_ref').notNull().default(''),
    party: text('party').notNull().default(''),
    gstin: text('gstin').notNull().default(''),
    subtotal: money('subtotal').notNull(),
    discount: money('discount').notNull().default(0),
    taxable: money('taxable').notNull(),
    cgst: money('cgst').notNull().default(0),
    sgst: money('sgst').notNull().default(0),
    igst: money('igst').notNull().default(0),
    total: money('total').notNull(),
    transport: text('transport').notNull().default(''),
    bookedTo: text('booked_to').notNull().default(''),
    lr: text('lr').notNull().default(''),
    cancelled: boolean('cancelled').notNull().default(false),
    snapshot: jsonb('snapshot').$type<TallyInvoiceSnapshot>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    index('tally_proformas_company_date_idx').on(t.companyId, t.date),
    index('tally_proformas_order_idx').on(t.orderId),
    apiAccess(),
  ],
);
