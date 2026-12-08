import { z } from 'zod';
import {
  nullableDateTime,
  nullableNumber,
  nullableText,
  payStatusSchema,
  recordStatusSchema,
  sellerSchema,
  trendPointSchema,
} from './common.js';
import { invoiceLineSchema, paymentSchema, reminderSchema, tallyLedgerRowSchema } from './invoices.js';
import { myOrderSchema } from './orders.js';
import { customerOrderSchema, topProductSchema } from './parties.js';

export const customerAgentSchema = z
  .object({ name: z.string(), agency: z.string(), mobile: z.string(), territory: z.string() })
  .meta({ id: 'CustomerAgent' });

export const customerProfileSchema = z.object({
  loginId: z.string(),
  business: z.string(),
  contact: z.string(),
  mobile: z.string(),
  email: nullableText(),
  gstNo: nullableText(),
  address: z.string(),
  city: z.string(),
  memberSince: z.iso.datetime(),
  agent: customerAgentSchema.nullable(),
});
export type CustomerProfile = z.infer<typeof customerProfileSchema>;

export const agentProfileSchema = z.object({
  loginId: z.string(),
  name: z.string(),
  agency: z.string(),
  gstPan: z.string(),
  mobile: z.string(),
  territory: z.string(),
  address: z.string(),
  joinedOn: z.iso.date(),
});
export type AgentProfile = z.infer<typeof agentProfileSchema>;

export const agentCustomerSchema = z
  .object({
    id: z.uuid(),
    loginId: z.string(),
    business: z.string(),
    contact: z.string(),
    mobile: z.string(),
    gstNo: nullableText(),
    city: z.string(),
    address: z.string(),
    status: recordStatusSchema,
    outstanding: z.number(),
    orders: z.number().int(),
    avgPaymentDays: z.number().int().nullable(),
    lateInvoices: z.number().int(),
    latePayer: z.boolean(),
  })
  .meta({ id: 'AgentCustomer' });
export type AgentCustomer = z.infer<typeof agentCustomerSchema>;

export const agentCustomerListSchema = z.object({ items: z.array(agentCustomerSchema) });
export type AgentCustomerList = z.infer<typeof agentCustomerListSchema>;

export const agentCustomerDetailSchema = agentCustomerSchema.extend({
  topProducts: z.array(topProductSchema),
  orderHistory: z.array(customerOrderSchema),
});
export type AgentCustomerDetail = z.infer<typeof agentCustomerDetailSchema>;

export const customerHomeSchema = z.object({
  activeOrders: z.number().int(),
  outstanding: z.number(),
  recentOrders: z.array(myOrderSchema),
});
export type CustomerHome = z.infer<typeof customerHomeSchema>;

export const agentHomeSchema = z.object({
  customers: z.number().int(),
  activeCustomers: z.number().int(),
  ordersThisMonth: z.number().int(),
  monthlySales: z.number(),
  billed: z.number(),
  received: z.number(),
  pending: z.number(),
  parties: z.number().int(),
  debtors: z.array(
    z
      .object({ id: z.uuid(), business: z.string(), amount: z.number(), latePayer: z.boolean() })
      .meta({ id: 'AgentDebtor' }),
  ),
  topCustomers: z.array(
    z
      .object({ id: z.uuid(), business: z.string(), city: z.string(), orders: z.number().int(), value: z.number() })
      .meta({ id: 'AgentTopCustomer' }),
  ),
  trend: z.array(trendPointSchema),
});
export type AgentHome = z.infer<typeof agentHomeSchema>;

// Numbered GST invoices from Tally only; office copies never reach the apps.
export const myInvoiceSchema = z
  .object({
    id: z.uuid(),
    number: z.string(),
    date: z.iso.datetime(),
    orderRef: z.string(),
    customerId: z.uuid(),
    business: z.string(),
    total: z.number(),
    paid: z.number(),
    payStatus: payStatusSchema,
    reminder: reminderSchema.nullable(),
  })
  .meta({ id: 'MyInvoice' });
export type MyInvoice = z.infer<typeof myInvoiceSchema>;

export const myInvoicesSchema = z.object({ items: z.array(myInvoiceSchema), remindersOn: z.boolean() });
export type MyInvoices = z.infer<typeof myInvoicesSchema>;

export const invoiceTotalsSchema = z
  .object({
    subtotal: z.number(),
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
  })
  .meta({ id: 'InvoiceTotals' });

export const myInvoiceDetailSchema = myInvoiceSchema.extend({
  gstNo: nullableText(),
  totals: invoiceTotalsSchema,
  remindersOn: z.boolean(),
  seller: sellerSchema,
  // The invoice PDF the office filed for a manual entry, when there is one.
  pdfUrl: nullableText().optional(),
  lines: z.array(invoiceLineSchema).optional(),
  ledgerRows: z.array(tallyLedgerRowSchema).optional(),
  irn: nullableText().optional(),
  ackNo: nullableText().optional(),
  ackDate: nullableText().optional(),
  qrCode: nullableText().optional(),
  eWayBillNo: nullableText().optional(),
  dispatchDocNo: nullableText().optional(),
  baleNo: nullableText().optional(),
  deliveryNote: nullableText().optional(),
  deliveryNoteDate: nullableText().optional(),
  orderDate: nullableDateTime().optional(),
  agentName: nullableText().optional(),
  paymentTerms: nullableText().optional(),
  payments: z.array(paymentSchema).optional().default([]),
});
export type MyInvoiceDetail = z.infer<typeof myInvoiceDetailSchema>;

export const outstandingCustomerSchema = z
  .object({
    id: z.uuid(),
    business: z.string(),
    amount: z.number(),
    openInvoices: z.number().int(),
    avgDays: nullableNumber(),
    reminder: reminderSchema.nullable(),
  })
  .meta({ id: 'OutstandingCustomer' });

// The agent's collection book: what is owed across their customers and how promptly they pay.
export const agentOutstandingSchema = z.object({
  outstanding: z.number(),
  receipts: z.number(),
  avgDays: nullableNumber(),
  latePayers: z.number().int(),
  creditDays: z.number().int(),
  remindersOn: z.boolean(),
  customers: z.array(outstandingCustomerSchema),
});
export type AgentOutstanding = z.infer<typeof agentOutstandingSchema>;
