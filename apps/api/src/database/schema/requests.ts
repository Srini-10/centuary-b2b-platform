import type { Unit } from '@cz/domain';
import { sql } from 'drizzle-orm';
import { boolean, index, integer, jsonb, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';
import { pricelistStatus, sampleStatus } from './enums.js';
import { users } from './identity.js';
import { agents, customers } from './parties.js';

// Numbering continues from the prototype's SMP-3012 and PL-4003.
export const sampleSeq = app.sequence('sample_seq', { startWith: 3001 });
export const pricelistSeq = app.sequence('pricelist_seq', { startWith: 4001 });

export interface SentPricelist {
  categories: { name: string; // Lists sent before the width filter moved to Wth carry sizes and colours instead of wth.
  products: { shortNo: string; name: string; wth?: number; sizes?: string[]; colors?: string[]; price: number; unit: Unit; gstRate: number }[] }[];
}

const requester = {
  companyId: uuid('company_id')
    .notNull()
    .references(() => companies.id, { onDelete: 'restrict' }),
  // Null for an agent asking for themselves.
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'restrict' }),
  agentId: uuid('agent_id').references(() => agents.id, { onDelete: 'restrict' }),
  forSelf: boolean('for_self').notNull().default(false),
  notes: text('notes').notNull().default(''),
  raisedBy: text('raised_by').notNull(),
  raisedById: uuid('raised_by_id').references(() => users.id, { onDelete: 'set null' }),
};

export const sampleRequests = app.table(
  'sample_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: integer('number').notNull().unique(),
    ...requester,
    productIds: uuid('product_ids').array().notNull(),
    colour: text('colour').notNull().default(''),
    status: sampleStatus('status').notNull().default('Requested'),
    dispatchedAt: timestamp('dispatched_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('sample_requests_status_idx').on(t.companyId, t.status, t.createdAt), apiAccess()],
);

export const pricelistRequests = app.table(
  'pricelist_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: integer('number').notNull().unique(),
    ...requester,
    // Empty means the full rate card.
    categoryIds: uuid('category_ids').array().notNull().default(sql`'{}'::uuid[]`),
    status: pricelistStatus('status').notNull().default('Requested'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    // The rate card exactly as it was sent, so the requester always opens what the office sent.
    sentList: jsonb('sent_list').$type<SentPricelist>(),
    ...timestamps,
  },
  (t) => [index('pricelist_requests_status_idx').on(t.companyId, t.status, t.createdAt), apiAccess()],
);
