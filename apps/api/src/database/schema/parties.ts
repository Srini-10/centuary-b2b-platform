import { date, numeric, text, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { users } from './identity.js';

export const agentLoginSeq = app.sequence('agent_login_seq', { startWith: 1001 });
export const customerLoginSeq = app.sequence('customer_login_seq', { startWith: 2001 });

export const agents = app.table(
  'agents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    agency: text('agency').notNull(),
    gstPan: text('gst_pan').notNull(),
    mobile: text('mobile').notNull(),
    territory: text('territory').notNull(),
    address: text('address').notNull(),
    commissionPct: numeric('commission_pct', { precision: 5, scale: 2, mode: 'number' }).notNull().default(0),
    joinedOn: date('joined_on').notNull().defaultNow(),
    ...timestamps,
  },
  () => [apiAccess()],
);

export const customers = app.table(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'restrict' }),
    business: text('business').notNull(),
    contact: text('contact').notNull(),
    mobile: text('mobile').notNull(),
    email: text('email'),
    gstNo: text('gst_no'),
    city: text('city').notNull(),
    address: text('address').notNull(),
    ...timestamps,
  },
  () => [apiAccess()],
);
