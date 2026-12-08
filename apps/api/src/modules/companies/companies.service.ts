import type { Company, CompanyInput, CompanyList } from '@cz/contracts';
import { type Seller, SELLER } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, isNull, notInArray } from 'drizzle-orm';
import { AuditService, changed } from '../../common/audit/audit.service.js';
import { CompanyAccessService } from '../../common/auth/company-access.service.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { companies, DEFAULT_TALLY_LEDGERS, tallyCommands, tallyOutbox, tallyParties } from '../../database/schema/index.js';

const MODULE = 'Companies';
// 15 minutes tolerance prevents premature "Not loaded" flickering during long sync runs or temporary pauses.
const LOADED_MS = 15 * 60 * 1000;

type CompanyRow = typeof companies.$inferSelect;

const letterheadOf = (row: CompanyRow): Seller => ({
  name: row.name,
  office: row.office,
  addr: row.addr,
  gstin: row.gstin,
  phone: row.phone,
  mobile: row.mobile,
  offMobile: row.offMobile,
  email: row.email,
  jurisdiction: row.jurisdiction,
  ...(row.cin ? { cin: row.cin } : {}),
  ...(row.udyam ? { udyam: row.udyam } : {}),
  ...(row.bank && (row.bank.name || row.bank.account || row.bank.branchIfsc) ? { bank: row.bank } : {}),
});

// The letterhead a company's documents print; the default company carries the prototype's seller.
export async function letterheadFor(db: DbOrTx, companyId: string): Promise<Seller> {
  const [row] = await db.select().from(companies).where(eq(companies.id, companyId));
  return row ? letterheadOf(row) : { ...SELLER };
}

export async function partyLedgerState(db: DbOrTx, companyId: string, customerId: string): Promise<string> {
  const [row] = await db
    .select({ state: tallyParties.state })
    .from(tallyParties)
    .where(and(eq(tallyParties.companyId, companyId), eq(tallyParties.customerId, customerId)));
  return row?.state?.trim() ?? '';
}

