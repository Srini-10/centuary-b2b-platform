import { index, jsonb, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app } from './access.js';
import { companies } from './companies.js';
import { users } from './identity.js';

// Append-only: a later migration revokes update/delete and blocks them with a trigger.
export const auditLog = app.table(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    // Null for platform-wide actions such as staff and company changes.
    companyId: uuid('company_id').references(() => companies.id, { onDelete: 'restrict' }),
    actorId: uuid('actor_id').references(() => users.id),
    actorName: text('actor_name').notNull(),
    actorRole: text('actor_role').notNull(),
    module: text('module').notNull(),
    action: text('action').notNull(),
    ref: text('ref').notNull(),
    before: text('before').notNull(),
    after: text('after').notNull(),
    targetType: text('target_type'),
    targetId: uuid('target_id'),
    reason: text('reason').notNull().default(''),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [
    index('audit_log_at_idx').on(t.at),
    index('audit_log_target_idx').on(t.companyId, t.targetType, t.targetId),
    apiAccess(),
  ],
);
