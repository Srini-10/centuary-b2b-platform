import { STAFF_ROLES } from '@cz/domain';
import { z } from 'zod';
import { credentialsSchema, recordStatusSchema, requiredText } from './common.js';

const staffRoleSchema = z.enum(STAFF_ROLES).meta({ id: 'StaffRole' });

export const staffUserSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  status: recordStatusSchema,
  lastLoginAt: z.iso.datetime().nullable(),
  mustChangePassword: z.boolean(),
});
export type StaffUser = z.infer<typeof staffUserSchema>;

export const salespersonSchema = z.object({ id: z.uuid(), name: z.string(), active: z.boolean() });
export type Salesperson = z.infer<typeof salespersonSchema>;

export const staffListSchema = z.object({ items: z.array(staffUserSchema), salespersons: z.array(salespersonSchema) });
export type StaffList = z.infer<typeof staffListSchema>;

export const staffInputSchema = z.object({
  name: requiredText('Name is required'),
  email: z.email('Enter a valid email').max(200),
  role: staffRoleSchema,
});
export type StaffInput = z.infer<typeof staffInputSchema>;

export const staffCreatedSchema = z.object({ user: staffUserSchema, credentials: credentialsSchema });
export type StaffCreated = z.infer<typeof staffCreatedSchema>;

export const salespersonInputSchema = z.object({ name: requiredText('Name is required', 80) });
export type SalespersonInput = z.infer<typeof salespersonInputSchema>;

export const salespersonUpdateSchema = salespersonInputSchema.extend({ active: z.boolean() });
export type SalespersonUpdate = z.infer<typeof salespersonUpdateSchema>;
