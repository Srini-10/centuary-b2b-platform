import { z } from 'zod';
import { nullableDateTime, nullableId, nullableText, requiredText, sellerSchema } from './common.js';

// The ledgers a Sales Order pushed to a company books to, named as the office names them in Tally.
export const tallyLedgersSchema = z
  .object({
    sales: z.string().default('Sales Order'),
    discount: z.string(),
    cgst: z.string(),
    sgst: z.string(),
    igst: z.string().optional().default('IGST Output'),
    debtors: z.string(),
    // The ledgers a payment recorded in the app is booked to as a Tally Receipt.
    bank: z.string().optional().default('Bank'),
    cash: z.string().optional().default('Cash'),
  })
  .meta({ id: 'TallyLedgers' });
export type TallyLedgersView = z.infer<typeof tallyLedgersSchema>;

const tallyLedgersInputSchema = z.object({
  sales: requiredText('Name the sales ledger', 120),
  discount: requiredText('Name the discount ledger', 120),
  cgst: requiredText('Name the CGST ledger', 120),
  sgst: requiredText('Name the SGST ledger', 120),
  igst: z.string().trim().max(120).optional().default('IGST Output'),
  debtors: requiredText('Name the debtors group', 120),
  bank: z.string().trim().max(120).optional().default('Bank'),
  cash: z.string().trim().max(120).optional().default('Cash'),
});

const bankDetailsSchema = z
  .object({
    name: z.string().trim().max(120),
    account: z.string().trim().max(60),
    branchIfsc: z.string().trim().max(160),
  })
  .meta({ id: 'BankDetails' });

export const tallyCompanySnapshotSchema = z
  .object({
    formalName: z.string(),
    mailingName: z.string(),
    address: z.array(z.string()),
    state: z.string(),
    pin: z.string(),
    gstin: z.string(),
    email: z.string().optional(),
    cin: z.string().optional(),
    udyam: z.string().optional(),
    bank: bankDetailsSchema.optional(),
  })
  .meta({ id: 'TallyCompanySnapshot' });

// Names the connector last read from this company's Tally, so the office picks them instead of typing them.
export const tallyListsSchema = z
  .object({
    salesLedgers: z.array(z.string()),
    bankLedgers: z.array(z.string()),
    fetchedAt: nullableDateTime(),
  })
  .meta({ id: 'TallyLists' });
export type TallyListsView = z.infer<typeof tallyListsSchema>;

export const companySchema = z.object({
  id: z.uuid(),
  tallyName: z.string(),
  tallyGuid: nullableText(),
  enabled: z.boolean(),
  isDefault: z.boolean(),
  sort: z.number().int(),
  // Whether the connector saw this company loaded in Tally at its last check-in.
  loaded: z.boolean(),
  loadedAt: nullableDateTime(),
  lastSyncAt: nullableDateTime(),
  // When the company's whole book was last read in one pass; null means its next sync sweeps from the books' first day.
  historySyncedAt: nullableDateTime(),
  pendingPush: z.number().int(),
  snapshot: tallyCompanySnapshotSchema,
  letterhead: sellerSchema,
  tallyLedgers: tallyLedgersSchema,
  tallyLists: tallyListsSchema,
});
export type Company = z.infer<typeof companySchema>;

export const companyListSchema = z.object({ items: z.array(companySchema) });
export type CompanyList = z.infer<typeof companyListSchema>;

const letterheadInputSchema = z.object({
  name: z.string().trim().max(200),
  office: z.string().trim().max(200),
  addr: z.string().trim().max(300),
  gstin: z.string().trim().max(20),
  phone: z.string().trim().max(100),
  mobile: z.string().trim().max(100),
  offMobile: z.string().trim().max(100),
  email: z.string().trim().max(200),
  jurisdiction: z.string().trim().max(120),
  cin: z.string().trim().max(60).optional(),
  udyam: z.string().trim().max(120).optional(),
  bank: bankDetailsSchema.optional(),
});

export const companyInputSchema = z
  .object({
    enabled: z.boolean(),
    isDefault: z.boolean(),
    sort: z.number().int().min(0).max(999),
    letterhead: letterheadInputSchema,
    tallyLedgers: tallyLedgersInputSchema,
  })
  .refine((input) => !input.enabled || input.letterhead.name.length > 0, {
    path: ['letterhead', 'name'],
    message: 'Name the company as it prints on documents',
  });
export type CompanyInput = z.infer<typeof companyInputSchema>;

// A customer's standing in one company: its agent there and the Tally ledger it is booked under.
export const customerCompanySchema = z
  .object({
    companyId: z.uuid(),
    companyName: z.string(),
    agentId: nullableId(),
    agentName: nullableText(),
    tallyLedgerName: z.string(),
    // Tally's ledger group for this party; empty until a sync has read one.
    tallyLedgerGroup: z.string(),
    tallyGuid: nullableText(),
    tallySyncedAt: nullableDateTime(),
  })
  .meta({ id: 'CustomerCompany' });
export type CustomerCompany = z.infer<typeof customerCompanySchema>;

export const customerCompaniesInputSchema = z.object({
  // A staged Tally party picked for a company links the customer to that ledger there.
  items: z.array(z.object({ companyId: z.uuid(), agentId: nullableId(), tallyPartyId: nullableId() })).max(50),
});
export type CustomerCompaniesInput = z.infer<typeof customerCompaniesInputSchema>;

export const agentCompaniesInputSchema = z.object({ companyIds: z.array(z.uuid()).max(50) });
export type AgentCompaniesInput = z.infer<typeof agentCompaniesInputSchema>;

// A Sundry Debtor read from Tally that no platform customer matches yet.
export const tallyPartySchema = z
  .object({
    id: z.uuid(),
    companyId: z.uuid(),
    name: z.string(),
    // The group Tally files this ledger under, shown so the office imports a party knowing where it sits.
    tallyLedgerGroup: z.string(),
    gstin: z.string(),
    mailingName: z.string(),
    address: z.string(),
    state: z.string(),
    pin: z.string(),
    contact: z.string(),
    mobile: z.string(),
    email: z.string(),
    // The party's own Delivery Place and Transport Name from its ledger's Mailing Details.
    deliveryPlace: z.string(),
    transportName: z.string(),
  })
  .meta({ id: 'TallyParty' });
export type TallyParty = z.infer<typeof tallyPartySchema>;

export const tallyPartyListSchema = z.object({ items: z.array(tallyPartySchema) });
export type TallyPartyList = z.infer<typeof tallyPartyListSchema>;

export const tallyPartyLinkInputSchema = z.object({ tallyPartyId: z.uuid() });
export type TallyPartyLinkInput = z.infer<typeof tallyPartyLinkInputSchema>;
