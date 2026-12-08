import type {
  MyRequests,
  PricelistInput,
  PricelistPage,
  PricelistQuery,
  PricelistRequest,
  PricelistStatusInput,
  SampleInput,
  SamplePage,
  SampleQuery,
  SampleRequest,
  SampleStatusInput,
} from '@cz/contracts';
import { fyQuarterStart, type PricelistStatus, type SampleStatus } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, inArray, isNull, type SQL, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { type AuthUser, companiesOf, companyOf, partyOf, readScope } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { type Db, type DbOrTx, reads, type Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agents,
  categories,
  customerCompanies,
  customers,
  pricelistRequests,
  products,
  sampleRequests,
  type SentPricelist,
  users,
} from '../../database/schema/index.js';

export const sampleRef = (number: number) => `SMP-${number}`;
export const pricelistRef = (number: number) => `PL-${number}`;

// Each status moves one step on; a request can be turned down only while it waits.
const SAMPLE_NEXT: Partial<Record<SampleStatus, SampleStatus[]>> = {
  Requested: ['Approved', 'Rejected'],
  Approved: ['Dispatched'],
  Dispatched: ['Closed'],
};
const PRICELIST_NEXT: Partial<Record<PricelistStatus, PricelistStatus[]>> = {
  Requested: ['Sent', 'Rejected'],
  Sent: ['Closed'],
};

type SampleRow = typeof sampleRequests.$inferSelect;
type PricelistRow = typeof pricelistRequests.$inferSelect;
interface CustomerDetails {
  business: string;
  contact: string;
  mobile: string;
  city: string;
  address: string;
}
interface AgentDetails {
  name: string;
  mobile: string;
  address: string;
}
interface ProductDetails {
  name: string;
  price: number;
  unit: string;
  shortNo: string;
}
interface Names {
  customers: Map<string, CustomerDetails>;
  agents: Map<string, AgentDetails>;
  products: Map<string, ProductDetails>;
  categories: Map<string, string>;
}

const dayOf = (at: AnyPgColumn) => sql`(${at} at time zone 'Asia/Kolkata')::date`;
const fieldError = (path: string, message: string) =>
  new AppError('validation_failed', 400, `${message}.`, [{ path, message }]);

// An agent's requests in the company they work in; a customer's in every company it buys from.
const own = (user: AuthUser, t: typeof sampleRequests | typeof pricelistRequests) =>
  user.role === 'agent'
    ? and(eq(t.agentId, partyOf(user)), eq(t.companyId, companyOf(user)))
    : and(eq(t.customerId, partyOf(user)), readScope(user, t.companyId));

// The chosen ids grouped by the company that owns each, in the order they were chosen.
function byCompany(ids: string[], owners: { id: string; companyId: string }[]) {
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const companyId = owners.find((o) => o.id === id)!.companyId;
    groups.set(companyId, [...(groups.get(companyId) ?? []), id]);
  }
  return groups;
}

