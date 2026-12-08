import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { agents, customers } from './parties.js';

// The company every row of the single-company data was filed under; the seed, the back-fill and the tests use it.
export const DEFAULT_COMPANY_ID = '00000000-0000-4000-8000-000000000001';

export interface TallyBankDetails {
  name: string;
  account: string;
  branchIfsc: string;
}

export interface TallySnapshot {
  formalName: string;
  mailingName: string;
  address: string[];
  state: string;
  pin: string;
  gstin: string;
  email?: string;
  cin?: string;
  udyam?: string;
  bank?: TallyBankDetails;
}

// The ledgers a Sales Order pushed to this company books to, as the office names them in Tally.
export interface TallyLedgers {
  sales: string;
  discount: string;
  cgst: string;
  sgst: string;
  igst: string;
  debtors: string;
  // Where a payment recorded in the app is booked as a Tally Receipt: Cash for cash, the bank ledger for everything else.
  bank?: string;
  cash?: string;
}

// The names the connector last read from this company's Tally, so the office picks sales, bank and category names instead of typing them.
export interface TallyLists {
  salesLedgers: string[];
  bankLedgers: string[];
  fetchedAt: string | null;
  // What the item masters export carried on the last read that sent it: where this Tally keeps an item's fields.
  itemFieldsSeen?: { items: number; entries: string[]; at: string };
}

export const EMPTY_TALLY_LISTS: TallyLists = { salesLedgers: [], bankLedgers: [], fetchedAt: null };

export const DEFAULT_TALLY_LEDGERS: TallyLedgers = {
  sales: 'Sales Order',
  discount: 'Trade Discount',
  cgst: 'Output CGST',
  sgst: 'Output SGST',
  igst: 'IGST Output',
  debtors: 'Sundry Debtors',
  bank: 'Bank',
  cash: 'Cash',
};

// One row per company loaded in TallyPrime, reported by the connector and enabled by the office.
export const companies = app.table(
  'companies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tallyName: text('tally_name').notNull().unique(),
    tallyGuid: text('tally_guid').unique(),
    tallySnapshot: jsonb('tally_snapshot')
      .$type<TallySnapshot>()
      .notNull()
      .default({ formalName: '', mailingName: '', address: [], state: '', pin: '', gstin: '' }),
    enabled: boolean('enabled').notNull().default(false),
    isDefault: boolean('is_default').notNull().default(false),
    offlineSyncV2: boolean('offline_sync_v2').notNull().default(false),
    sort: integer('sort').notNull().default(0),
    loadedAt: timestamp('loaded_at', { withTimezone: true }),
    // The letterhead printed on this company's documents; the keys match the prototype's SELLER.
    name: text('name').notNull().default(''),
    office: text('office').notNull().default(''),
    addr: text('addr').notNull().default(''),
    gstin: text('gstin').notNull().default(''),
    phone: text('phone').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    offMobile: text('off_mobile').notNull().default(''),
    email: text('email').notNull().default(''),
    jurisdiction: text('jurisdiction').notNull().default(''),
    udyam: text('udyam').notNull().default(''),
    cin: text('cin').notNull().default(''),
    bank: jsonb('bank').$type<TallyBankDetails | null>(),
    tallyLedgers: jsonb('tally_ledgers').$type<TallyLedgers>().notNull().default(DEFAULT_TALLY_LEDGERS),
    tallyLists: jsonb('tally_lists').$type<TallyLists>().notNull().default(EMPTY_TALLY_LISTS),
    lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
    // How far each Tally collection of this company has been read (its AlterID), keyed "<tally name>:<kind>".
    cursors: jsonb('cursors').$type<Record<string, number>>().notNull().default({}),
    // The day this company's whole book was read in one pass. Until then every sync sweeps from the books' first day,
    // so a company switched on years into its bookkeeping still brings its old orders, invoices and payments across.
    historySyncedAt: timestamp('history_synced_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('companies_default_key')
      .on(t.isDefault)
      .where(sql`${t.isDefault}`),
    apiAccess(),
  ],
);

// A customer's standing in one company: its agent there and the Tally party ledger it is booked under.
export const customerCompanies = app.table(
  'customer_companies',
  {
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    agentId: uuid('agent_id').references(() => agents.id, { onDelete: 'restrict' }),
    tallyLedgerName: text('tally_ledger_name').notNull().default(''),
    // The ledger group Tally files this party under; the office filters its customers and agents by it.
    tallyLedgerGroup: text('tally_ledger_group').notNull().default(''),
    // The party's own Delivery Place and Transport Name, read from its ledger's Mailing Details, so every order for it
    // starts from them; empty when the books carry neither.
    tallyDeliveryPlace: text('tally_delivery_place').notNull().default(''),
    tallyTransportName: text('tally_transport_name').notNull().default(''),
    tallyGuid: text('tally_guid'),
    tallyMasterId: integer('tally_master_id'),
    tallyAlterId: integer('tally_alter_id'),
    tallySyncedAt: timestamp('tally_synced_at', { withTimezone: true }),
    // A removed assignment keeps its Tally identity, so putting the customer back finds the same ledger.
    removedAt: timestamp('removed_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.customerId, t.companyId] }),
    index('customer_companies_agent_idx').on(t.companyId, t.agentId),
    uniqueIndex('customer_companies_tally_guid_key')
      .on(t.companyId, t.tallyGuid)
      .where(sql`${t.tallyGuid} is not null`),
    apiAccess(),
  ],
);

export const agentCompanies = app.table(
  'agent_companies',
  {
    agentId: uuid('agent_id')
      .notNull()
      .references(() => agents.id, { onDelete: 'cascade' }),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    tallyLedgerGroup: text('tally_ledger_group').notNull().default('Sundry Creditors'),
    // The agent ledger's own Delivery Place and Transport Name, from its Mailing Details in this company's books.
    tallyDeliveryPlace: text('tally_delivery_place').notNull().default(''),
    tallyTransportName: text('tally_transport_name').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.agentId, t.companyId] }), apiAccess()],
);
