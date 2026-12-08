import type {
  Agent,
  AgentCompaniesInput,
  AgentCreated,
  AgentDetail,
  AgentInput,
  AgentOptionList,
  AgentPage,
  AgentQuery,
  Credentials,
} from '@cz/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, exists, gte, ilike, inArray, isNull, lte, ne, or, type SQL, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import { CompanyAccessService } from '../../common/auth/company-access.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agentCompanies, agents, companies, customerCompanies, customers, users } from '../../database/schema/index.js';
import { type AgentSales, FiguresService } from '../figures/figures.service.js';

const MODULE = 'Agents';

const columns = {
  id: agents.id,
  userId: agents.userId,
  loginId: users.loginId,
  name: agents.name,
  agency: agents.agency,
  gstPan: agents.gstPan,
  mobile: agents.mobile,
  territory: agents.territory,
  address: agents.address,
  tallyLedgerGroup: agentCompanies.tallyLedgerGroup,
  deliveryPlace: sql<string>`coalesce(nullif(${agentCompanies.tallyDeliveryPlace}, ''), (
    SELECT o.delivery_place FROM app.orders o WHERE o.agent_id = ${agents.id} AND o.company_id = ${agentCompanies.companyId} AND o.delivery_place != '' ORDER BY o.placed_at DESC LIMIT 1
  ), '')`,
  transportName: sql<string>`coalesce(nullif(${agentCompanies.tallyTransportName}, ''), (
    SELECT o.transport FROM app.orders o WHERE o.agent_id = ${agents.id} AND o.company_id = ${agentCompanies.companyId} AND o.transport != '' ORDER BY o.placed_at DESC LIMIT 1
  ), '')`,
  status: users.status,
  joinedOn: agents.joinedOn,
};

// Login ids grow by number, so the list keeps the prototype's order: oldest agent first, new ones appended.
const byLoginId = [asc(sql`length(${users.loginId})`), asc(users.loginId)];

type AgentRow = Awaited<ReturnType<AgentsService['rows']>>[number];

const auditView = (agent: AgentInput) => ({
  name: agent.name,
  agency: agent.agency,
  gstPan: agent.gstPan,
  mobile: agent.mobile,
  territory: agent.territory,
  address: agent.address,
});

