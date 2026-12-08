import type { AgentCustomer, AgentCustomerDetail, AgentCustomerList, AgentHome, AgentProfile, CustomerHome, CustomerProfile } from '@cz/contracts';
import { FINISHED_STATUSES } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, isNotNull, isNull, notInArray, sql } from 'drizzle-orm';
import { type AuthUser, companiesOf, companyOf, partyOf, readScope } from '../../common/auth/tokens.service.js';
import { notFound } from '../../common/errors/app-error.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agents, companies, customerCompanies, customers, orders, users } from '../../database/schema/index.js';
import { type CustomerStanding, FiguresService, NO_STANDING } from '../figures/figures.service.js';
import { OrdersRepository } from '../orders/orders.repository.js';

const customerColumns = {
  id: customers.id,
  loginId: users.loginId,
  business: customers.business,
  contact: customers.contact,
  mobile: customers.mobile,
  gstNo: customers.gstNo,
  city: customers.city,
  address: customers.address,
  status: users.status,
};

// The customers an agent is assigned in the company they work in.
const assignedTo = (user: AuthUser) =>
  and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyOf(user)), eq(customerCompanies.agentId, partyOf(user)), isNull(customerCompanies.removedAt));

// The ids of the customers assigned to the agent, as a subquery.
const assignedIds = (db: Db, user: AuthUser) =>
  db
    .select({ id: customerCompanies.customerId })
    .from(customerCompanies)
    .where(and(eq(customerCompanies.companyId, companyOf(user)), eq(customerCompanies.agentId, partyOf(user)), isNull(customerCompanies.removedAt)));

// Each app user reads only their own record; agents also read the customers assigned to them.
@Injectable()
export class AccountService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly figures: FiguresService,
    private readonly orders: OrdersRepository,
  ) {}

  async customerHome(user: AuthUser): Promise<CustomerHome> {
    const [[active], recent, standing] = await Promise.all([
      this.db
        .select({ n: count() })
        .from(orders)
        .where(and(eq(orders.customerId, partyOf(user)), readScope(user, orders.companyId), isNull(orders.withdrawnAt), notInArray(orders.status, [...FINISHED_STATUSES]))),
      this.orders.myPage(user, { offset: 0, limit: 4 }),
      this.figures.customerStanding(companiesOf(user), { customers: [partyOf(user)] }),
    ]);
    return { activeOrders: active?.n ?? 0, outstanding: standing.get(partyOf(user))?.outstanding ?? 0, recentOrders: recent.items };
  }

  // Receipts reconcile on screen: what the agent's parties were billed, less what they paid, is what is left to collect.
  async agentHome(user: AuthUser): Promise<AgentHome> {
    const party = partyOf(user);
    const companyId = companyOf(user);
    // Sales, the book and the debtors all read the company's invoice book; it is loaded once.
    const ledger = this.figures.companyLedger([companyId]);
    const [parties, ordersThisMonth, topCustomers, trend, sales, book, standing] = await Promise.all([
      this.db
        .select({ id: customers.id, business: customers.business, status: users.status })
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(customerCompanies, assignedTo(user))
        .orderBy(asc(sql`length(${users.loginId})`), asc(users.loginId)),
      this.figures.ordersThisMonth(party, companyId),
      this.figures.agentTopCustomers(party, companyId, 4),
      this.figures.trend({ agentId: party }, [companyId]),
      this.figures.agentSales([companyId], undefined, ledger),
      this.figures.agentBook(party, companyId, ledger),
      this.figures.customerStanding([companyId], { ledger }),
    ]);
    const debtors = parties
      .map((c) => ({ id: c.id, business: c.business, amount: standing.get(c.id)?.outstanding ?? 0, latePayer: standing.get(c.id)?.latePayer ?? false }))
      .filter((d) => d.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    return {
      customers: parties.length,
      activeCustomers: parties.filter((party) => party.status === 'active').length,
      ordersThisMonth,
      monthlySales: sales.get(party)?.mtd ?? 0,
      billed: book.billed,
      received: book.received,
      pending: book.pending,
      parties: parties.length,
      debtors,
      topCustomers,
      trend,
    };
  }

  async customerProfile(user: AuthUser): Promise<CustomerProfile> {
    const [row] = await this.db
      .select({
        loginId: users.loginId,
        business: customers.business,
        contact: customers.contact,
        mobile: customers.mobile,
        email: customers.email,
        gstNo: customers.gstNo,
        address: customers.address,
        city: customers.city,
        createdAt: customers.createdAt,
      })
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .where(eq(customers.id, partyOf(user)));
    if (!row) throw notFound('Customer');
    // The customer's contact is the agent of its first company that has one; with none it is a direct party.
    const [agentRow] = await this.db
      .select({ agentName: agents.name, agency: agents.agency, agentMobile: agents.mobile, territory: agents.territory })
      .from(customerCompanies)
      .innerJoin(companies, eq(companies.id, customerCompanies.companyId))
      .innerJoin(agents, eq(agents.id, customerCompanies.agentId))
      .where(and(eq(customerCompanies.customerId, partyOf(user)), isNull(customerCompanies.removedAt), isNotNull(customerCompanies.agentId), readScope(user, customerCompanies.companyId)))
      .orderBy(asc(companies.sort), asc(companies.createdAt))
      .limit(1);
    const { createdAt, ...profile } = row;
    const { agentName, agency, agentMobile, territory } = agentRow ?? { agentName: null, agency: null, agentMobile: null, territory: null };
    const agent = agentName ? { name: agentName, agency: agency!, mobile: agentMobile!, territory: territory! } : null;
    return { ...profile, memberSince: createdAt.toISOString(), agent };
  }

  async agentProfile(user: AuthUser): Promise<AgentProfile> {
    const [row] = await this.db
      .select({
        loginId: users.loginId,
        name: agents.name,
        agency: agents.agency,
        gstPan: agents.gstPan,
        mobile: agents.mobile,
        territory: agents.territory,
        address: agents.address,
        joinedOn: agents.joinedOn,
      })
      .from(agents)
      .innerJoin(users, eq(users.id, agents.userId))
      .where(eq(agents.id, partyOf(user)));
    if (!row) throw notFound('Agent');
    return row;
  }

  async myCustomers(user: AuthUser): Promise<AgentCustomerList> {
    const [rows, standing] = await Promise.all([
      this.db
        .select(customerColumns)
        .from(customers)
        .innerJoin(users, eq(users.id, customers.userId))
        .innerJoin(customerCompanies, assignedTo(user))
        .orderBy(asc(sql`length(${users.loginId})`), asc(users.loginId)),
      this.figures.customerStanding([companyOf(user)], { customers: assignedIds(this.db, user) }),
    ]);
    return { items: rows.map((row) => toAgentCustomer(row, standing.get(row.id))) };
  }

  async myCustomer(user: AuthUser, id: string): Promise<AgentCustomerDetail> {
    const [row] = await this.db
      .select(customerColumns)
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .innerJoin(customerCompanies, assignedTo(user))
      .where(eq(customers.id, id));
    if (!row) throw notFound('Customer');
    const ids = [companyOf(user)];
    const [standing, topProducts, orderHistory] = await Promise.all([
      this.figures.customerStanding(ids, { customers: [id] }),
      this.figures.customerTopProducts(id, ids, 5),
      this.figures.orderHistory(id, ids),
    ]);
    return { ...toAgentCustomer(row, standing.get(id)), topProducts, orderHistory };
  }
}

function toAgentCustomer(row: Omit<AgentCustomer, keyof CustomerStanding>, figures: CustomerStanding = NO_STANDING): AgentCustomer {
  return { ...row, ...figures };
}
