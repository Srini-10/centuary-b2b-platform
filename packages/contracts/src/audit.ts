import { z } from 'zod';

export const auditEntrySchema = z.object({
  id: z.uuid(),
  at: z.iso.datetime(),
  actorName: z.string(),
  actorRole: z.string(),
  module: z.string(),
  action: z.string(),
  ref: z.string(),
  before: z.string(),
  after: z.string(),
});
export type AuditEntryRow = z.infer<typeof auditEntrySchema>;

export const auditListSchema = z.object({ items: z.array(auditEntrySchema) });
export type AuditList = z.infer<typeof auditListSchema>;
