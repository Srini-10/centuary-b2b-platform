import { boolean, index, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app } from './access.js';
import { companies } from './companies.js';
import { users } from './identity.js';

export const notifications = app.table(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    message: text('message').notNull(),
    icon: text('icon').notNull().default('BellRing'),
    link: text('link'),
    read: boolean('read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.companyId, t.createdAt), apiAccess()],
);
