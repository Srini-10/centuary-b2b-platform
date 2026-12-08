import type { CustomerInvoice, CustomerOrder, TopProduct, TrendPoint } from '@cz/contracts';
import { agentReceived, avgPaymentDays, fyStart, istDate, latePaymentCount, parseOrderNumber, type PartyInvoice, type PayStatus, PIPELINE_STATUSES, round2 } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, ne, notInArray, type SQL, type SQLWrapper, sql, sum } from 'drizzle-orm';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { customerCompanies, customers, invoices, orderItems, orders, packingSlips, payments, products, users } from '../../database/schema/index.js';
import { orderLabel } from '../orders/order-ref.js';
import { SettingsService } from '../settings/settings.service.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST_OFFSET_MS = 330 * 60 * 1000;

export interface AgentSales {
  mtd: number;
  ytd: number;
  orders: number;
}

export interface CustomerStanding {
  outstanding: number;
  orders: number;
  lateInvoices: number;
  latePayer: boolean;
  avgPaymentDays: number | null;
}

export interface OrderCounts {
  pendingApproval: number;
  awaitingPacking: number;
  pipelineCount: number;
  pipelineValue: number;
  dispatched: number;
}

export const NO_STANDING: CustomerStanding = { outstanding: 0, orders: 0, lateInvoices: 0, latePayer: false, avgPaymentDays: null };

// Every figure covers a set of companies: the one a staff member or agent works in, or all of a customer's.
export type Companies = readonly string[];
const within = (column: typeof orders.companyId | typeof invoices.companyId, ids: Companies) => (ids.length ? inArray(column, [...ids]) : sql`false`);

// Orders being edited in a customer's cart count nowhere; purchases also leave out rejected and cancelled orders.
const visibleIn = (ids: Companies) => and(isNull(orders.withdrawnAt), within(orders.companyId, ids))!;
const purchasedIn = (ids: Companies) => and(visibleIn(ids), notInArray(orders.status, ['Rejected', 'Cancelled']))!;
const monthOf = sql<string>`to_char(${orders.placedAt} at time zone 'Asia/Kolkata', 'YYYY-MM')`;
const itemCount = sql<number>`(select count(*) from ${orderItems} where ${orderItems.orderId} = ${orders.id})::int`;

// A numbered invoice with its receipts, as the party figures read it; office copies are never in the ledger.
export interface LedgerInvoice extends PartyInvoice {
  id: string;
  companyId: string;
  number: string;
  agentId: string | null;
  payStatus: PayStatus;
  receipts: { amount: number; at: string }[];
}

const owed = (i: Pick<LedgerInvoice, 'total' | 'paid'>) => Math.max(0, i.total - i.paid);

// A request that reads several figures of the same companies loads their ledger once (companyLedger) and passes it in.
export type Ledger = Promise<LedgerInvoice[]>;

export interface StandingOptions {
  // Only these customers' standing, for screens that show one party or one page of them.
  customers?: readonly string[] | SQLWrapper;
  // The companies' whole ledger, already loaded by the caller; not combined with `customers`.
  ledger?: Ledger;
  now?: number;
}

function groupBy<T, K>(rows: readonly T[], key: (row: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group) group.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}

