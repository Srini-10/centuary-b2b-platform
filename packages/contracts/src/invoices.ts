import { INVOICE_SOURCES, PAY_METHODS } from '@cz/domain';
import { z } from 'zod';
import { idListSchema, nullableDateTime, nullableId, nullableText, orderStatusSchema, pageOf, pageQuerySchema, payModeSchema, payStatusSchema, requiredText, sellerSchema } from './common.js';

export const payMethodSchema = z.enum(PAY_METHODS).meta({ id: 'PayMethod' });
export const invoiceSourceSchema = z.enum(INVOICE_SOURCES).meta({ id: 'InvoiceSource' });

// The countdown shown against an unpaid invoice; null once it is settled or while reminders are off.
export const reminderSchema = z
  .object({
    days: z.number().int(),
    left: z.number().int(),
    tone: z.enum(['overdue', 'urgent', 'soon', 'ok']),
    text: z.string(),
    dueAt: z.iso.datetime(),
    amount: z.number(),
  })
  .meta({ id: 'Reminder' });
export type ReminderView = z.infer<typeof reminderSchema>;

export const invoiceRowSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  date: z.iso.datetime(),
  customerId: z.uuid(),
  business: z.string(),
  orderId: z.uuid(),
  orderRef: z.string(),
  total: z.number(),
  paid: z.number(),
  payStatus: payStatusSchema,
  payMode: payModeSchema,
  reminder: reminderSchema.nullable(),
});
export type InvoiceRow = z.infer<typeof invoiceRowSchema>;

export const invoicePageSchema = pageOf(invoiceRowSchema).extend({ officeCopies: z.number().int(), remindersOn: z.boolean() });
export type InvoicePage = z.infer<typeof invoicePageSchema>;

const invoiceFilters = {
  q: z.string().trim().max(100).optional(),
  customerId: z.uuid().optional(),
  agentIds: idListSchema.optional(),
  payStatus: payStatusSchema.optional(),
  payMode: payModeSchema.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
};
export const invoiceQuerySchema = pageQuerySchema.extend(invoiceFilters);
export type InvoiceQuery = z.infer<typeof invoiceQuerySchema>;

export const invoicePartSchema = z.object({ lNo: z.string(), pieces: z.string(), metres: z.number() }).meta({ id: 'InvoicePart' });
// One goods line of the pad; pieces is a count or "—" when the slip didn't record it.
export const invoiceLineSchema = z
  .object({
    lNo: z.string(),
    orderNo: z.string(),
    desc: z.string(),
    bale: z.string(),
    pieces: z.string(),
    metres: z.number(),
    rate: z.number(),
    amount: z.number(),
    gstRate: z.number().optional(),
    hsn: z.string().optional(),
    parts: z.array(invoicePartSchema),
  })
  .meta({ id: 'InvoiceLine' });

export const tallyLedgerRowSchema = z
  .object({
    label: z.string().max(120),
    pct: z.number().optional().default(0),
    amount: z.number(),
    kind: z.enum(['discount', 'charge', 'tax', 'roundOff']),
  })
  .meta({ id: 'TallyLedgerRow' });
export type TallyLedgerRow = z.infer<typeof tallyLedgerRowSchema>;

export const tallyMirrorMetaSchema = z
  .object({
    voucherType: z.string().max(60).optional(),
    irn: nullableText().optional(),
    ackNo: nullableText().optional(),
    ackDate: nullableText().optional(),
    qrCode: nullableText().optional(),
    eWayBillNo: nullableText().optional(),
    dispatchDocNo: nullableText().optional(),
    paymentTerms: nullableText().optional(),
    roundOff: z.number().optional(),
    ledgerRows: z.array(tallyLedgerRowSchema).optional(),
  })
  .meta({ id: 'TallyMirrorMeta' });
export type TallyMirrorMeta = z.infer<typeof tallyMirrorMetaSchema>;

export const invoiceFiguresSchema = z
  .object({
    goods: z.number(),
    discountPct: z.number(),
    discount: z.number(),
    proformaPct: z.number(),
    proformaDiscount: z.number(),
    taxable: z.number(),
    cgst: z.number(),
    sgst: z.number(),
    igst: z.number().default(0),
    roundOff: z.number().optional(),
    total: z.number(),
    ledgerRows: z.array(tallyLedgerRowSchema).optional(),
    offers: z
      .array(z.object({ id: z.string().optional(), label: z.string(), pct: z.number(), type: z.enum(['proforma', 'volume', 'general']) }))
      .optional(),
  })
  .meta({ id: 'InvoiceFigures' });

