import type {
  Credentials,
  Customer,
  CustomerCreate,
  CustomerCompaniesInput,
  CustomerCompany,
  CustomerCreated,
  CustomerDetail,
  CustomerPage,
  CustomerQuery,
} from '@cz/contracts';
import { istDate } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, ilike, inArray, isNotNull, isNull, ne, or, type SQL, sql } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import { CompanyAccessService } from '../../common/auth/company-access.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db, DbOrTx, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agentCompanies,
  agents,
  companies,
  customerCompanies,
  customers,
  invoices,
  orders,
  tallyParties,
  users,
} from '../../database/schema/index.js';
import { type CustomerStanding, FiguresService, NO_STANDING } from '../figures/figures.service.js';

const MODULE = 'Customers';

const columns = {
  id: customers.id,
  userId: customers.userId,
  loginId: users.loginId,
  business: customers.business,
  contact: customers.contact,
  mobile: customers.mobile,
  email: customers.email,
  gstNo: customers.gstNo,
  city: customers.city,
  address: customers.address,
  // The customer's agent in the company the office is working in.
  agentId: customerCompanies.agentId,
  agentName: agents.name,
  tallyLedgerGroup: customerCompanies.tallyLedgerGroup,
  deliveryPlace: customerCompanies.tallyDeliveryPlace,
  transportName: sql<string>`coalesce(nullif(${customerCompanies.tallyTransportName}, ''), (
    SELECT o.transport FROM app.orders o WHERE o.customer_id = ${customers.id} AND o.company_id = ${customerCompanies.companyId} AND o.transport != '' ORDER BY o.placed_at DESC LIMIT 1
  ), '')`,
  status: users.status,
  createdAt: customers.createdAt,
};

const byLoginId = [asc(sql`length(${users.loginId})`), asc(users.loginId)];

// The customer's live assignment to one company.
const assignedIn = (companyId: string) =>
  and(
    eq(customerCompanies.customerId, customers.id),
    eq(customerCompanies.companyId, companyId),
    isNull(customerCompanies.removedAt),
  );

function stripTrailingDashes(text: string): string {
  let end = text.length;
  while (end > 0 && /[\s–-]/.test(text[end - 1]!)) end -= 1;
  return text.slice(0, end);
}

// The prototype keeps the city as the last part of the address; strip Tally postal prefixes like "Post : Erode-638115" -> "Erode".
export const cityOf = (address: string) => {
  const tail = address.split(',').pop()?.trim() ?? '';
  if (!tail) return '—';
  if (!/^post\s*:/i.test(tail)) return tail;
  const withoutPrefix = tail.replace(/^post\s*:\s*/i, '');
  const withoutPin = withoutPrefix.replace(/\b\d{6}\b/g, '');
  const cleaned = stripTrailingDashes(withoutPin).trim();
  return cleaned || tail || '—';
};

const blankToNull = (value: string) => value.trim() || null;

type CustomerRow = Awaited<ReturnType<CustomersService['rows']>>[number];