@Injectable()
export class AgentsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly credentials: CredentialsService,
    private readonly figures: FiguresService,
    private readonly audit: AuditService,
    private readonly access: CompanyAccessService,
  ) {}

  // Agents are one record each, listed in every company they work for.
  async list(query: AgentQuery, viewer: AuthUser): Promise<AgentPage> {
    const companyId = companyOf(viewer);
    const where = and(...this.filters(query, companyId));
    const [rows, [total], sales, counts] = await Promise.all([
      this.rows(this.db, where, companyId).offset(query.offset).limit(query.limit),
      this.db
        .select({ n: count() })
        .from(agents)
        .innerJoin(users, eq(users.id, agents.userId))
        .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
        .where(where),
      this.figures.agentSales([companyId]),
      this.customerCounts(companyId),
    ]);
    return { items: rows.map((row) => this.toAgent(row, sales.get(row.id), counts.get(row.id))), total: total?.n ?? 0 };
  }

  async options(viewer: AuthUser): Promise<AgentOptionList> {
    const companyId = companyOf(viewer);
    const [rows, grouped, creditorGrouped] = await Promise.all([
      this.db
        .select({ id: agents.id, name: agents.name, territory: agents.territory, status: users.status })
        .from(agents)
        .innerJoin(users, eq(users.id, agents.userId))
        .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
        .orderBy(...byLoginId),
      this.db
        .selectDistinct({ tallyLedgerGroup: customerCompanies.tallyLedgerGroup })
        .from(customerCompanies)
        .where(
          and(
            eq(customerCompanies.companyId, companyId),
            isNull(customerCompanies.removedAt),
            ne(customerCompanies.tallyLedgerGroup, ''),
          ),
        ),
      this.db
        .selectDistinct({ group: agentCompanies.tallyLedgerGroup })
        .from(agentCompanies)
        .where(and(eq(agentCompanies.companyId, companyId), ne(agentCompanies.tallyLedgerGroup, ''))),
    ]);
    const creditorGroups = [...new Set(creditorGrouped.map((row) => row.group).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b),
    );
    return {
      items: rows,
      territories: [...new Set(rows.map((row) => row.territory))],
      tallyLedgerGroups: grouped.map((row) => row.tallyLedgerGroup).sort((a, b) => a.localeCompare(b)),
      sundryCreditorGroups: creditorGroups.length > 0 ? creditorGroups : ['Sundry Creditors'],
    };
  }

  async detail(id: string, viewer: AuthUser): Promise<AgentDetail> {
    const companyId = companyOf(viewer);
    const ledger = this.figures.companyLedger([companyId]);
    const [row, sales, book, trend, standing, parties, companyIds] = await Promise.all([
      this.find(this.db, id, companyId),
      this.figures.agentSales([companyId], undefined, ledger),
      this.figures.agentBook(id, companyId, ledger),
      this.figures.trend({ agentId: id }, [companyId]),
      this.figures.customerStanding([companyId], { ledger }),
      this.db
        .select({ id: customers.id, business: customers.business, city: customers.city })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(
          customerCompanies,
          and(
            eq(customerCompanies.customerId, customers.id),
            eq(customerCompanies.companyId, companyId),
            eq(customerCompanies.agentId, id),
            isNull(customerCompanies.removedAt),
          ),
        )
        .orderBy(...byLoginId),
      this.companyIds(this.db, id),
    ]);
    const agentSales = sales.get(id);
    return {
      ...this.toAgent(row, agentSales, parties.length),
      companyIds,
      orders: agentSales?.orders ?? 0,
      ...book,
      parties: parties.length,
      trend,
      customers: parties.map((party) => ({ ...party, orders: standing.get(party.id)?.orders ?? 0 })),
    };
  }

  create(actor: AuthUser, input: AgentInput): Promise<AgentCreated> {
    return this.db.transaction(async (tx) => {
      const loginId = await this.credentials.nextLoginId(tx, 'agent');
      const { password, passwordHash } = await this.credentials.temporaryPassword('agent');
      const [user] = await tx
        .insert(users)
        .values({ kind: 'agent', loginId, passwordHash })
        .returning({ id: users.id });
      const [agent] = await tx
        .insert(agents)
        .values({ ...input, userId: user!.id })
        .returning({ id: agents.id });
      await tx.insert(agentCompanies).values({ agentId: agent!.id, companyId: companyOf(actor) });
      await this.audit.record(tx, actor, created(MODULE, input.name));
      return {
        agent: this.toAgent(await this.find(tx, agent!.id, companyOf(actor))),
        credentials: { loginId, password },
      };
    });
  }

  update(actor: AuthUser, id: string, input: AgentInput): Promise<Agent> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const before = await this.find(tx, id, companyId);
      await tx.update(agents).set(input).where(eq(agents.id, id));
      await this.audit.record(tx, actor, changed(MODULE, input.name, auditView(before), auditView(input)));
      return this.toAgent(
        await this.find(tx, id, companyId),
        undefined,
        (await this.customerCounts(companyId)).get(id),
      );
    });
  }

  resetPassword(actor: AuthUser, id: string): Promise<Credentials> {
    return this.db.transaction(async (tx) => {
      const agent = await this.find(tx, id, companyOf(actor));
      const password = await this.credentials.resetPassword(tx, agent.userId, 'agent');
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: 'Reset password',
        ref: agent.name,
        before: '—',
        after: 'Temporary password issued',
      });
      return { loginId: agent.loginId, password };
    });
  }

  setActive(actor: AuthUser, id: string, active: boolean): Promise<Agent> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const agent = await this.find(tx, id, companyId);
      await this.credentials.setActive(tx, agent.userId, active);
      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          agent.name,
          { status: agent.status },
          { status: active ? 'active' : 'inactive' },
          'Activate/Deactivate',
        ),
      );
      return this.toAgent(
        await this.find(tx, id, companyId),
        undefined,
        (await this.customerCounts(companyId)).get(id),
      );
    });
  }

  // The companies an agent works for; one they still have customers in cannot be taken away.
  async setCompanies(actor: AuthUser, id: string, input: AgentCompaniesInput): Promise<AgentDetail> {
    await this.db.transaction(async (tx) => {
      const agent = await this.find(tx, id, companyOf(actor));
      const wanted = [...new Set(input.companyIds)];
      if (!wanted.length)
        throw new AppError('validation_failed', 400, 'Keep at least one company.', [
          { path: 'companyIds', message: 'Keep at least one company' },
        ]);
      const known = await tx
        .select({ id: companies.id, name: companies.name, tallyName: companies.tallyName })
        .from(companies)
        .where(inArray(companies.id, wanted));
      if (known.length !== wanted.length) throw notFound('Company');
      const before = await this.companyIds(tx, id);
      const dropped = before.filter((companyId) => !wanted.includes(companyId));
      const [busy] = dropped.length
        ? await tx
            .select({ companyId: customerCompanies.companyId, name: companies.name, tallyName: companies.tallyName })
            .from(customerCompanies)
            .innerJoin(companies, eq(companies.id, customerCompanies.companyId))
            .where(
              and(
                eq(customerCompanies.agentId, id),
                inArray(customerCompanies.companyId, dropped),
                isNull(customerCompanies.removedAt),
              ),
            )
            .limit(1)
        : [];
      if (busy)
        throw new AppError(
          'conflict',
          409,
          `${agent.name} still has customers in ${busy.name || busy.tallyName}; move them to another agent first.`,
        );
      if (dropped.length)
        await tx
          .delete(agentCompanies)
          .where(and(eq(agentCompanies.agentId, id), inArray(agentCompanies.companyId, dropped)));
      const added = wanted.filter((companyId) => !before.includes(companyId));
      if (added.length) await tx.insert(agentCompanies).values(added.map((companyId) => ({ agentId: id, companyId })));
      const names = (ids: string[]) =>
        known
          .filter((c) => ids.includes(c.id))
          .map((c) => c.name || c.tallyName)
          .join(', ') || '—';
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: 'Companies',
        ref: agent.name,
        before: dropped.length ? `removed ${names(dropped)}` : '—',
        after: added.length ? `added ${names(added)}` : '—',
      });
    });
    this.access.clear();
    return this.detail(id, actor);
  }

  // An agent outside the company the office works in is as absent as an unknown one.
  async find(db: DbOrTx, id: string, companyId: string) {
    const [row] = await this.rows(db, eq(agents.id, id), companyId);
    if (!row) throw notFound('Agent');
    return row;
  }

  private companyIds(db: DbOrTx, id: string) {
    return db
      .select({ companyId: agentCompanies.companyId })
      .from(agentCompanies)
      .where(eq(agentCompanies.agentId, id))
      .then((rows) => rows.map((row) => row.companyId));
  }

  private rows(db: DbOrTx, where: SQL | undefined, companyId: string) {
    return db
      .select(columns)
      .from(agents)
      .innerJoin(users, eq(users.id, agents.userId))
      .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
      .where(where)
      .orderBy(...byLoginId)
      .$dynamic();
  }

  private filters(query: AgentQuery, companyId: string): SQL[] {
    const where: SQL[] = [];
    if (query.q) {
      const like = `%${query.q}%`;
      where.push(
        or(
          ilike(agents.name, like),
          ilike(agents.mobile, like),
          ilike(users.loginId, like),
          ilike(agents.territory, like),
          ilike(agents.agency, like),
        )!,
      );
    }
    if (query.ids) where.push(inArray(agents.id, query.ids.split(',')));
    if (query.territory) where.push(eq(agents.territory, query.territory));
    if (query.sundryCreditorGroup) {
      where.push(sql`lower(${agentCompanies.tallyLedgerGroup}) = ${query.sundryCreditorGroup.trim().toLowerCase()}`);
    }
    if (query.tallyLedgerGroup) {
      // Agents are not Tally ledgers of their own: an agent belongs to a group through the customers it handles there.
      where.push(
        exists(
          this.db
            .select({ customerId: customerCompanies.customerId })
            .from(customerCompanies)
            .where(
              and(
                eq(customerCompanies.agentId, agents.id),
                eq(customerCompanies.companyId, companyId),
                isNull(customerCompanies.removedAt),
                sql`lower(${customerCompanies.tallyLedgerGroup}) = ${query.tallyLedgerGroup.trim().toLowerCase()}`,
              ),
            ),
        ),
      );
    }
    if (query.status) where.push(eq(users.status, query.status));
    if (query.joinedFrom) where.push(gte(agents.joinedOn, query.joinedFrom));
    if (query.joinedTo) where.push(lte(agents.joinedOn, query.joinedTo));
    return where;
  }

  private async customerCounts(companyId: string) {
    const rows = await this.db
      .select({ agentId: customerCompanies.agentId, n: count() })
      .from(customerCompanies)
      .where(and(eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)))
      .groupBy(customerCompanies.agentId);
    return new Map(rows.map((row) => [row.agentId!, row.n]));
  }

  private toAgent(row: AgentRow, sales?: AgentSales, customerCount = 0): Agent {
    const { userId: _, ...agent } = row;
    return { ...agent, customerCount, mtdSales: sales?.mtd ?? 0, ytdSales: sales?.ytd ?? 0 };
  }
}
