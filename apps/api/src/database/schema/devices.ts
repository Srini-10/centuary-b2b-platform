import { index, integer, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';
import { companies } from './companies.js';
import { users } from './identity.js';

export const devices = app.table(
  'devices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    deviceCode: text('device_code').notNull(),
    name: text('name').notNull(),
    status: text('status').$type<'active' | 'revoked'>().notNull().default('active'),
    registeredBy: uuid('registered_by').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('devices_company_code_idx').on(t.companyId, t.deviceCode),
    index('devices_company_status_idx').on(t.companyId, t.status),
    apiAccess(),
  ],
);

export const deviceCounters = app.table(
  'device_counters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => devices.id, { onDelete: 'cascade' }),
    fy: text('fy').notNull(),
    lastCounter: integer('last_counter').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('device_counters_device_fy_idx').on(t.deviceId, t.fy),
    index('device_counters_lookup_idx').on(t.deviceId, t.fy),
    apiAccess(),
  ],
);

export const webVoucherCounters = app.table(
  'web_voucher_counters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    fy: text('fy').notNull(),
    lastCounter: integer('last_counter').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_web_voucher_counters').on(t.companyId, t.fy),
    index('idx_web_voucher_counters_lookup').on(t.companyId, t.fy),
    apiAccess(),
  ],
);