@Injectable()
export class CustomersService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly credentials: CredentialsService,
    private readonly figures: FiguresService,
    private readonly audit: AuditService,
    private readonly access: CompanyAccessService,
  ) {}

  // A customer is one record, listed in every company it is assigned to with that company's agent and figures.
  async list(query: CustomerQuery, viewer: AuthUser): Promise<CustomerPage> {
    const companyId = companyOf(viewer);
    const where = and(...this.filters(query));
    const [rows, [total]] = await Promise.all([
      this.rows(this.db, where, companyId).offset(query.offset).limit(query.limit),
      this.db
        .select({ n: count() })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(customerCompanies, assignedIn(companyId))
        .where(where),
    ]);
    // Figures for this page's customers only, not the whole company's book.
    const standing = await this.figures.customerStanding([companyId], { customers: rows.map((row) => row.id) });
    return { items: rows.map((row) => this.toCustomer(row, standing.get(row.id))), total: total?.n ?? 0 };
  }

  async options(viewer: AuthUser) {
    const companyId = companyOf(viewer);
    const [rows, grouped] = await Promise.all([
      this.db
        .select({ id: customers.id, business: customers.business, city: customers.city })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(customerCompanies, assignedIn(companyId))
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
    ]);
    return {
      items: rows,
      tallyLedgerGroups: grouped.map((row) => row.tallyLedgerGroup).sort((a, b) => a.localeCompare(b)),
    };
  }

  async exportCsv(query: CustomerQuery, viewer: AuthUser) {
    const companyId = companyOf(viewer);
    const [rows, standing] = await Promise.all([
      this.rows(this.db, and(...this.filters(query)), companyId),
      this.figures.customerStanding([companyId]),
    ]);
    const header = [
      'Login ID',
      'Business',
      'Contact',
      'Mobile',
      'Email',
      'GST no.',
      'City',
      'Address',
      'Category',
      'Agent',
      'Outstanding',
      'Payment',
      'Status',
      'Created',
    ];
    const lines = rows.map((row) => {
      const figures = standing.get(row.id) ?? NO_STANDING;
      return [
        row.loginId,
        row.business,
        row.contact,
        row.mobile,
        row.email ?? '',
        row.gstNo ?? '',
        row.city,
        row.address,
        row.agentId ? 'Agent' : 'Direct',
        row.agentName ?? '',
        String(figures.outstanding),
        figures.latePayer ? 'Late payer' : 'On time',
        row.status === 'active' ? 'Active' : 'Inactive',
        istDate(row.createdAt.getTime()),
      ];
    });
    return [header, ...lines].map((cells) => cells.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  async detail(id: string, viewer: AuthUser): Promise<CustomerDetail> {
    const companyId = companyOf(viewer);
    const ids = [companyId];
    const [row, standing, topProducts, trend, orderHistory, invoiceRows, assignments, creditDays] = await Promise.all([
      this.find(this.db, id, companyId),
      this.figures.customerStanding(ids, { customers: [id] }),
      this.figures.customerTopProducts(id, ids, 10),
      this.figures.trend({ customerId: id }, ids),
      this.figures.orderHistory(id, ids),
      this.figures.invoices(id, ids),
      this.assignments(this.db, id),
      this.figures.creditDays(companyId),
    ]);
    const figures = standing.get(id) ?? NO_STANDING;
    return {
      ...this.toCustomer(row, figures),
      orders: figures.orders,
      avgPaymentDays: figures.avgPaymentDays,
      creditDays,
      lateInvoices: figures.lateInvoices,
      topProducts,
      trend,
      orderHistory,
      invoices: invoiceRows,
      companies: assignments,
    };
  }

  // Tally owns the party master. What the office does here is link the Sundry Debtor Tally reported and give it a login; the
  // name, GSTIN, phone and address arrive from that ledger and are never typed on the platform.
  create(actor: AuthUser, input: CustomerCreate): Promise<CustomerCreated> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const [party] = await tx
        .select()
        .from(tallyParties)
        .where(
          and(
            eq(tallyParties.id, input.tallyPartyId),
            eq(tallyParties.companyId, companyId),
            isNull(tallyParties.customerId),
          ),
        )
        .for('update');
      if (!party)
        throw new AppError(
          'conflict',
          409,
          'That party is no longer waiting to be linked. Sync the ledgers from Tally, or choose a party the platform has not linked yet.',
        );
      if (input.agentId) await this.activeAgent(tx, input.agentId, companyId);
      const loginId = await this.credentials.nextLoginId(tx, 'customer');
      const { password, passwordHash } = await this.credentials.temporaryPassword('customer');
      const email = blankToNull(input.email) || blankToNull(party.email);
      const address = party.address || [party.contact, party.state, party.pin].filter(Boolean).join(', ');
      const [user] = await tx
        .insert(users)
        .values({ kind: 'customer', loginId, email, passwordHash })
        .returning({ id: users.id });
      const [customer] = await tx
        .insert(customers)
        .values({
          userId: user!.id,
          business: party.mailingName || party.name,
          contact: party.contact,
          mobile: party.mobile || '—',
          email,
          gstNo: blankToNull(party.gstin),
          city: cityOf(address),
          address,
        })
        .returning({ id: customers.id });
      // A new customer belongs to the company it was created in, with the agent chosen there.
      await tx
        .insert(customerCompanies)
        .values({ customerId: customer!.id, companyId, agentId: input.agentId, tallyLedgerName: party.name });
      // Brings the ledger's GUID, alter id and group onto the assignment, so later syncs update this ledger instead of creating a duplicate.
      await this.linkParty(tx, customer!.id, companyId, party.id);
      await this.audit.record(tx, actor, created(MODULE, `${party.name} — linked to its Tally ledger`));
      return {
        customer: this.toCustomer(await this.find(tx, customer!.id, companyId)),
        credentials: { loginId, password },
      };
    });
  }

  resetPassword(actor: AuthUser, id: string): Promise<Credentials> {
    return this.db.transaction(async (tx) => {
      const customer = await this.find(tx, id, companyOf(actor));
      const password = await this.credentials.resetPassword(tx, customer.userId, 'customer');
      await this.audit.record(tx, actor, {
        module: MODULE,
        action: 'Reset password',
        ref: customer.business,
        before: '—',
        after: 'Temporary password issued',
      });
      return { loginId: customer.loginId, password };
    });
  }

  setActive(actor: AuthUser, id: string, active: boolean): Promise<Customer> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const customer = await this.find(tx, id, companyId);
      await this.credentials.setActive(tx, customer.userId, active);
      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          customer.business,
          { status: customer.status },
          { status: active ? 'active' : 'inactive' },
          'Activate/Deactivate',
        ),
      );
      return this.toCustomer(
        await this.find(tx, id, companyId),
        (await this.figures.customerStanding([companyId], { customers: [id] })).get(id),
      );
    });
  }

  transfer(actor: AuthUser, id: string, agentId: string): Promise<Customer> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const customer = await this.find(tx, id, companyId);
      if (customer.agentId === agentId) throw new AppError('conflict', 409, 'Choose a different agent.');
      const agent = await this.activeAgent(tx, agentId, companyId);
      await tx
        .update(customerCompanies)
        .set({ agentId })
        .where(and(eq(customerCompanies.customerId, id), eq(customerCompanies.companyId, companyId)));
      // The customer's orders in this company move with them, as in the prototype.
      await tx
        .update(orders)
        .set({ agentId })
        .where(and(eq(orders.customerId, id), eq(orders.companyId, companyId)));
      await this.audit.record(
        tx,
        actor,
        changed(
          MODULE,
          customer.business,
          { agent: customer.agentName ?? 'Direct party' },
          { agent: agent.name },
          'Transfer',
        ),
      );
      return this.toCustomer(
        await this.find(tx, id, companyId),
        (await this.figures.customerStanding([companyId], { customers: [id] })).get(id),
      );
    });
  }

  private async assertCanRemoveCompany(
    tx: Tx,
    id: string,
    customerBusiness: string,
    companyId: string,
    label: (cid: string) => string,
  ) {
    const [busy] = await tx
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.customerId, id), eq(orders.companyId, companyId)));
    const [billed] = await tx
      .select({ n: count() })
      .from(invoices)
      .where(and(eq(invoices.customerId, id), eq(invoices.companyId, companyId)));
    if ((busy?.n ?? 0) + (billed?.n ?? 0) > 0) {
      throw new AppError(
        'conflict',
        409,
        `${customerBusiness} has orders in ${label(companyId) || 'that company'}, so it stays assigned there.`,
      );
    }
  }

  private async removeUnwantedCompanies(
    tx: Tx,
    id: string,
    customerBusiness: string,
    current: (typeof customerCompanies.$inferSelect)[],
    wanted: Map<string, string | null>,
    label: (cid: string) => string,
    changes: string[],
  ) {
    const toRemove = current.filter((r) => !r.removedAt && !wanted.has(r.companyId));
    await toRemove.reduce<Promise<void>>(
      (chain, row) =>
        chain.then(async () => {
          await this.assertCanRemoveCompany(tx, id, customerBusiness, row.companyId, label);
          await tx
            .update(customerCompanies)
            .set({ removedAt: new Date() })
            .where(and(eq(customerCompanies.customerId, id), eq(customerCompanies.companyId, row.companyId)));
          changes.push(`removed ${label(row.companyId)}`);
        }),
      Promise.resolve(),
    );
  }

  private async applySingleWantedCompany(
    opts: {
      tx: Tx;
      id: string;
      customerBusiness: string;
      current: (typeof customerCompanies.$inferSelect)[];
      items: CustomerCompaniesInput['items'];
      label: (cid: string) => string;
      changes: string[];
    },
    companyId: string,
    agentId: string | null,
  ) {
    const { tx, id, customerBusiness, current, items, label, changes } = opts;
    const existing = current.find((r) => r.companyId === companyId);
    if (!existing) {
      await tx
        .insert(customerCompanies)
        .values({ customerId: id, companyId, agentId, tallyLedgerName: customerBusiness });
      if (!items.find((item) => item.companyId === companyId)?.tallyPartyId) {
        await enqueue(tx, companyId, 'ledger', id);
      }
      changes.push(`added ${label(companyId)}`);
      return;
    }
    if (!existing.removedAt && existing.agentId === agentId) return;
    await tx
      .update(customerCompanies)
      .set({ agentId, removedAt: null })
      .where(and(eq(customerCompanies.customerId, id), eq(customerCompanies.companyId, companyId)));
    if (existing.removedAt) await enqueue(tx, companyId, 'ledger', id);
    if (existing.agentId !== agentId) {
      await tx
        .update(orders)
        .set({ agentId })
        .where(and(eq(orders.customerId, id), eq(orders.companyId, companyId)));
    }
    changes.push(existing.removedAt ? `added ${label(companyId)}` : `agent changed in ${label(companyId)}`);
  }

  private async applyWantedCompanies(opts: {
    tx: Tx;
    id: string;
    customerBusiness: string;
    current: (typeof customerCompanies.$inferSelect)[];
    wanted: Map<string, string | null>;
    items: CustomerCompaniesInput['items'];
    label: (cid: string) => string;
    changes: string[];
  }) {
    await [...opts.wanted.entries()].reduce(
      (chain, [companyId, agentId]) => chain.then(() => this.applySingleWantedCompany(opts, companyId, agentId)),
      Promise.resolve(),
    );
  }

  // The companies a customer buys from, each with its agent there; a company it has orders or invoices in cannot be taken away.
  async setCompanies(actor: AuthUser, id: string, input: CustomerCompaniesInput): Promise<CustomerDetail> {
    await this.db.transaction(async (tx) => {
      const customer = await this.find(tx, id, companyOf(actor));
      const wanted = new Map(input.items.map((item) => [item.companyId, item.agentId]));
      if (!wanted.size)
        throw new AppError('validation_failed', 400, 'Keep at least one company.', [
          { path: 'items', message: 'Keep at least one company' },
        ]);
      const known = await tx
        .select({ id: companies.id, name: companies.name, tallyName: companies.tallyName })
        .from(companies)
        .where(inArray(companies.id, [...wanted.keys()]));
      if (known.length !== wanted.size) throw notFound('Company');
      const label = (companyId: string) => {
        const company = known.find((c) => c.id === companyId);
        return company?.tallyName ?? '';
      };
      await [...wanted.entries()].reduce(
        (chain, [companyId, agentId]) =>
          chain.then(async () => {
            if (agentId) await this.activeAgent(tx, agentId, companyId);
          }),
        Promise.resolve(),
      );
      const current = await tx.select().from(customerCompanies).where(eq(customerCompanies.customerId, id));
      const changes: string[] = [];
      await this.removeUnwantedCompanies(tx, id, customer.business, current, wanted, label, changes);
      await this.applyWantedCompanies({ tx, id, customerBusiness: customer.business, current, wanted, items: input.items, label, changes });
      await input.items.reduce(
        (chain, item) =>
          chain.then(async () => {
            if (item.tallyPartyId) {
              changes.push(`linked Tally ledger ${await this.linkParty(tx, id, item.companyId, item.tallyPartyId)}`);
            }
          }),
        Promise.resolve(),
      );
      if (changes.length)
        await this.audit.record(tx, actor, {
          module: MODULE,
          action: 'Companies',
          ref: customer.business,
          before: '—',
          after: changes.join(' · ').slice(0, 200),
        });
    });
    this.access.clear();
    return this.detail(id, actor);
  }

  // A Sundry Debtor staged from Tally is linked to the customer's assignment in its company, bringing the details Tally keeps.
  private async linkParty(tx: Tx, customerId: string, companyId: string, tallyPartyId: string) {
    const [party] = await tx
      .select()
      .from(tallyParties)
      .where(
        and(eq(tallyParties.id, tallyPartyId), eq(tallyParties.companyId, companyId), isNull(tallyParties.customerId)),
      )
      .for('update');
    if (!party) throw notFound('Tally party');
    const [taken] = await tx
      .select({ customerId: customerCompanies.customerId })
      .from(customerCompanies)
      .where(and(eq(customerCompanies.companyId, companyId), eq(customerCompanies.tallyGuid, party.tallyGuid)));
    if (taken && taken.customerId !== customerId)
      throw new AppError('conflict', 409, `${party.name} is already linked to another customer.`);
    await tx
      .update(customerCompanies)
      .set({
        tallyGuid: party.tallyGuid,
        tallyLedgerName: party.name,
        tallyAlterId: party.tallyAlterId,
        tallySyncedAt: new Date(),
        // A party staged before the platform kept groups holds none; don't let that erase the group already read.
        ...(party.tallyLedgerGroup ? { tallyLedgerGroup: party.tallyLedgerGroup } : {}),
        // The party's own Delivery Place and Transport Name come with it, so orders start from the ledger's own values.
        // Tally wins for both fields, including when cleared to empty string.
        ...(party.deliveryPlace !== undefined ? { tallyDeliveryPlace: party.deliveryPlace } : {}),
        ...(party.transportName !== undefined ? { tallyTransportName: party.transportName } : {}),
      })
      .where(and(eq(customerCompanies.customerId, customerId), eq(customerCompanies.companyId, companyId)));
    const [before] = await tx.select().from(customers).where(eq(customers.id, customerId));
    const address = party.address || before!.address;
    await tx
      .update(customers)
      .set({
        gstNo: party.gstin || before!.gstNo,
        address,
        city: cityOf(address),
        contact: party.contact || before!.contact,
        mobile: party.mobile || before!.mobile,
      })
      .where(eq(customers.id, customerId));
    await tx.update(tallyParties).set({ customerId }).where(eq(tallyParties.id, party.id));
    return party.name;
  }

  // A customer outside the company the office works in is as absent as an unknown one.
  async find(db: DbOrTx, id: string, companyId: string) {
    const [row] = await this.rows(db, eq(customers.id, id), companyId);
    if (!row) throw notFound('Customer');
    return row;
  }

  private assignments(db: DbOrTx, id: string): Promise<CustomerCompany[]> {
    return db
      .select({
        companyId: customerCompanies.companyId,
        companyName: companies.tallyName,
        agentId: customerCompanies.agentId,
        agentName: agents.name,
        tallyLedgerName: customerCompanies.tallyLedgerName,
        tallyLedgerGroup: customerCompanies.tallyLedgerGroup,
        tallyGuid: customerCompanies.tallyGuid,
        tallySyncedAt: customerCompanies.tallySyncedAt,
      })
      .from(customerCompanies)
      .innerJoin(companies, eq(companies.id, customerCompanies.companyId))
      .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
      .where(and(eq(customerCompanies.customerId, id), isNull(customerCompanies.removedAt)))
      .orderBy(asc(companies.sort), asc(companies.createdAt))
      .then((rows) => rows.map((row) => ({ ...row, tallySyncedAt: row.tallySyncedAt?.toISOString() ?? null })));
  }

  private rows(db: DbOrTx, where: SQL | undefined, companyId: string) {
    return db
      .select(columns)
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .innerJoin(customerCompanies, assignedIn(companyId))
      .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
      .where(where)
      .orderBy(...byLoginId)
      .$dynamic();
  }

  private filters(query: CustomerQuery): SQL[] {
    const where: SQL[] = [];
    if (query.q) {
      const like = `%${query.q}%`;
      where.push(
        or(
          ilike(customers.business, like),
          ilike(customers.contact, like),
          ilike(customers.city, like),
          ilike(customers.gstNo, like),
        )!,
      );
    }
    if (query.type)
      where.push(query.type === 'agent' ? isNotNull(customerCompanies.agentId) : isNull(customerCompanies.agentId));
    if (query.agentIds) where.push(inArray(customerCompanies.agentId, query.agentIds.split(',')));
    if (query.tallyLedgerGroup)
      where.push(sql`lower(${customerCompanies.tallyLedgerGroup}) = ${query.tallyLedgerGroup.trim().toLowerCase()}`);
    if (query.customerId) where.push(eq(customers.id, query.customerId));
    if (query.status) where.push(eq(users.status, query.status));
    return where;
  }

  // The agent must be active and work for the company the customer is assigned to.
  private async activeAgent(db: DbOrTx, agentId: string, companyId: string) {
    const [agent] = await db
      .select({ name: agents.name, status: users.status })
      .from(agents)
      .innerJoin(users, eq(users.id, agents.userId))
      .innerJoin(agentCompanies, and(eq(agentCompanies.agentId, agents.id), eq(agentCompanies.companyId, companyId)))
      .where(eq(agents.id, agentId));
    if (agent?.status !== 'active')
      throw new AppError('validation_failed', 400, 'Choose an active agent.', [
        { path: 'agentId', message: 'Choose an active agent' },
      ]);
    return agent;
  }

  private toCustomer(row: CustomerRow, figures: CustomerStanding = NO_STANDING): Customer {
    const { userId: _, createdAt, ...customer } = row;
    return {
      ...customer,
      createdAt: createdAt.toISOString(),
      outstanding: figures.outstanding,
      latePayer: figures.latePayer,
    };
  }
}

// Spreadsheet apps run cells that start with = + - @ as formulas, so those are quoted as text.
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
