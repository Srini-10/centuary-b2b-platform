import { boolean, index, integer, numeric, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';

// Offers are soft-deleted, so orders keep the offer they were priced with.
export const proformaOffers = app.table(
  'proforma_offers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    label: text('label').notNull(),
    type: text('type').$type<'proforma' | 'volume' | 'general'>().notNull().default('proforma'),
    minAmount: numeric('min_amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    pct: numeric('pct', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    active: boolean('active').notNull().default(true),
    note: text('note').notNull().default(''),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('proforma_offers_company_idx').on(t.companyId), apiAccess()],
);

// One row of settings per company; the credit period drives every payment reminder.
export const settings = app.table(
  'settings',
  {
    companyId: uuid('company_id')
      .primaryKey()
      .references(() => companies.id, { onDelete: 'cascade' }),
    reminderDays: integer('reminder_days').notNull().default(30),
    remindersOn: boolean('reminders_on').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  () => [apiAccess()],
);
