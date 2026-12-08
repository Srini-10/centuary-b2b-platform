import { isGstin } from '@cz/domain';
import { z } from 'zod';
import {
  credentialsSchema,
  idListSchema,
  nullableDateTime,
  nullableText,
  optionalEmail,
  orderStatusSchema,
  pageOf,
  pageQuerySchema,
  payStatusSchema,
  recordStatusSchema,
  requiredText,
  trendPointSchema,
} from './common.js';
import { customerCompanySchema } from './companies.js';

export const agentSchema = z.object({
  id: z.uuid(),
  loginId: z.string(),
  name: z.string(),
  agency: z.string(),
  gstPan: z.string(),
  mobile: z.string(),
  territory: z.string(),
  address: z.string(),
  // The Sundry Creditor group Tally files the agent under, in this company.
  tallyLedgerGroup: z.string().optional(),
  // The agent ledger's own Delivery Place and Transport Name, as Tally holds them in Mailing Details.
  deliveryPlace: z.string(),
  transportName: z.string(),
  status: recordStatusSchema,
  joinedOn: z.iso.date(),
  customerCount: z.number().int(),
  mtdSales: z.number(),
  ytdSales: z.number(),
});
export type Agent = z.infer<typeof agentSchema>;

export const agentPageSchema = pageOf(agentSchema);
export type AgentPage = z.infer<typeof agentPageSchema>;

export const agentQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  ids: idListSchema.optional(),
  territory: z.string().trim().max(80).optional(),
  // Keep the agents handling customers in one Tally ledger group.
  tallyLedgerGroup: z.string().trim().max(200).optional(),
  // Tally creditor group the agent belongs to under Sundry Creditors.
  sundryCreditorGroup: z.string().trim().max(200).optional(),
  status: recordStatusSchema.optional(),
  joinedFrom: z.iso.date().optional(),
  joinedTo: z.iso.date().optional(),
});
export type AgentQuery = z.infer<typeof agentQuerySchema>;

export const agentOptionSchema = z
  .object({ id: z.uuid(), name: z.string(), territory: z.string(), status: recordStatusSchema })
  .meta({ id: 'AgentOption' });
export type AgentOption = z.infer<typeof agentOptionSchema>;

export const agentOptionListSchema = z.object({
  items: z.array(agentOptionSchema),
  territories: z.array(z.string()),
  // The groups the company's customers are filed under in Tally, for the filter row.
  tallyLedgerGroups: z.array(z.string()),
  // The groups the company's agents are filed under in Tally (Sundry Creditor groups), for the filter row.
  sundryCreditorGroups: z.array(z.string()),
});
export type AgentOptionList = z.infer<typeof agentOptionListSchema>;

export const agentCustomerRowSchema = z
  .object({ id: z.uuid(), business: z.string(), city: z.string(), orders: z.number().int() })
  .meta({ id: 'AgentCustomerRow' });

export const agentDetailSchema = agentSchema.extend({
  orders: z.number().int(),
  pipelineCount: z.number().int(),
  pipelineValue: z.number(),
  outstanding: z.number(),
  openInvoices: z.number().int(),
  billed: z.number(),
  received: z.number(),
  pending: z.number(),
  parties: z.number().int(),
  trend: z.array(trendPointSchema),
  customers: z.array(agentCustomerRowSchema),
  // Every company the agent works for, for the assignment editor.
  companyIds: z.array(z.uuid()),
});
export type AgentDetail = z.infer<typeof agentDetailSchema>;

// PAN: 5 letters + 4 digits + 1 letter, e.g. ABCDE1234F. A GSTIN is read by the same rule the order approval uses.
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/;

export const agentInputSchema = z.object({
  name: requiredText('Name is required'),
  agency: requiredText('Agency name is required'),
  gstPan: requiredText('GST no. or PAN is required', 20)
    .transform((v) => v.toUpperCase().replace(/\s/g, ''))
    .refine((v) => isGstin(v) || PAN_RE.test(v), 'Enter a valid GSTIN (e.g. 33AAGCR4471F1Z5) or PAN (e.g. ABCDE1234F)'),
  mobile: requiredText('Mobile is required', 60),
  territory: requiredText('Territory is required', 80),
  address: requiredText('Address is required', 500),
});
export type AgentInput = z.infer<typeof agentInputSchema>;

export const agentCreatedSchema = z.object({ agent: agentSchema, credentials: credentialsSchema });
export type AgentCreated = z.infer<typeof agentCreatedSchema>;

