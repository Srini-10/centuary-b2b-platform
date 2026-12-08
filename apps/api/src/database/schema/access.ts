import { sql } from 'drizzle-orm';
import { pgPolicy, pgRole, pgSchema, timestamp } from 'drizzle-orm/pg-core';

export const app = pgSchema('app');

export const appApi = pgRole('app_api').existing();

// RLS stays on for every table; only the API's role gets a policy, so Supabase's anon/authenticated roles see nothing.
export const apiAccess = () =>
  pgPolicy('app_api_all', { as: 'permissive', to: appApi, for: 'all', using: sql`true`, withCheck: sql`true` });

export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
