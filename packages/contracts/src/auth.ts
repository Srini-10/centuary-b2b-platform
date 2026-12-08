import { CAPABILITIES, NAV_KEYS, STAFF_ROLES, USER_KINDS } from '@cz/domain';
import { z } from 'zod';
import { nullableId } from './common.js';

// The company a staff or agent request works in travels in this header; customers send none and see every assigned company.
export const COMPANY_HEADER = 'x-cz-company';

export const ROLES = [...STAFF_ROLES, 'agent', 'customer'] as const;
export type Role = (typeof ROLES)[number];

// Ids name the shared enums, so generated clients get one Role type instead of one per field.
const roleSchema = z.enum(ROLES).meta({ id: 'Role' });
const appRoleSchema = z.enum(['agent', 'customer']).meta({ id: 'AppRole' });
const userKindSchema = z.enum(USER_KINDS).meta({ id: 'UserKind' });
const navKeySchema = z.enum(NAV_KEYS).meta({ id: 'NavKey' });
const capabilitySchema = z.enum(CAPABILITIES).meta({ id: 'Capability' });

export const TOKEN_ISSUER = 'centuary-api';
export const TOKEN_AUDIENCE = 'centuary';

const password = z.string().min(1).max(200);

export const webLoginSchema = z.object({
  email: z.email().max(200),
  password,
});
export type WebLogin = z.infer<typeof webLoginSchema>;

export const appLoginSchema = z.object({
  role: appRoleSchema,
  loginId: z.string().trim().min(1).max(40),
  password,
});
export type AppLogin = z.infer<typeof appLoginSchema>;

export const appRefreshSchema = z.object({
  refreshToken: z.string().min(1),
});
export type AppRefresh = z.infer<typeof appRefreshSchema>;

export const changePasswordSchema = z.object({
  currentPassword: password,
  newPassword: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(200)
    .regex(/[A-Za-z]/, 'Include a letter')
    .regex(/\d/, 'Include a number'),
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export const companySummarySchema = z.object({ id: z.uuid(), name: z.string() }).meta({ id: 'CompanySummary' });
export type CompanySummary = z.infer<typeof companySummarySchema>;

export const sessionUserSchema = z.object({
  id: z.uuid(),
  kind: userKindSchema,
  role: roleSchema,
  roleLabel: z.string(),
  name: z.string(),
  loginId: z.string(),
  mustChangePassword: z.boolean(),
  nav: z.array(navKeySchema),
  can: z.array(capabilitySchema),
  // The companies this user may work in, and the one to start with.
  companies: z.array(companySummarySchema),
  defaultCompanyId: nullableId(),
}).meta({ id: 'SessionUser' });
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const sessionSchema = z.object({
  user: sessionUserSchema,
});
export type Session = z.infer<typeof sessionSchema>;

export const appSessionSchema = z.object({
  user: sessionUserSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int(),
});
export type AppSession = z.infer<typeof appSessionSchema>;