export const customerSchema = z.object({
  id: z.uuid(),
  loginId: z.string(),
  business: z.string(),
  contact: z.string(),
  mobile: z.string(),
  email: nullableText(),
  gstNo: nullableText(),
  city: z.string(),
  address: z.string(),
  agentId: z.uuid().nullable(),
  agentName: nullableText(),
  // The group Tally files this party's ledger under, in the company the office is working in.
  tallyLedgerGroup: z.string(),
  // The party ledger's own Delivery Place and Transport Name, as Tally holds them in Mailing Details.
  deliveryPlace: z.string(),
  transportName: z.string(),
  status: recordStatusSchema,
  createdAt: z.iso.datetime(),
  outstanding: z.number(),
  latePayer: z.boolean(),
});
export type Customer = z.infer<typeof customerSchema>;

export const customerPageSchema = pageOf(customerSchema);
export type CustomerPage = z.infer<typeof customerPageSchema>;

export const customerQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  type: z.enum(['direct', 'agent']).optional(),
  agentIds: idListSchema.optional(),
  customerId: z.uuid().optional(),
  status: recordStatusSchema.optional(),
  // Tally's ledger group name, matched as Tally spells it, ignoring case.
  tallyLedgerGroup: z.string().trim().max(200).optional(),
});
export type CustomerQuery = z.infer<typeof customerQuerySchema>;

export const customerOptionSchema = z
  .object({ id: z.uuid(), business: z.string(), city: z.string() })
  .meta({ id: 'CustomerOption' });
export type CustomerOption = z.infer<typeof customerOptionSchema>;

export const customerOptionListSchema = z.object({
  items: z.array(customerOptionSchema),
  // Every group the company's parties are filed under, for the filter row.
  tallyLedgerGroups: z.array(z.string()),
});
export type CustomerOptionList = z.infer<typeof customerOptionListSchema>;

export const customerOrderSchema = z
  .object({
    id: z.uuid(),
    ref: z.string(),
    numbered: z.boolean(),
    placedAt: z.iso.datetime(),
    // The day the office approved it, once it is an order; null while it is still a request.
    orderedAt: nullableDateTime(),
    itemCount: z.number().int(),
    value: z.number(),
    status: orderStatusSchema,
  })
  .meta({ id: 'CustomerOrder' });
export type CustomerOrder = z.infer<typeof customerOrderSchema>;

export const customerInvoiceSchema = z
  .object({
    id: z.uuid(),
    ref: z.string(),
    date: z.iso.date(),
    total: z.number(),
    paid: z.number(),
    payStatus: payStatusSchema,
  })
  .meta({ id: 'CustomerInvoice' });
export type CustomerInvoice = z.infer<typeof customerInvoiceSchema>;

export const topProductSchema = z
  .object({ id: z.uuid(), name: z.string(), shortNo: z.string(), metres: z.number() })
  .meta({ id: 'TopProduct' });
export type TopProduct = z.infer<typeof topProductSchema>;

export const customerDetailSchema = customerSchema.extend({
  orders: z.number().int(),
  avgPaymentDays: z.number().int().nullable(),
  creditDays: z.number().int(),
  lateInvoices: z.number().int(),
  topProducts: z.array(topProductSchema),
  trend: z.array(trendPointSchema),
  orderHistory: z.array(customerOrderSchema),
  invoices: z.array(customerInvoiceSchema),
  // Every company the customer is assigned to, with its agent and Tally ledger there.
  companies: z.array(customerCompanySchema),
});
export type CustomerDetail = z.infer<typeof customerDetailSchema>;

// A customer is never typed on the platform: it is a Sundry Debtor Tally has already reported and no customer is linked
// to yet. The office links that ledger and issues a login; the name, GSTIN, phone and address all come from Tally.
export const customerCreateSchema = z.object({
  tallyPartyId: z.uuid('Choose the Tally party this customer is'),
  agentId: z.uuid().nullable(),
  email: optionalEmail,
});
export type CustomerCreate = z.infer<typeof customerCreateSchema>;

export const customerTransferSchema = z.object({ agentId: z.uuid('Choose the new agent') });
export type CustomerTransfer = z.infer<typeof customerTransferSchema>;

export const customerCreatedSchema = z.object({ customer: customerSchema, credentials: credentialsSchema });
export type CustomerCreated = z.infer<typeof customerCreatedSchema>;