@Injectable()
export class CompaniesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
    private readonly access: CompanyAccessService,
  ) {}

  async list(): Promise<CompanyList> {
    const rows = await this.db.select().from(companies).orderBy(asc(companies.sort), asc(companies.createdAt));
    const pending = await this.pendingPush(rows.map((row) => row.id));
    return { items: rows.map((row) => this.view(row, pending.get(row.id) ?? 0)) };
  }

  async update(actor: AuthUser, id: string, input: CompanyInput): Promise<Company> {
    const row = await this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(companies).where(eq(companies.id, id)).for('update');
      if (!current) throw notFound('Company');
      if (current.isDefault && (!input.isDefault || !input.enabled)) throw new AppError('conflict', 409, 'Make another company the default first.');
      if (input.isDefault && !current.isDefault) await tx.update(companies).set({ isDefault: false }).where(eq(companies.isDefault, true));
      // A company enabled with a blank letterhead starts from what Tally reports about it.
      const snapshot = current.tallySnapshot;
      const bank = input.letterhead.bank ?? snapshot.bank ?? current.bank ?? null;
      const cleanBank = bank && (bank.name.trim() || bank.account.trim() || bank.branchIfsc.trim()) ? bank : null;
      const letterhead = {
        ...input.letterhead,
        name: input.letterhead.name || snapshot.mailingName || snapshot.formalName || current.tallyName,
        addr: input.letterhead.addr || snapshot.address.join(', '),
        gstin: input.letterhead.gstin || snapshot.gstin,
        email: input.letterhead.email || snapshot.email || current.email,
        cin: (input.letterhead.cin ?? '') || snapshot.cin || current.cin,
        udyam: (input.letterhead.udyam ?? '') || snapshot.udyam || current.udyam,
        bank: cleanBank,
      };
      const [updated] = await tx
        .update(companies)
        .set({ enabled: input.enabled, isDefault: input.isDefault, sort: input.sort, tallyLedgers: input.tallyLedgers, ...letterhead })
        .where(eq(companies.id, id))
        .returning();
      await this.audit.record(
        tx,
        actor,
        // The letterhead's contact lines are printed on every document, so their edits are audited too.
        changed(MODULE, current.tallyName, auditView(current), auditView(updated!)),
      );
      return updated!;
    });
    this.access.clear();
    return this.view(row, (await this.pendingPush([row.id])).get(row.id) ?? 0);
  }

  // Reads the company's whole book again: the next sync starts at the first day of its Tally books instead of its cursor.
  // Nothing is written into Tally — the connector only reads, and an invoice it has already seen is not added twice.
  async reReadHistory(actor: AuthUser, id: string): Promise<Company> {
    const row = await this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(companies).where(eq(companies.id, id)).for('update');
      if (!current) throw notFound('Company');
      const [updated] = await tx.update(companies).set({ historySyncedAt: null }).where(eq(companies.id, id)).returning();
      // The connector starts at once instead of waiting for its interval.
      const [waiting] = await tx.select({ id: tallyCommands.id }).from(tallyCommands).where(and(eq(tallyCommands.companyId, id), isNull(tallyCommands.pickedAt))).limit(1);
      if (!waiting) await tx.insert(tallyCommands).values({ companyId: id, requestedById: actor.id });
      await this.audit.record(tx, actor, changed(MODULE, current.tallyName, { history: 'read' }, { history: 'read again' }, 'Tally sync — whole book'));
      return updated!;
    });
    this.access.clear();
    return this.view(row, (await this.pendingPush([row.id])).get(row.id) ?? 0);
  }

  async setOfflineSyncV2(actor: AuthUser, id: string, enabled: boolean): Promise<CompanyRow> {
    if (actor.role !== 'admin') {
      throw new AppError('forbidden', 403, 'Only admins can toggle offline sync v2.');
    }
    const row = await this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(companies).where(eq(companies.id, id)).for('update');
      if (!current) throw notFound('Company');

      // Refuse to flip while the company has ANY outbox row that is not in a terminal state (synced, done, failed)
      const [result] = await tx
        .select({ count: count() })
        .from(tallyOutbox)
        .where(and(eq(tallyOutbox.companyId, id), notInArray(tallyOutbox.status, ['synced', 'done', 'failed'])));

      if (result && Number(result.count) > 0) {
        throw new AppError(
          'conflict',
          409,
          'Cannot toggle offline sync v2 while company has outbox rows that are not in a terminal state (synced, done, failed).',
        );
      }

      const [updated] = await tx
        .update(companies)
        .set({ offlineSyncV2: enabled })
        .where(eq(companies.id, id))
        .returning();

      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          current.tallyName,
          { offlineSyncV2: current.offlineSyncV2 },
          { offlineSyncV2: updated!.offlineSyncV2 },
          `Offline sync v2 ${enabled ? 'enabled' : 'disabled'}`,
        ),
      );

      return updated!;
    });
    this.access.clear();
    return row;
  }

  private async pendingPush(ids: string[]) {
    if (!ids.length) return new Map<string, number>();
    const rows = await this.db
      .select({ companyId: tallyOutbox.companyId, n: count() })
      .from(tallyOutbox)
      .where(inArray(tallyOutbox.status, ['pending', 'picked']))
      .groupBy(tallyOutbox.companyId);
    return new Map(rows.map((row) => [row.companyId, row.n]));
  }

  private view(row: CompanyRow, pendingPush: number): Company {
    return {
      id: row.id,
      tallyName: row.tallyName,
      tallyGuid: row.tallyGuid,
      enabled: row.enabled,
      isDefault: row.isDefault,
      sort: row.sort,
      loaded: row.loadedAt !== null && Date.now() - row.loadedAt.getTime() < LOADED_MS,
      loadedAt: row.loadedAt?.toISOString() ?? null,
      lastSyncAt: row.lastSyncAt?.toISOString() ?? null,
      historySyncedAt: row.historySyncedAt?.toISOString() ?? null,
      pendingPush,
      snapshot: row.tallySnapshot,
      letterhead: letterheadOf(row),
      // Companies saved before the receipt ledgers existed fall back to Tally's usual names.
      tallyLedgers: {
        ...row.tallyLedgers,
        sales: (!row.tallyLedgers.sales || row.tallyLedgers.sales === 'Sales') ? DEFAULT_TALLY_LEDGERS.sales : row.tallyLedgers.sales,
        bank: row.tallyLedgers.bank ?? DEFAULT_TALLY_LEDGERS.bank!,
        cash: row.tallyLedgers.cash ?? DEFAULT_TALLY_LEDGERS.cash!,
      },
      tallyLists: row.tallyLists,
    };
  }
}

const auditView = (c: CompanyRow) => ({
  enabled: c.enabled,
  name: c.name,
  gstin: c.gstin,
  isDefault: c.isDefault,
  phone: c.phone,
  mobile: c.mobile,
  offMobile: c.offMobile,
  email: c.email,
});