export const paymentSchema = z
  .object({ id: z.uuid(), method: payMethodSchema, ref: z.string(), amount: z.number(), receivedAt: z.iso.datetime(), notes: z.string() })
  .meta({ id: 'Payment' });
export type PaymentView = z.infer<typeof paymentSchema>;

export const invoiceDetailSchema = z.object({
  id: z.uuid(),
  source: invoiceSourceSchema,
  ref: z.string(),
  // Tally's number; an office copy leaves the pad's number boxes blank.
  number: nullableText(),
  date: z.iso.datetime(),
  version: z.number().int(),
  payStatus: payStatusSchema,
  payMode: payModeSchema,
  order: z.object({
    id: z.uuid(),
    ref: z.string(),
    date: nullableDateTime().optional(),
    deliveryNote: nullableText().optional(),
    deliveryNoteDate: nullableText().optional(),
    baleNo: nullableText().optional(),
  }),
  slipRef: nullableText(),
  irn: nullableText().optional(),
  ackNo: nullableText().optional(),
  ackDate: nullableText().optional(),
  qrCode: nullableText().optional(),
  eWayBillNo: nullableText().optional(),
  dispatchDocNo: nullableText().optional(),
  paymentTerms: nullableText().optional(),
  customer: z.object({ id: z.uuid(), business: z.string(), address: z.string(), gstNo: nullableText(), city: z.string(), agentName: nullableText() }),
  fromPacking: z.boolean(),
  // The letterhead of the company the invoice was booked in.
  seller: sellerSchema,
  lines: z.array(invoiceLineSchema),
  figures: invoiceFiguresSchema,
  // What the invoice was first raised at, shown as the ordered value when packing changed it.
  asOrdered: z.number(),
  paid: z.number(),
  head: z.object({ transport: z.string(), bookedTo: z.string(), lr: z.string() }),
  // The order's fulfilment details and discounts: the text Tally carries as the Sales Order narration, printed under the totals.
  narration: z.string(),
  edited: z.object({ at: z.iso.datetime(), by: nullableText(), note: z.string() }).nullable(),
  needsReview: z.boolean(),
  // The restated figures an edited invoice would take, offered when its packing slip changed.
  restated: invoiceFiguresSchema.nullable(),
  payments: z.array(paymentSchema),
  reminder: reminderSchema.nullable(),
  hasProforma: z.boolean().optional(),
  defaultSlipId: nullableId().optional(),
});
export type InvoiceDetail = z.infer<typeof invoiceDetailSchema>;

export const invoiceHeadInputSchema = z.object({
  transport: z.string().trim().max(80),
  bookedTo: z.string().trim().max(80),
  lr: z.string().trim().max(40),
});
export type InvoiceHeadInput = z.infer<typeof invoiceHeadInputSchema>;

const amount = (message: string) => z.number().min(0, message).max(1_000_000_000);
export const invoiceEditInputSchema = z.object({
  version: z.number().int(),
  cgst: amount('Enter CGST of ₹0 or more'),
  sgst: amount('Enter SGST of ₹0 or more'),
  total: z.number().gt(0, 'Enter a total above ₹0').max(1_000_000_000),
  note: z.string().trim().max(300),
});
export type InvoiceEditInput = z.infer<typeof invoiceEditInputSchema>;

export const invoiceVersionSchema = z.object({ version: z.number().int() });
export type InvoiceVersion = z.infer<typeof invoiceVersionSchema>;

// Carries the version the screen showed, so a double submit can't record the same receipt twice.
export const paymentInputSchema = invoiceVersionSchema.extend({
  method: payMethodSchema,
  ref: requiredText('Reference number is required', 80),
  amount: z.number().gt(0, 'Enter an amount above ₹0').max(1_000_000_000),
  notes: z.string().trim().max(300),
});
export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const paymentQueueRowSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  business: z.string(),
  payMode: payModeSchema,
  total: z.number(),
  paid: z.number(),
  payStatus: payStatusSchema,
  version: z.number().int(),
  reminder: reminderSchema.nullable(),
});
export type PaymentQueueRow = z.infer<typeof paymentQueueRowSchema>;

