import { Inject, Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { auditLog } from '../../database/schema/index.js';
import { type AuthUser, roleLabel } from '../auth/tokens.service.js';

export interface AuditEntry {
  module: string;
  action: string;
  ref: string;
  before: string;
  after: string;
}

@Injectable()
export class AuditService {
  constructor(@Inject(DB) private readonly db: Db) {}

  // The company's latest changes, newest first, for the admin's audit log.
  async latest(companyId: string, limit = 100) {
    const rows = await this.db
      .select({
        id: auditLog.id,
        at: auditLog.at,
        actorName: auditLog.actorName,
        actorRole: auditLog.actorRole,
        module: auditLog.module,
        action: auditLog.action,
        ref: auditLog.ref,
        before: auditLog.before,
        after: auditLog.after,
      })
      .from(auditLog)
      .where(eq(auditLog.companyId, companyId))
      .orderBy(desc(auditLog.at))
      .limit(limit);
    return { items: rows.map((row) => ({ ...row, at: row.at.toISOString() })) };
  }

  // Written in the caller's transaction, so a change and its audit row commit or roll back together.
  record(db: DbOrTx, actor: AuthUser, ...entries: (AuditEntry | null)[]) {
    return this.write(db, { actorId: actor.id, actorName: actor.name, actorRole: roleLabel(actor), companyId: actor.companyId }, entries);
  }

  // Changes no signed-in user made, such as the Tally sync's, under the name they were made with.
  recordAs(db: DbOrTx, actor: { name: string; role: string; companyId?: string | null }, ...entries: (AuditEntry | null)[]) {
    return this.write(db, { actorId: null, actorName: actor.name, actorRole: actor.role, companyId: actor.companyId ?? null }, entries);
  }

  private async write(db: DbOrTx, actor: { actorId: string | null; actorName: string; actorRole: string; companyId: string | null }, entries: (AuditEntry | null)[]) {
    const rows = entries.filter((entry) => entry !== null);
    if (!rows.length) return;
    await db.insert(auditLog).values(rows.map((entry) => ({ ...entry, ...actor })));
  }
}

export const created = (module: string, ref: string, action = 'Create'): AuditEntry => ({ module, action, ref, before: '—', after: 'Created' });

export const deleted = (module: string, ref: string, action = 'Delete'): AuditEntry => ({ module, action, ref, before: 'Existed', after: 'Deleted' });

// The prototype's audit wording: at most four changed fields as "key: value", long values cut at 40 characters.
export function changed(module: string, ref: string, before: Record<string, unknown>, after: Record<string, unknown>, action = 'Update'): AuditEntry | null {
  const keys = Object.keys(after)
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .slice(0, 4);
  if (!keys.length) return null;
  const describe = (values: Record<string, unknown>) => keys.map((key) => `${key}: ${shortValue(values[key])}`).join(' · ');
  return { module, action, ref, before: describe(before), after: describe(after) };
}

function shortValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (typeof value === 'string') return value.length > 40 ? `${value.slice(0, 39)}…` : value;
  if (Array.isArray(value)) return `${value.length} item(s)`;
  if (typeof value === 'object') return '{…}';
  if (typeof value === 'symbol') return value.toString();
  return '—';
}