// Money and order figures for parties and the dashboard. Order figures read the order book; sales, collections and
// outstanding read the invoice book, whose numbered invoices come from Tally.
@Injectable()
export class FiguresService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: SettingsService,
  ) {}

  async creditDays(companyId: string) {
    return (await this.settings.reminders(companyId)).reminderDays;
  }

  // Every numbered invoice of the companies, for figures that read the whole book.
  companyLedger(ids: Companies): Ledger {
    return this.ledger(within(invoices.companyId, ids));
  }

  // Sales are what was invoiced: this IST month and this financial year, credited to the order's agent.
  async agentSales(ids: Companies, now = Date.now(), loaded?: Ledger): Promise<Map<string, AgentSales>> {
    const [rows, ledger] = await Promise.all([
      this.db
        .select({ agentId: orders.agentId, n: count() })
        .from(orders)
        .where(and(visibleIn(ids), isNotNull(orders.agentId)))
        .groupBy(orders.agentId),
      loaded ?? this.companyLedger(ids),
    ]);
    const sales = new Map(rows.map((row) => [row.agentId!, { mtd: 0, ytd: 0, orders: row.n }]));
    const fy = fyStart(now);
    const month = istDate(now).slice(0, 7);
    for (const i of ledger) {
      if (!i.agentId) continue;
      const figures = sales.get(i.agentId) ?? { mtd: 0, ytd: 0, orders: 0 };
      const day = istDate(i.date);
      if (day >= fy) figures.ytd += i.total;
      if (day.startsWith(month)) figures.mtd += i.total;
      sales.set(i.agentId, figures);
    }
    return sales;
  }

  async customerStanding(ids: Companies, { customers: only, ledger: loaded, now = Date.now() }: StandingOptions = {}): Promise<Map<string, CustomerStanding>> {
    if (Array.isArray(only) && !only.length) return new Map();
    const ofCustomers = (column: typeof orders.customerId | typeof invoices.customerId) => (only ? inArray(column, only as string[] | SQLWrapper) : undefined);
    const [rows, ledger, days] = await Promise.all([
      this.db
        .select({ customerId: orders.customerId, n: count() })
        .from(orders)
        .where(and(visibleIn(ids), ofCustomers(orders.customerId)))
        .groupBy(orders.customerId),
      loaded ?? this.ledger(and(within(invoices.companyId, ids), ofCustomers(invoices.customerId))),
      Promise.all(ids.map(async (id) => [id, await this.creditDays(id)] as const)).then((pairs) => new Map(pairs)),
    ]);
    const standing = new Map(rows.map((row) => [row.customerId, { ...NO_STANDING, orders: row.n }]));
    for (const [customerId, own] of groupBy(ledger, (i) => i.customerId)) {
      // Each company's invoices fall late against that company's own credit period.
      const lateInvoices = ids.reduce((sum, id) => sum + latePaymentCount(customerId, ids.length === 1 ? own : own.filter((i) => i.companyId === id), days.get(id) ?? 30, now), 0);
      standing.set(customerId, {
        ...(standing.get(customerId) ?? NO_STANDING),
        outstanding: round2(own.reduce((sum, i) => sum + owed(i), 0)),
        lateInvoices,
        latePayer: lateInvoices >= 3,
        avgPaymentDays: avgPaymentDays(customerId, own),
      });
    }
    return standing;
  }

  // An agent's book in one company: the pipeline, and what their current customers there were billed, paid and still owe.
  async agentBook(agentId: string, companyId: string, loaded?: Ledger) {
    const [[pipeline], parties, ledger] = await Promise.all([
      this.pipeline(and(eq(orders.agentId, agentId), eq(orders.companyId, companyId))),
      this.db
        .select({ id: customerCompanies.customerId, agentId: customerCompanies.agentId })
        .from(customerCompanies)
        .where(and(eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt))),
      loaded ?? this.companyLedger([companyId]),
    ]);
    const mine = new Set(parties.filter((c) => c.agentId === agentId).map((c) => c.id));
    const own = ledger.filter((i) => mine.has(i.customerId));
    const { billed, received, pending } = agentReceived(agentId, parties, ledger);
    return {
      pipelineCount: pipeline?.n ?? 0,
      pipelineValue: pipeline?.value ?? 0,
      outstanding: Math.round(own.reduce((sum, i) => sum + owed(i), 0)),
      openInvoices: own.filter((i) => owed(i) > 0).length,
      billed,
      received,
      pending,
    };
  }

  // The numbered invoices with their receipts, oldest receipt first.
  async ledger(where?: SQL): Promise<LedgerInvoice[]> {
    const scope = and(ne(invoices.source, 'app'), where);
    // Receipts are read on the same filter in parallel, rather than listing every invoice id once the invoices are in.
    const [rows, receipts] = await Promise.all([
      this.db
        .select({
          id: invoices.id,
          companyId: invoices.companyId,
          number: invoices.number,
          customerId: invoices.customerId,
          agentId: orders.agentId,
          date: invoices.date,
          total: invoices.total,
          paid: invoices.paid,
          payStatus: invoices.payStatus,
        })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .where(scope)
        .orderBy(desc(invoices.date)),
      this.db
        .select({ invoiceId: payments.invoiceId, amount: payments.amount, at: payments.receivedAt })
        .from(payments)
        .where(inArray(payments.invoiceId, this.db.select({ id: invoices.id }).from(invoices).innerJoin(orders, eq(orders.id, invoices.orderId)).where(scope)))
        .orderBy(asc(payments.receivedAt)),
    ]);
    const byInvoice = groupBy(receipts, (r) => r.invoiceId);
    return rows.map((row) => {
      const own = (byInvoice.get(row.id) ?? []).map((r) => ({ amount: r.amount, at: r.at.toISOString() }));
      return { ...row, number: row.number ?? '', source: 'tally', date: row.date.toISOString(), receipts: own, payments: own.map((r) => ({ date: r.at })) };
    });
  }

  async orderCounts(ids: Companies): Promise<OrderCounts> {
    const [[statuses], [pipeline]] = await Promise.all([
      this.db
        .select({
          pendingApproval: count(sql`case when ${orders.status} = 'Pending Approval' then 1 end`),
          // An approved order waits for packing until a slip is actually raised; a cancelled slip does not count.
          awaitingPacking: count(
            sql`case when ${orders.status} = 'Approved' and not exists (select 1 from ${packingSlips} where ${packingSlips.orderId} = ${orders.id} and ${packingSlips.status} <> 'Cancelled') then 1 end`,
          ),
          dispatched: count(sql`case when ${orders.status} in ('Dispatched', 'Closed') then 1 end`),
        })
        .from(orders)
        .where(visibleIn(ids)),
      this.pipeline(within(orders.companyId, ids)),
    ]);
    return {
      pendingApproval: statuses?.pendingApproval ?? 0,
      awaitingPacking: statuses?.awaitingPacking ?? 0,
      pipelineCount: pipeline?.n ?? 0,
      pipelineValue: pipeline?.value ?? 0,
      dispatched: statuses?.dispatched ?? 0,
    };
  }

  // Sales are invoiced value; revenue is what was received against invoices the office has verified, this financial year.
  async salesSummary(ids: Companies, now = Date.now(), loaded?: Ledger) {
    const ledger = await (loaded ?? this.companyLedger(ids));
    const fy = fyStart(now);
    const months = this.months(8, now);
    const trend = months.map(() => 0);
    let ytd = 0;
    let revenue = 0;
    for (const i of ledger) {
      const day = istDate(i.date);
      if (day >= fy) ytd += i.total;
      const at = months.findIndex((m) => day.startsWith(m.key));
      if (at >= 0) trend[at]! += i.total;
      if (i.payStatus === 'Verified' || i.payStatus === 'Closed') revenue += i.receipts.filter((r) => istDate(r.at) >= fy).reduce((sum, r) => sum + r.amount, 0);
    }
    return { ytd, mtd: trend.at(-1)!, revenue, trend: months.map((m, i) => ({ month: m.label, value: trend[i]! })) };
  }

  bestSellers(ids: Companies, limit: number): Promise<{ productId: string; quantity: number }[]> {
    return this.db
      .select({ productId: orderItems.productId, quantity: sum(orderItems.qty).mapWith(Number) })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(purchasedIn(ids), eq(orderItems.lineStatus, 'approved')))
      .groupBy(orderItems.productId)
      .orderBy(desc(sum(orderItems.qty)))
      .limit(limit);
  }

  async topCustomers(ids: Companies, limit: number): Promise<{ customerId: string; value: number; trend: number[] }[]> {
    const top = await this.db
      .select({ customerId: orders.customerId, value: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(purchasedIn(ids))
      .groupBy(orders.customerId)
      .orderBy(desc(sum(orders.total)))
      .limit(limit);
    if (!top.length) return [];
    const series = await this.monthly(
      ids,
      inArray(
        orders.customerId,
        top.map((row) => row.customerId),
      ),
      orders.customerId,
    );
    return top.map((row) => ({ ...row, trend: series.get(row.customerId) ?? this.months(6).map(() => 0) }));
  }

  // An agent's customers in one company ranked by what they ordered there, with every order they placed counted.
  agentTopCustomers(agentId: string, companyId: string, limit: number) {
    const ids = [companyId];
    const value = sql<number>`coalesce((select sum(${orders.total}) from ${orders} where ${orders.customerId} = ${customers.id} and ${purchasedIn(ids)}), 0)`.mapWith(Number);
    return this.db
      .select({
        id: customers.id,
        business: customers.business,
        city: customers.city,
        orders: sql<number>`(select count(*) from ${orders} where ${orders.customerId} = ${customers.id} and ${visibleIn(ids)})::int`,
        value,
      })
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)))
      .where(eq(customerCompanies.agentId, agentId))
      .orderBy(desc(value), asc(sql`length(${users.loginId})`), asc(users.loginId))
      .limit(limit);
  }

  async ordersThisMonth(agentId: string, companyId: string) {
    const [row] = await this.db
      .select({ n: count() })
      .from(orders)
      .where(and(visibleIn([companyId]), eq(orders.agentId, agentId), eq(monthOf, this.months(1)[0]!.key)));
    return row?.n ?? 0;
  }

  customerTopProducts(customerId: string, ids: Companies, limit: number): Promise<TopProduct[]> {
    return this.db
      .select({ id: products.id, name: products.name, shortNo: products.shortNo, metres: sum(orderItems.qty).mapWith(Number) })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(and(purchasedIn(ids), eq(orders.customerId, customerId), eq(orderItems.lineStatus, 'approved')))
      .groupBy(products.id)
      .orderBy(desc(sum(orderItems.qty)))
      .limit(limit);
  }

  // A party's own orders, newest on the day each became an order — the approval when there was one, the request before it.
  async orderHistory(customerId: string, ids: Companies): Promise<CustomerOrder[]> {
    const rows = await this.db
      .select({
        id: orders.id,
        number: orders.number,
        orderNumber: orders.orderNumber,
        tallySoNumber: orders.tallySoNumber,
        placedAt: orders.placedAt,
        orderedAt: orders.orderedAt,
        itemCount,
        value: orders.total,
        status: orders.status,
      })
      .from(orders)
      .where(
        and(
          visibleIn(ids),
          eq(orders.customerId, customerId),
          sql`not (${orders.placedBy} like 'Tally (%' and ${orders.status} = 'Cancelled')`,
        ),
      )
      .orderBy(desc(sql`coalesce(${orders.orderedAt}, ${orders.placedAt})`));
    return rows.map(({ number, orderNumber, tallySoNumber, placedAt, orderedAt, ...row }) => ({
      ...row,
      ref: orderLabel({ number, orderNumber, tallySoNumber }, orderedAt ?? placedAt),
      numbered: orderNumber !== null || (tallySoNumber !== null && parseOrderNumber(tallySoNumber) !== null),
      placedAt: placedAt.toISOString(),
      orderedAt: orderedAt?.toISOString() ?? null,
    }));
  }

  // A party's numbered invoices, newest first.
  async invoices(customerId: string, ids: Companies): Promise<CustomerInvoice[]> {
    const ledger = await this.ledger(and(eq(invoices.customerId, customerId), within(invoices.companyId, ids)));
    return ledger.map((i) => ({ id: i.id, ref: i.number, date: istDate(i.date), total: i.total, paid: i.paid, payStatus: i.payStatus }));
  }

  // Monthly value of what the party ordered, the six months ending with the current IST month.
  async trend(party: { agentId?: string; customerId?: string }, ids: Companies): Promise<TrendPoint[]> {
    const where = party.agentId ? eq(orders.agentId, party.agentId) : eq(orders.customerId, party.customerId!);
    const values = (await this.monthly(ids, where)).get('all') ?? this.months(6).map(() => 0);
    return this.months(6).map(({ label }, i) => ({ month: label, value: values[i]! }));
  }

  lastMonths(count: number, now = Date.now()) {
    return this.months(count, now).map((month) => month.label);
  }

  // The chart months, oldest first, keyed YYYY-MM in IST.
  private months(count: number, now = Date.now()) {
    const today = new Date(now + IST_OFFSET_MS);
    return Array.from({ length: count }, (_, i) => {
      const at = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - count + 1 + i, 1));
      return { key: `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`, label: MONTHS[at.getUTCMonth()]! };
    });
  }

  private async monthly(ids: Companies, where: SQL, groupBy?: typeof orders.customerId) {
    const months = this.months(6);
    const rows = await this.db
      .select({ group: groupBy ?? sql<string>`'all'`, month: monthOf, value: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(and(purchasedIn(ids), where, gte(monthOf, months[0]!.key)))
      .groupBy(...(groupBy ? [groupBy, monthOf] : [monthOf]));
    const series = new Map<string, number[]>();
    for (const row of rows) {
      const values = series.get(row.group) ?? months.map(() => 0);
      const at = months.findIndex((month) => month.key === row.month);
      if (at >= 0) values[at] = row.value;
      series.set(row.group, values);
    }
    return series;
  }

  private pipeline(where: SQL | undefined) {
    return this.db
      .select({ n: count(), value: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(and(isNull(orders.withdrawnAt), inArray(orders.status, PIPELINE_STATUSES), where));
  }
}