export const paymentRecordSchema = z.object({
  id: z.uuid(),
  invoiceId: z.uuid(),
  invoiceNumber: z.string(),
  business: z.string(),
  agentName: nullableText(),
  method: payMethodSchema,
  ref: z.string(),
  amount: z.number(),
  receivedAt: z.iso.datetime(),
  notes: z.string().optional(),
  fromTally: z.boolean().optional(),
  payStatus: payStatusSchema,
});
export type PaymentRecord = z.infer<typeof paymentRecordSchema>;

export const paymentsOverviewSchema = z.object({
  outstanding: z.number(),
  settledThisQuarter: z.number().int(),
  queue: z.array(paymentQueueRowSchema),
  settled: z.array(paymentQueueRowSchema),
  records: z.array(paymentRecordSchema),
  invoices: z.array(z.object({ id: z.uuid(), number: z.string(), business: z.string() })),
});
export type PaymentsOverview = z.infer<typeof paymentsOverviewSchema>;

export const paymentsQuerySchema = z.object({ ...invoiceFilters, invoiceId: z.uuid().optional() });
export type PaymentsQuery = z.infer<typeof paymentsQuerySchema>;

export const proformaRowSchema = z
  .object({
    id: z.uuid().optional(),
    source: z.enum(['tally', 'slip']).optional(),
    tallyNumber: nullableText().optional(),
    orderId: nullableId(),
    orderRef: z.string(),
    slipId: nullableId(),
    slipRef: z.string(),
    date: z.iso.datetime(),
    customerId: nullableId(),
    business: z.string(),
    payMode: payModeSchema,
    orderStatus: orderStatusSchema.nullable(),
    orderedMetres: z.number(),
    packedMetres: z.number(),
    total: z.number(),
    paid: z.number(),
    payStatus: payStatusSchema,
    tallyInvoiceId: nullableId(),
    tallyInvoiceNumber: nullableText(),
  })
  .meta({ id: 'ProformaRow' });
export type ProformaRow = z.infer<typeof proformaRowSchema>;

export const proformaPageSchema = pageOf(proformaRowSchema);
export type ProformaPage = z.infer<typeof proformaPageSchema>;

export const proformaQuerySchema = pageQuerySchema.extend(invoiceFilters);
export type ProformaQuery = z.infer<typeof proformaQuerySchema>;

export const proformaDetailQuerySchema = z.object({ slipId: z.uuid().optional(), proformaId: z.uuid().optional() });
export type ProformaDetailQuery = z.infer<typeof proformaDetailQuerySchema>;

export const proformaDetailSchema = z.object({
  id: z.uuid().optional(),
  source: z.enum(['tally', 'slip']).optional(),
  tallyNumber: nullableText().optional(),
  orderId: nullableId(),
  orderRef: z.string(),
  orderDate: nullableDateTime(),
  orderStatus: orderStatusSchema.nullable(),
  slipId: nullableId(),
  slipRef: z.string(),
  date: z.iso.datetime(),
  deliveryNote: nullableText(),
  deliveryNoteDate: nullableText(),
  dispatchDocNo: nullableText().optional(),
  baleNo: nullableText(),
  eWayBillNo: nullableText(),
  paymentTerms: nullableText().optional(),
  payMode: payModeSchema,
  payStatus: payStatusSchema,
  tallyInvoiceId: nullableId(),
  tallyInvoiceNumber: nullableText(),
  seller: sellerSchema,
  customer: z.object({
    id: nullableId(),
    business: z.string(),
    address: z.string(),
    gstNo: nullableText(),
    city: z.string(),
    agentName: nullableText(),
  }),
  head: z.object({ transport: z.string(), bookedTo: z.string(), lr: z.string() }),
  lines: z.array(invoiceLineSchema),
  orderedMetres: z.number(),
  packedMetres: z.number(),
  figures: invoiceFiguresSchema,
  advance: z
    .object({
      method: payMethodSchema,
      ref: z.string(),
      amount: z.number(),
      at: z.iso.datetime(),
      notes: z.string(),
    })
    .nullable(),
  paid: z.number(),
  balanceDue: z.number(),
  payments: z.array(paymentSchema),
  narration: z.string(),
});
export type ProformaDetail = z.infer<typeof proformaDetailSchema>;

