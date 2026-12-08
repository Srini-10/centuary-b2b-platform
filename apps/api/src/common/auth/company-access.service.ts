import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agentCompanies, companies, customerCompanies } from '../../database/schema/index.js';
import { AppError } from '../errors/app-error.js';
import type { TokenUser } from './tokens.service.js';

const CACHE_MS = 15_000;

// Which companies a user may work in: staff every enabled one, agents and customers those they are assigned to.
@Injectable()
export class CompanyAccessService {
  private readonly cache = new Map<string, { at: number; ids: string[] }>();

  constructor(@Inject(DB) private readonly db: Db) {}

  async resolve(user: TokenUser, header: string | string[] | undefined) {
    const companyIds = await this.allowed(user);
    // Customers work across every assigned company at once, so the header means nothing to them.
    if (user.kind === 'customer') return { companyId: null, companyIds };
    const wanted = Array.isArray(header) ? header[0] : header;
    if (!wanted) return { companyId: null, companyIds };
    if (!companyIds.includes(wanted)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return { companyId: wanted, companyIds };
  }

  // Assignment and company changes take effect within the cache's life.
  clear() {
    this.cache.clear();
  }

  private async queryCompanyRows(user: TokenUser) {
    if (user.kind === 'staff') {
      return this.db
        .select({ id: companies.id })
        .from(companies)
        .where(eq(companies.enabled, true))
        .orderBy(asc(companies.sort), asc(companies.createdAt));
    }
    if (user.kind === 'agent') {
      return this.db
        .select({ id: companies.id })
        .from(agentCompanies)
        .innerJoin(companies, eq(companies.id, agentCompanies.companyId))
        .where(and(eq(agentCompanies.agentId, user.partyId ?? ''), eq(companies.enabled, true)))
        .orderBy(asc(companies.sort), asc(companies.createdAt));
    }
    return this.db
      .select({ id: companies.id })
      .from(customerCompanies)
      .innerJoin(companies, eq(companies.id, customerCompanies.companyId))
      .where(and(eq(customerCompanies.customerId, user.partyId ?? ''), isNull(customerCompanies.removedAt), eq(companies.enabled, true)))
      .orderBy(asc(companies.sort), asc(companies.createdAt));
  }

  private async allowed(user: TokenUser) {
    const key = `${user.kind}:${user.partyId ?? 'staff'}`;
    const hit = this.cache.get(key);
    if (hit && hit.at > Date.now() - CACHE_MS) return hit.ids;
    const rows = await this.queryCompanyRows(user);
    const ids = rows.map((row) => row.id);
    this.cache.set(key, { at: Date.now(), ids });
    return ids;
  }
}