@Injectable()
export class RequestsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async samplePage(query: SampleQuery, viewer: AuthUser, now = Date.now()): Promise<SamplePage> {
    const office = eq(sampleRequests.companyId, companyOf(viewer));
    const where: SQL[] = [office];
    if (query.status) where.push(eq(sampleRequests.status, query.status));
    if (query.agentId) where.push(eq(sampleRequests.agentId, query.agentId));
    const [rows, [open], [sent], [requested]] = await Promise.all([
      this.db
        .select()
        .from(sampleRequests)
        .where(and(...where))
        .orderBy(desc(sampleRequests.createdAt)),
      this.db
        .select({ n: count() })
        .from(sampleRequests)
        .where(and(office, eq(sampleRequests.status, 'Requested'))),
      this.db
        .select({ n: count() })
        .from(sampleRequests)
        .where(
          and(
            office,
            inArray(sampleRequests.status, ['Dispatched', 'Closed']),
            gte(dayOf(sampleRequests.dispatchedAt), fyQuarterStart(now)),
          ),
        ),
      this.db
        .select({ n: sql<number>`coalesce(sum(cardinality(${sampleRequests.productIds})), 0)::int` })
        .from(sampleRequests)
        .where(office),
    ]);
    const names = await this.names(this.db, rows);
    // The search reads names and fabrics, which live outside the row, so it filters the mapped list.
    const items = rows
      .map((r) => this.toSample(r, names))
      .filter((s) =>
        matches(query.q, [s.ref, s.forSelf ? `self ${s.agentName}` : s.business, ...s.products.map((p) => p.name)]),
      );
    return {
      items: items.slice(query.offset, query.offset + query.limit),
      total: items.length,
      open: open?.n ?? 0,
      sentThisQuarter: sent?.n ?? 0,
      qualitiesRequested: requested?.n ?? 0,
    };
  }

  async pricelistPage(query: PricelistQuery, viewer: AuthUser, now = Date.now()): Promise<PricelistPage> {
    const companyId = companyOf(viewer);
    const office = eq(pricelistRequests.companyId, companyId);
    const where: SQL[] = [office];
    if (query.status) where.push(eq(pricelistRequests.status, query.status));
    if (query.agentId) where.push(eq(pricelistRequests.agentId, query.agentId));
    const [rows, [open], [sent], [priced]] = await Promise.all([
      this.db
        .select()
        .from(pricelistRequests)
        .where(and(...where))
        .orderBy(desc(pricelistRequests.createdAt)),
      this.db
        .select({ n: count() })
        .from(pricelistRequests)
        .where(and(office, eq(pricelistRequests.status, 'Requested'))),
      this.db
        .select({ n: count() })
        .from(pricelistRequests)
        .where(
          and(
            office,
            inArray(pricelistRequests.status, ['Sent', 'Closed']),
            gte(dayOf(pricelistRequests.sentAt), fyQuarterStart(now)),
          ),
        ),
      this.db
        .select({ n: count() })
        .from(products)
        .where(and(eq(products.companyId, companyId), eq(products.active, true), isNull(products.deletedAt))),
    ]);
    const names = await this.names(this.db, rows);
    const items = rows
      .map((r) => this.toPricelist(r, names))
      .filter((p) =>
        matches(query.q, [
          p.ref,
          p.forSelf ? `self ${p.agentName}` : p.business,
          ...(p.categories.length ? p.categories.map((c) => c.name) : ['All categories']),
        ]),
      );
    return {
      items: items.slice(query.offset, query.offset + query.limit),
      total: items.length,
      open: open?.n ?? 0,
      sentThisQuarter: sent?.n ?? 0,
      qualitiesPriced: priced?.n ?? 0,
    };
  }

  setSampleStatus(actor: AuthUser, id: string, input: SampleStatusInput): Promise<SampleRequest> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(sampleRequests)
        .where(and(eq(sampleRequests.id, id), eq(sampleRequests.companyId, companyOf(actor))))
        .for('update');
      if (!row) throw notFound('Sample request');
      if (!SAMPLE_NEXT[row.status]?.includes(input.status))
        throw stepError(sampleRef(row.number), row.status, input.status);
      await tx
        .update(sampleRequests)
        .set({ status: input.status, dispatchedAt: input.status === 'Dispatched' ? new Date() : row.dispatchedAt })
        .where(eq(sampleRequests.id, id));
      await this.audit.record(
        tx,
        actor,
        changed(
          'Sample requests',
          sampleRef(row.number),
          { status: row.status },
          { status: input.status },
          'Sample status',
        ),
      );
      return this.toSample({ ...row, status: input.status }, await this.names(tx, [row]));
    });
  }

  // Marking a pricelist sent keeps the rate card exactly as it stood, for the requester to open.
  setPricelistStatus(actor: AuthUser, id: string, input: PricelistStatusInput): Promise<PricelistRequest> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(pricelistRequests)
        .where(and(eq(pricelistRequests.id, id), eq(pricelistRequests.companyId, companyOf(actor))))
        .for('update');
      if (!row) throw notFound('Pricelist request');
      if (!PRICELIST_NEXT[row.status]?.includes(input.status))
        throw stepError(pricelistRef(row.number), row.status, input.status);
      const sent =
        input.status === 'Sent'
          ? { sentAt: new Date(), sentList: await this.rateCard(tx, row.companyId, row.categoryIds) }
          : {};
      await tx
        .update(pricelistRequests)
        .set({ status: input.status, ...sent })
        .where(eq(pricelistRequests.id, id));
      await this.audit.record(
        tx,
        actor,
        changed(
          'Pricelist requests',
          pricelistRef(row.number),
          { status: row.status },
          { status: input.status },
          'Pricelist status',
        ),
      );
      return this.toPricelist({ ...row, status: input.status, ...sent }, await this.names(tx, [row]));
    });
  }

  // The company's rate card as it stands: active fabrics by category, the categories asked for or all of them.
  async rateCard(db: DbOrTx, companyId: string, categoryIds: string[]): Promise<SentPricelist> {
    const cats = await db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(
        and(
          eq(categories.companyId, companyId),
          isNull(categories.deletedAt),
          categoryIds.length ? inArray(categories.id, categoryIds) : undefined,
        ),
      )
      .orderBy(asc(categories.sort));
    const rows = await db
      .select({
        categoryId: products.categoryId,
        shortNo: products.shortNo,
        name: products.name,
        wth: products.wth,
        price: products.price,
        unit: products.unit,
        gstRate: products.gstRate,
      })
      .from(products)
      .where(and(eq(products.companyId, companyId), eq(products.active, true), isNull(products.deletedAt)))
      .orderBy(desc(products.createdAt), asc(products.shortNo));
    return {
      categories: cats
        .map((c) => ({
          name: c.name,
          products: rows.filter((p) => p.categoryId === c.id).map(({ categoryId: _, ...p }) => p),
        }))
        .filter((c) => c.products.length),
    };
  }

  // An agent sees what they raised and what their customers raised; a customer sees its own.
  async mine(user: AuthUser): Promise<MyRequests> {
    const [samples, pricelists] = await Promise.all([
      this.db.select().from(sampleRequests).where(own(user, sampleRequests)).orderBy(desc(sampleRequests.createdAt)),
      this.db
        .select()
        .from(pricelistRequests)
        .where(own(user, pricelistRequests))
        .orderBy(desc(pricelistRequests.createdAt)),
    ]);
    const names = await this.names(this.db, [...samples, ...pricelists]);
    return {
      samples: samples.map((r) => this.toSample(r, names)),
      pricelists: pricelists.map((r) => this.toPricelist(r, names)),
    };
  }

  // Fabrics from several of a customer's companies are filed as one request per company, as a cart is.
  requestSample(user: AuthUser, input: SampleInput): Promise<SampleRequest> {
    return this.db.transaction(async (tx) => {
      const ids = [...new Set(input.productIds)];
      const fabrics = await tx
        .select({ id: products.id, companyId: products.companyId })
        .from(products)
        .where(
          and(
            inArray(products.id, ids),
            eq(products.active, true),
            isNull(products.deletedAt),
            readScope(user, products.companyId),
          ),
        );
      if (fabrics.length !== ids.length) throw fieldError('productIds', 'Choose fabrics from the catalogue');
      const made: SampleRow[] = [];
      await [...byCompany(ids, fabrics).entries()].reduce(
        (chain, [companyId, productIds]) =>
          chain.then(async () => {
            const who = await this.requester(tx, user, input, companyId);
            const { rows } = await tx.execute<{ n: number }>(sql`select nextval('app.sample_seq')::int as n`);
            const [row] = await tx
              .insert(sampleRequests)
              .values({ ...who, companyId, number: rows[0]!.n, notes: input.notes, productIds, colour: input.colour })
              .returning();
            await this.audit.record(
              tx,
              { ...user, companyId },
              created('Sample requests', sampleRef(row!.number), 'Sample request'),
            );
            made.push(row!);
          }),
        Promise.resolve(),
      );
      return this.toSample(made[0]!, await this.names(tx, [made[0]!]));
    });
  }

  // "All categories" from a customer asks every company it buys from.
  requestPricelist(user: AuthUser, input: PricelistInput): Promise<PricelistRequest> {
    return this.db.transaction(async (tx) => {
      const ids = [...new Set(input.categoryIds)];
      const found = await tx
        .select({ id: categories.id, companyId: categories.companyId })
        .from(categories)
        .where(
          and(
            ids.length ? inArray(categories.id, ids) : undefined,
            isNull(categories.deletedAt),
            readScope(user, categories.companyId),
          ),
        );
      if (ids.length && found.length !== ids.length) throw fieldError('categoryIds', 'Choose categories from the list');
      const groups = ids.length ? byCompany(ids, found) : new Map(companiesOf(user).map((c) => [c, [] as string[]]));
      if (!groups.size) throw fieldError('categoryIds', 'Choose categories from the list');
      const made: PricelistRow[] = [];
      await [...groups.entries()].reduce(
        (chain, [companyId, categoryIds]) =>
          chain.then(async () => {
            const who = await this.requester(tx, user, input, companyId);
            const { rows } = await tx.execute<{ n: number }>(sql`select nextval('app.pricelist_seq')::int as n`);
            const [row] = await tx
              .insert(pricelistRequests)
              .values({ ...who, companyId, number: rows[0]!.n, notes: input.notes, categoryIds })
              .returning();
            await this.audit.record(
              tx,
              { ...user, companyId },
              created('Pricelist requests', pricelistRef(row!.number), 'Pricelist request'),
            );
            made.push(row!);
          }),
        Promise.resolve(),
      );
      return this.toPricelist(made[0]!, await this.names(tx, [made[0]!]));
    });
  }

  async sentList(user: AuthUser, id: string) {
    const [row] = await this.db
      .select()
      .from(pricelistRequests)
      .where(and(eq(pricelistRequests.id, id), own(user, pricelistRequests)));
    if (!row) throw notFound('Pricelist request');
    if (!row.sentList || !row.sentAt)
      throw new AppError('conflict', 409, `${pricelistRef(row.number)} hasn't been sent yet.`);
    return { ...row.sentList, sentAt: row.sentAt, companyId: row.companyId };
  }

  // A customer always asks for itself, through its agent in that company; an agent asks for one of their active customers there, or for themselves.
  private async requester(
    tx: Tx,
    user: AuthUser,
    input: { forSelf: boolean; customerId: string | null },
    companyId: string,
  ) {
    const party = partyOf(user);
    if (user.role === 'customer') {
      const [me] = await tx
        .select({ agentId: customerCompanies.agentId, business: customers.business })
        .from(customers)
        .innerJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId)),
        )
        .where(eq(customers.id, party));
      return { customerId: party, agentId: me!.agentId, forSelf: false, raisedBy: me!.business, raisedById: user.id };
    }
    const [agent] = await tx.select({ name: agents.name }).from(agents).where(eq(agents.id, party));
    if (input.forSelf)
      return { customerId: null, agentId: party, forSelf: true, raisedBy: agent!.name, raisedById: user.id };
    if (!input.customerId) throw fieldError('customerId', 'Choose the party or Self');
    const [customer] = await tx
      .select({ id: customers.id })
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .innerJoin(customerCompanies, eq(customerCompanies.customerId, customers.id))
      .where(
        and(
          eq(customers.id, input.customerId),
          eq(customerCompanies.companyId, companyId),
          eq(customerCompanies.agentId, party),
          isNull(customerCompanies.removedAt),
          eq(users.status, 'active'),
        ),
      );
    if (!customer) throw fieldError('customerId', 'Choose the party or Self');
    return { customerId: customer.id, agentId: party, forSelf: false, raisedBy: agent!.name, raisedById: user.id };
  }

  // The names the given requests show: only their own parties, fabrics and categories, looked up together.
  private async names(db: DbOrTx, rows: readonly (SampleRow | PricelistRow)[]): Promise<Names> {
    const ids = (pick: (r: SampleRow | PricelistRow) => (string | null)[]) => [
      ...new Set(rows.flatMap(pick).filter((id) => id !== null)),
    ];
    const customerIds = ids((r) => [r.customerId]);
    const agentIds = ids((r) => [r.agentId]);
    const productIds = ids((r) => ('productIds' in r ? r.productIds : []));
    const categoryIds = ids((r) => ('categoryIds' in r ? r.categoryIds : []));
    const none = Promise.resolve([] as const);
    const [c, a, p, k] = await reads(
      db,
      () =>
        customerIds.length
          ? db
              .select({
                id: customers.id,
                business: customers.business,
                contact: customers.contact,
                mobile: customers.mobile,
                city: customers.city,
                address: customers.address,
              })
              .from(customers)
              .where(inArray(customers.id, customerIds))
          : none,
      () =>
        agentIds.length
          ? db
              .select({ id: agents.id, name: agents.name, mobile: agents.mobile, address: agents.address })
              .from(agents)
              .where(inArray(agents.id, agentIds))
          : none,
      () =>
        productIds.length
          ? db
              .select({
                id: products.id,
                name: products.name,
                price: products.price,
                unit: products.unit,
                shortNo: products.shortNo,
              })
              .from(products)
              .where(inArray(products.id, productIds))
          : none,
      () =>
        categoryIds.length
          ? db
              .select({ id: categories.id, name: categories.name })
              .from(categories)
              .where(inArray(categories.id, categoryIds))
          : none,
    );
    return {
      customers: new Map(c.map((row) => [row.id, row])),
      agents: new Map(a.map((row) => [row.id, row])),
      products: new Map(
        p.map((row) => [row.id, { name: row.name, price: row.price, unit: row.unit, shortNo: row.shortNo }]),
      ),
      categories: new Map(k.map((row) => [row.id, row.name])),
    };
  }

  private requesterView(r: SampleRow | PricelistRow, names: Names) {
    const cust = r.customerId ? names.customers.get(r.customerId) : undefined;
    const ag = r.agentId ? names.agents.get(r.agentId) : undefined;
    return {
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      forSelf: r.forSelf,
      customerId: r.customerId,
      business: cust?.business ?? null,
      agentId: r.agentId,
      agentName: ag?.name ?? null,
      contact: r.forSelf ? (ag?.name ?? null) : (cust?.contact ?? null),
      mobile: r.forSelf ? (ag?.mobile ?? null) : (cust?.mobile ?? null),
      city: r.forSelf ? null : (cust?.city ?? null),
      address: r.forSelf ? (ag?.address ?? null) : (cust?.address ?? null),
      notes: r.notes,
      raisedBy: r.raisedBy,
    };
  }

  private toSample(r: SampleRow, names: Names): SampleRequest {
    return {
      ...this.requesterView(r, names),
      ref: sampleRef(r.number),
      products: r.productIds.map((id) => {
        const product = names.products.get(id);
        return product
          ? { id, name: product.name, price: product.price, unit: product.unit, shortNo: product.shortNo }
          : { id, name: id };
      }),
      colour: r.colour,
      status: r.status,
      dispatchedAt: r.dispatchedAt?.toISOString() ?? null,
    };
  }

  private toPricelist(r: PricelistRow, names: Names): PricelistRequest {
    return {
      ...this.requesterView(r, names),
      ref: pricelistRef(r.number),
      categories: r.categoryIds.map((id) => ({ id, name: names.categories.get(id) ?? id })),
      status: r.status,
      sentAt: r.sentAt?.toISOString() ?? null,
      // The prices exactly as they stood when the office marked the request sent.
      sentList: r.sentList ?? null,
    };
  }
}

function matches(q: string | undefined, fields: (string | null)[]) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return fields.join(' ').toLowerCase().includes(needle);
}

function stepError(ref: string, from: string, to: string) {
  return new AppError(
    'conflict',
    409,
    `${ref} is ${from.toLowerCase()}, so it can't be marked ${to.toLowerCase()} now.`,
  );
}
