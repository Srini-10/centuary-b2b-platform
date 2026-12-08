import { RECORD_STATUSES, STAFF_ROLES, USER_KINDS } from '@cz/domain';
import { sql } from 'drizzle-orm';
import { boolean, index, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { apiAccess, app, timestamps } from './access.js';

export const userKind = app.enum('user_kind', USER_KINDS);
export const staffRole = app.enum('staff_role', STAFF_ROLES);
export const recordStatus = app.enum('record_status', RECORD_STATUSES);

export const users = app.table(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: userKind('kind').notNull(),
    loginId: text('login_id').notNull(),
    email: text('email'),
    passwordHash: text('password_hash').notNull(),
    mustChangePassword: boolean('must_change_password').notNull().default(true),
    status: recordStatus('status').notNull().default('active'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex('users_login_id_key').on(sql`lower(${t.loginId})`), apiAccess()],
);

export const staffProfiles = app.table(
  'staff_profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    role: staffRole('role').notNull(),
    ...timestamps,
  },
  () => [apiAccess()],
);

export const salespersons = app.table(
  'salespersons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    active: boolean('active').notNull().default(true),
    ...timestamps,
  },
  () => [apiAccess()],
);

export const refreshTokens = app.table(
  'refresh_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    device: text('device'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('refresh_tokens_family_idx').on(t.familyId), apiAccess()],
);

export const loginEvents = app.table(
  'login_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    loginId: text('login_id').notNull(),
    userName: text('user_name'),
    role: text('role'),
    device: text('device'),
    ip: text('ip'),
    place: text('place'),
    ok: boolean('ok').notNull(),
    flag: text('flag'),
  },
  (t) => [index('login_events_lookup_idx').on(sql`lower(${t.loginId})`, t.at), apiAccess()],
);
