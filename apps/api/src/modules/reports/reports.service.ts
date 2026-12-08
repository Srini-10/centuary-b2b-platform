import type {
  Report,
  ReportMetric,
  ReportPeriod,
  ReportQuery,
  ReportRow,
  ReportTab,
  ReportTable,
} from '@cz/contracts';
import { fmtDate, fyStart, istDate, ORDER_STATUSES } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, countDistinct, desc, eq, gte, ilike, inArray, isNull, lte, ne, notInArray, or, type SQL, type SQLWrapper, sql, sum } from 'drizzle-orm';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import {
  agents,
  customerCompanies,
  customers,
  invoices,
  orderItems,
  orders,
  payments,
  products,
} from '../../database/schema/index.js';
import { orderLabel } from '../orders/order-ref.js';

const TITLES: Record<ReportTab, string> = {
  sales: 'Sales',
  product: 'Product',
  customer: 'Customer',
  agent: 'Agent',
  outstanding: 'Outstanding',
  revenue: 'Revenue',
  'order-status': 'Order Status',
  'customer-purchase': 'Customer Purchase',
};

// Which date a tab counts: money reports read the invoice date, order reports the approval date.
const BASIS: Record<ReportTab, ReportPeriod['basis']> = {
  sales: 'invoice',
  product: 'order',
  customer: 'order',
  agent: 'invoice',
  outstanding: 'invoice',
  revenue: 'invoice',
  'order-status': 'order',
  'customer-purchase': 'order',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_LIMIT = 50;

const invoiceDay = sql`(${invoices.date} at time zone 'Asia/Kolkata')::date`;
const paymentDay = sql`(${payments.receivedAt} at time zone 'Asia/Kolkata')::date`;
// Orders follow the approval date once approved, falling back to the request date while still unapproved.
const orderTimestamp = sql`coalesce(${orders.orderedAt}, ${orders.placedAt})`;
const orderDay = sql`(${orderTimestamp} at time zone 'Asia/Kolkata')::date`;
const NOT_TALLY_CANCELLED = sql`not (${orders.placedBy} like 'Tally (%' and ${orders.status} = 'Cancelled')`;

const monthOf = (column: SQLWrapper) => sql<string>`to_char(${column} at time zone 'Asia/Kolkata', 'YYYY-MM')`;
const moneySum = (column: SQL | typeof invoices.total | typeof payments.amount | typeof orders.total) => sql<number>`coalesce(sum(${column}), 0)`.mapWith(Number);
const lineValue = sql<number>`coalesce(sum(${orderItems.qty} * ${orderItems.price}), 0)`.mapWith(Number);

const rounded = (value: number | null | undefined) => Math.round((value ?? 0) * 100) / 100;

function monthRange(from: string, to: string) {
  const [fromYear, fromMonth] = from.split('-').map(Number) as [number, number];
  const [toYear, toMonth] = to.split('-').map(Number) as [number, number];
  const spansYears = fromYear !== toYear;
  const total = Math.max(0, Math.min((toYear - fromYear) * 12 + (toMonth - fromMonth) + 1, 61));
  return Array.from({ length: total }, (_, offset) => {
    const absMonth = fromYear * 12 + (fromMonth - 1) + offset;
    const year = Math.floor(absMonth / 12);
    const month = (absMonth % 12) + 1;
    return {
      key: `${year}-${String(month).padStart(2, '0')}`,
      short: spansYears ? `${MONTHS[month - 1]} ${String(year).slice(2)}` : MONTHS[month - 1]!,
      long: `${MONTHS[month - 1]} ${year}`,
    };
  });
}

const uniqueIds = (value?: string) => (value ? [...new Set(value.split(','))] : undefined);

@Injectable()
export class ReportsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async get(tab: ReportTab, query: ReportQuery, viewer: AuthUser): Promise<Report> {
    return this.build(tab, query, viewer, false);
  }

  async exportCsv(tab: ReportTab, query: ReportQuery, viewer: AuthUser): Promise<string> {
    const report = await this.build(tab, query, viewer, true);
    return toCsv(tab, report);
  }

  private period(query: ReportQuery, tab: ReportTab): { from: string; to: string; label: string } {
    const now = Date.now();
    // Outstanding is a balance as at today, not the money of a chosen period.
    if (tab === 'outstanding') {
      const today = istDate(now);
      return { from: today, to: today, label: `As at ${fmtDate(today)}` };
    }
    const from = query.from ?? fyStart(now);
    const to = query.to ?? istDate(now);
    const defaultRange = !query.from && !query.to;
    const label = defaultRange ? financialYearLabel(now) : `${fmtDate(from)} – ${fmtDate(to)}`;
    return { from, to, label };
  }

  private invoiceFilters(companyId: string, query: ReportQuery, from: string, to: string): SQL {
    const agentIds = uniqueIds(query.agentIds);
    return and(
      ne(invoices.source, 'app'),
      eq(invoices.companyId, companyId),
      gte(invoiceDay, from),
      lte(invoiceDay, to),
      agentIds ? inArray(orders.agentId, agentIds) : undefined,
      query.customerId ? eq(invoices.customerId, query.customerId) : undefined,
    )!;
  }

  private orderFilters(
    companyId: string,
    query: ReportQuery,
    from: string,
    to: string,
    options: { purchasedOnly?: boolean; customerAgent?: boolean } = {},
  ): SQL {
    const agentIds = uniqueIds(query.agentIds);
    const agentColumn = options.customerAgent ? customerCompanies.agentId : orders.agentId;
    return and(
      eq(orders.companyId, companyId),
      isNull(orders.withdrawnAt),
      NOT_TALLY_CANCELLED,
      // Purchases leave out rejected and cancelled orders; the status mix counts every request still on the book.
      options.purchasedOnly ? notInArray(orders.status, ['Rejected', 'Cancelled']) : undefined,
      gte(orderDay, from),
      lte(orderDay, to),
      // A party report groups by the agent the party belongs to now; the other order books credit the order's own agent.
      agentIds ? inArray(agentColumn, agentIds) : undefined,
      query.customerId ? eq(orders.customerId, query.customerId) : undefined,
    )!;
  }

  private buildTab(
    tab: ReportTab,
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    switch (tab) {
      case 'sales':
        return this.sales(companyId, query, period, page);
      case 'revenue':
        return this.revenue(companyId, query, period, page);
      case 'outstanding':
        return this.outstanding(companyId, query, period, page);
      case 'product':
        return this.product(companyId, query, period, page);
      case 'customer':
        return this.customer(companyId, query, period, page);
      case 'agent':
        return this.agent(companyId, query, period, page);
      case 'order-status':
        return this.orderStatus(companyId, query, period);
      default:
        return this.customerPurchase(companyId, query, period, page);
    }
  }

  private async build(tab: ReportTab, query: ReportQuery, viewer: AuthUser, all: boolean): Promise<Report> {
    const companyId = companyOf(viewer);
    const period = this.period(query, tab);
    const page = all ? { offset: 0, limit: 0 } : { offset: query.offset, limit: query.limit || DEFAULT_LIMIT };
    const built = await this.buildTab(tab, companyId, query, period, page);
    return {
      tab,
      title: TITLES[tab],
      period: { from: period.from, to: period.to, label: period.label, basis: BASIS[tab] },
      generatedAt: new Date().toISOString(),
      selection: built.selection,
      metrics: built.metrics,
      chart: built.chart,
      table: built.table,
      sort: built.sort,
      dir: built.dir,
    };
  }

  private async sales(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const where = this.invoiceFilters(companyId, query, period.from, period.to);
    const month = monthOf(invoices.date);
    const [monthly, [summary]] = await Promise.all([
      this.db
        .select({
          key: month,
          invoices: count(),
          sales: moneySum(invoices.total),
          outstanding: sql<number>`coalesce(sum(greatest(${invoices.total} - ${invoices.paid}, 0)), 0)`.mapWith(Number),
        })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .where(where)
        .groupBy(month)
        .orderBy(asc(month)),
      this.db
        .select({
          invoices: count(),
          orders: countDistinct(invoices.orderId),
          customers: countDistinct(invoices.customerId),
          sales: moneySum(invoices.total),
        })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .where(where),
    ]);
    const byMonth = new Map(monthly.map((row) => [row.key, row]));
    const months = monthRange(period.from, period.to);
    const sort = query.sort || 'month';
    const dir = query.dir ?? (sort === 'month' ? ('asc' as const) : ('desc' as const));
    const allRows = summary!.invoices
      ? months.map((m, index) => {
          const row = byMonth.get(m.key);
          return {
            index,
            row: {
              label: m.long,
              invoices: row?.invoices ?? 0,
              value: rounded(row?.sales),
              outstanding: rounded(row?.outstanding),
            } satisfies ReportRow,
          };
        })
      : [];
    const sortedRows = [...allRows]
      .sort((a, b) => {
        let cmp = a.index - b.index;
        if (sort === 'invoices') cmp = (a.row.invoices ?? 0) - (b.row.invoices ?? 0);
        else if (sort === 'value') cmp = (a.row.value ?? 0) - (b.row.value ?? 0);
        else if (sort === 'outstanding') cmp = (a.row.outstanding ?? 0) - (b.row.outstanding ?? 0);
        return dir === 'asc' ? cmp : -cmp;
      })
      .map((entry) => entry.row);
    const rows = page.limit ? sortedRows.slice(page.offset, page.offset + page.limit) : sortedRows;
    const invoiceCount = summary!.invoices;
    const sales = rounded(summary!.sales);
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'sales', label: 'Net sales', value: sales, format: 'money', hint: 'Numbered invoices dated in the period' },
        { key: 'invoices', label: 'Invoices', value: invoiceCount, format: 'count', hint: 'GST invoices from Tally' },
        { key: 'customers', label: 'Customers billed', value: summary!.customers, format: 'count', hint: 'Parties invoiced in the period' },
        { key: 'average', label: 'Average invoice', value: invoiceCount ? rounded(sales / invoiceCount) : 0, format: 'money', hint: 'Net sales ÷ invoices' },
      ] satisfies ReportMetric[],
      chart: invoiceCount
        ? {
            kind: 'trend' as const,
            format: 'money' as const,
            horizontal: false,
            points: months.map((m) => ({ label: m.short, value: rounded(byMonth.get(m.key)?.sales) })),
          }
        : null,
      table: { total: sortedRows.length, rows } satisfies ReportTable,
    };
  }

  private async revenue(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const agentIds = uniqueIds(query.agentIds);
    const like = query.q ? `%${query.q}%` : undefined;
    const where = and(
      ne(invoices.source, 'app'),
      eq(invoices.companyId, companyId),
      inArray(invoices.payStatus, ['Verified', 'Closed']),
      gte(paymentDay, period.from),
      lte(paymentDay, period.to),
      agentIds ? inArray(orders.agentId, agentIds) : undefined,
      query.customerId ? eq(invoices.customerId, query.customerId) : undefined,
      like ? or(ilike(invoices.number, like), ilike(customers.business, like)) : undefined,
    )!;
    const month = monthOf(payments.receivedAt);
    const [monthly, [summary]] = await Promise.all([
      this.db
        .select({ key: month, receipts: count(), collected: moneySum(payments.amount) })
        .from(payments)
        .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .where(where)
        .groupBy(month)
        .orderBy(asc(month)),
      this.db
        .select({
          receipts: count(),
          invoices: countDistinct(payments.invoiceId),
          customers: countDistinct(invoices.customerId),
          collected: moneySum(payments.amount),
        })
        .from(payments)
        .innerJoin(invoices, eq(invoices.id, payments.invoiceId))
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .where(where),
    ]);
    const byMonth = new Map(monthly.map((row) => [row.key, row]));
    const months = monthRange(period.from, period.to);
    const sort = query.sort || 'month';
    const dir = query.dir ?? (sort === 'month' ? ('asc' as const) : ('desc' as const));
    const allRows = summary!.receipts
      ? months.map((m, index) => ({
          index,
          row: {
            label: m.long,
            receipts: byMonth.get(m.key)?.receipts ?? 0,
            collected: rounded(byMonth.get(m.key)?.collected),
          } satisfies ReportRow,
        }))
      : [];
    const sortedRows = [...allRows]
      .sort((a, b) => {
        let cmp = a.index - b.index;
        if (sort === 'receipts') cmp = (a.row.receipts ?? 0) - (b.row.receipts ?? 0);
        else if (sort === 'collected') cmp = (a.row.collected ?? 0) - (b.row.collected ?? 0);
        return dir === 'asc' ? cmp : -cmp;
      })
      .map((entry) => entry.row);
    const rows = page.limit ? sortedRows.slice(page.offset, page.offset + page.limit) : sortedRows;
    const collected = rounded(summary!.collected);
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'collected', label: 'Revenue collected', value: collected, format: 'money', hint: 'Verified receipts received in the period' },
        { key: 'receipts', label: 'Receipts', value: summary!.receipts, format: 'count', hint: 'Verified payments received' },
        { key: 'customers', label: 'Customers paid', value: summary!.customers, format: 'count', hint: 'Parties whose invoices received money' },
        { key: 'average', label: 'Average receipt', value: summary!.receipts ? rounded(collected / summary!.receipts) : 0, format: 'money', hint: 'Revenue ÷ receipts' },
      ] satisfies ReportMetric[],
      chart: summary!.receipts
        ? {
            kind: 'bar' as const,
            format: 'money' as const,
            horizontal: false,
            points: months.map((m) => ({ label: m.short, value: rounded(byMonth.get(m.key)?.collected) })),
          }
        : null,
      table: { total: sortedRows.length, rows } satisfies ReportTable,
    };
  }

  private async outstanding(
    companyId: string,
    query: ReportQuery,
    _period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    // A balance is everything still owed today, however old the invoice: the date range does not apply here.
    const where = and(
      ne(invoices.source, 'app'),
      eq(invoices.companyId, companyId),
      sql`${invoices.total} > ${invoices.paid}`,
      uniqueIds(query.agentIds) ? inArray(customerCompanies.agentId, uniqueIds(query.agentIds)!) : undefined,
      query.customerId ? eq(invoices.customerId, query.customerId) : undefined,
      query.q ? or(ilike(customers.business, `%${query.q}%`), ilike(agents.name, `%${query.q}%`)) : undefined,
    )!;
    const outstanding = sql<number>`coalesce(sum(greatest(${invoices.total} - ${invoices.paid}, 0)), 0)`.mapWith(Number);
    const defaultSort = (query.sort || 'outstanding') as string;
    const dir = query.dir ?? 'desc';
    const order = (() => {
      if (defaultSort === 'name') return dir === 'asc' ? asc(customers.business) : desc(customers.business);
      if (defaultSort === 'invoices') return dir === 'asc' ? asc(count(invoices.id)) : desc(count(invoices.id));
      return dir === 'asc' ? asc(outstanding) : desc(outstanding);
    })();
    const [rows, [totalRow], [summary]] = await Promise.all([
      this.db
        .select({ id: customers.id, business: customers.business, agentName: agents.name, invoices: count(), outstanding })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where)
        .groupBy(customers.id, customers.business, agents.name)
        .orderBy(order)
        .offset(page.offset)
        .limit(page.limit || 100_000),
      this.db
        .select({ customers: countDistinct(invoices.customerId) })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where),
      this.db
        .select({ invoices: count(), customers: countDistinct(invoices.customerId), outstanding })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where),
    ]);
    const tableRows: ReportRow[] = rows.map((row) => ({
      id: row.id,
      label: row.business,
      sub: row.agentName,
      invoices: row.invoices,
      outstanding: rounded(row.outstanding),
    }));
    const total = rounded(summary!.outstanding);
    const sort = defaultSort;
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'outstanding', label: 'Outstanding', value: total, format: 'money', hint: 'All balances still owed today' },
        { key: 'customers', label: 'Parties to collect', value: summary!.customers, format: 'count', hint: 'Customers with a balance' },
        { key: 'invoices', label: 'Open invoices', value: summary!.invoices, format: 'count', hint: 'Numbered invoices still owed' },
        { key: 'average', label: 'Average balance', value: summary!.customers ? rounded(total / summary!.customers) : 0, format: 'money', hint: 'Outstanding ÷ parties' },
      ] satisfies ReportMetric[],
      chart: null,
      table: { total: totalRow!.customers, rows: tableRows } satisfies ReportTable,
    };
  }

  private async product(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const like = query.q ? `%${query.q}%` : undefined;
    const where = and(
      this.orderFilters(companyId, query, period.from, period.to, { purchasedOnly: true }),
      ne(orderItems.lineStatus, 'rejected'),
      like ? or(ilike(products.name, like), ilike(products.shortNo, like)) : undefined,
    )!;
    const value = lineValue;
    const sort = query.sort || 'value';
    const dir = query.dir ?? 'desc';
    const order = (() => {
      if (sort === 'name') return dir === 'asc' ? asc(products.name) : desc(products.name);
      if (sort === 'quantity') return dir === 'asc' ? asc(sum(orderItems.qty)) : desc(sum(orderItems.qty));
      if (sort === 'orders') return dir === 'asc' ? asc(countDistinct(orders.id)) : desc(countDistinct(orders.id));
      return dir === 'asc' ? asc(value) : desc(value);
    })();
    const group = [products.id, products.name, products.shortNo, products.unit] as const;
    const joined = () =>
      this.db
        .select({
          id: products.id,
          name: products.name,
          shortNo: products.shortNo,
          unit: products.unit,
          quantity: sql<number>`coalesce(sum(${orderItems.qty}), 0)`.mapWith(Number),
          value,
          orders: countDistinct(orders.id),
        })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(agents, eq(agents.id, orders.agentId))
        .where(where)
        .groupBy(...group);
    const [rows, [totalRow], [summary], chartRows] = await Promise.all([
      joined()
        .orderBy(order)
        .offset(page.offset)
        .limit(page.limit || 100_000),
      this.db
        .select({ n: countDistinct(products.id) })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(agents, eq(agents.id, orders.agentId))
        .where(where),
      this.db
        .select({
          products: countDistinct(products.id),
          orders: countDistinct(orders.id),
          value,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(agents, eq(agents.id, orders.agentId))
        .where(where),
      joined().orderBy(desc(value)).limit(10),
    ]);
    const tableRows: ReportRow[] = rows.map((row) => ({
      id: row.id,
      label: row.name,
      sub: row.shortNo,
      quantity: rounded(row.quantity),
      unit: row.unit,
      value: rounded(row.value),
      orders: row.orders,
    }));
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'products', label: 'Products ordered', value: summary!.products, format: 'count', hint: 'Stock items on orders in the period' },
        { key: 'orderValue', label: 'Line value', value: rounded(summary!.value), format: 'money', hint: 'Quantity × rate on ordered lines' },
        { key: 'orders', label: 'Orders', value: summary!.orders, format: 'count', hint: 'Orders placed in the period' },
        {
          key: 'average',
          label: 'Average order',
          value: summary!.orders ? rounded(summary!.value / summary!.orders) : 0,
          format: 'money',
          hint: 'Line value ÷ orders',
        },
      ] satisfies ReportMetric[],
      chart: chartRows.length
        ? {
            kind: 'bar' as const,
            format: 'money' as const,
            horizontal: true,
            points: chartRows.map((row) => ({ label: row.name, value: rounded(row.value) })),
          }
        : null,
      table: { total: totalRow!.n, rows: tableRows } satisfies ReportTable,
    };
  }

  private async customer(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const like = query.q ? `%${query.q}%` : undefined;
    const where = and(
      this.orderFilters(companyId, query, period.from, period.to, { purchasedOnly: true, customerAgent: true }),
      like ? or(ilike(customers.business, like), ilike(agents.name, like)) : undefined,
    )!;
    const value = moneySum(orders.total);
    const sort = query.sort || 'value';
    const dir = query.dir ?? 'desc';
    const order = (() => {
      if (sort === 'name') return dir === 'asc' ? asc(customers.business) : desc(customers.business);
      if (sort === 'orders') return dir === 'asc' ? asc(count(orders.id)) : desc(count(orders.id));
      return dir === 'asc' ? asc(value) : desc(value);
    })();
    const joined = () =>
      this.db
        .select({ id: customers.id, business: customers.business, agentName: agents.name, orders: count(orders.id), value })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where)
        .groupBy(customers.id, customers.business, agents.name);
    const [rows, [totalRow], [summary]] = await Promise.all([
      joined()
        .orderBy(order)
        .offset(page.offset)
        .limit(page.limit || 100_000),
      this.db
        .select({ n: countDistinct(customers.id) })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where),
      this.db
        .select({ customers: countDistinct(customers.id), orders: count(), value })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .leftJoin(
          customerCompanies,
          and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)),
        )
        .leftJoin(agents, eq(agents.id, customerCompanies.agentId))
        .where(where),
    ]);
    const tableRows: ReportRow[] = rows.map((row) => ({
      id: row.id,
      label: row.business,
      sub: row.agentName,
      orders: row.orders,
      value: rounded(row.value),
    }));
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'customers', label: 'Customers', value: summary!.customers, format: 'count', hint: 'Parties with orders in the period' },
        { key: 'orders', label: 'Orders', value: summary!.orders, format: 'count', hint: 'Orders placed in the period' },
        { key: 'orderValue', label: 'Order value', value: rounded(summary!.value), format: 'money', hint: 'Value of those orders' },
        {
          key: 'average',
          label: 'Average order',
          value: summary!.orders ? rounded(summary!.value / summary!.orders) : 0,
          format: 'money',
          hint: 'Order value ÷ orders',
        },
      ] satisfies ReportMetric[],
      chart: null,
      table: { total: totalRow!.n, rows: tableRows } satisfies ReportTable,
    };
  }

  private async agent(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const like = query.q ? `%${query.q}%` : undefined;
    const where = and(
      this.invoiceFilters(companyId, query, period.from, period.to),
      like ? or(ilike(agents.name, like), ilike(agents.territory, like)) : undefined,
    )!;
    const salesValue = moneySum(invoices.total);
    const sort = query.sort || 'value';
    const dir = query.dir ?? 'desc';
    const order = (() => {
      if (sort === 'name') return dir === 'asc' ? asc(agents.name) : desc(agents.name);
      if (sort === 'invoices') return dir === 'asc' ? asc(count(invoices.id)) : desc(count(invoices.id));
      if (sort === 'orders') return dir === 'asc' ? asc(countDistinct(invoices.orderId)) : desc(countDistinct(invoices.orderId));
      return dir === 'asc' ? asc(salesValue) : desc(salesValue);
    })();
    const joined = () =>
      this.db
        .select({
          id: agents.id,
          name: agents.name,
          territory: agents.territory,
          invoices: count(invoices.id),
          orders: countDistinct(invoices.orderId),
          value: salesValue,
        })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(agents, eq(agents.id, orders.agentId))
        .where(where)
        .groupBy(agents.id, agents.name, agents.territory);
    const [rows, [totalRow], [summary], chartRows] = await Promise.all([
      joined()
        .orderBy(order)
        .offset(page.offset)
        .limit(page.limit || 100_000),
      this.db
        .select({ n: countDistinct(agents.id) })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(agents, eq(agents.id, orders.agentId))
        .where(where),
      this.db
        .select({ agents: countDistinct(agents.id), invoices: count(), orders: countDistinct(invoices.orderId), value: salesValue })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .innerJoin(customers, eq(customers.id, invoices.customerId))
        .innerJoin(agents, eq(agents.id, orders.agentId))
        .where(where),
      joined().orderBy(desc(salesValue)).limit(10),
    ]);
    const tableRows: ReportRow[] = rows.map((row) => ({
      id: row.id,
      label: row.name,
      sub: row.territory,
      orders: row.orders,
      invoices: row.invoices,
      value: rounded(row.value),
    }));
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'agents', label: 'Agents', value: summary!.agents, format: 'count', hint: 'Agents credited in the period' },
        { key: 'sales', label: 'Agent sales', value: rounded(summary!.value), format: 'money', hint: 'Numbered invoices credited to agents' },
        { key: 'invoices', label: 'Invoices', value: summary!.invoices, format: 'count', hint: 'Invoices behind those sales' },
        {
          key: 'average',
          label: 'Average invoice',
          value: summary!.invoices ? rounded(summary!.value / summary!.invoices) : 0,
          format: 'money',
          hint: 'Agent sales ÷ invoices',
        },
      ] satisfies ReportMetric[],
      chart: chartRows.length
        ? {
            kind: 'bar' as const,
            format: 'money' as const,
            horizontal: false,
            points: chartRows.map((row) => ({ label: row.name, value: rounded(row.value) })),
          }
        : null,
      table: { total: totalRow!.n, rows: tableRows } satisfies ReportTable,
    };
  }

  private async orderStatus(companyId: string, query: ReportQuery, period: { from: string; to: string; label: string }) {
    const where = this.orderFilters(companyId, query, period.from, period.to);
    const value = moneySum(orders.total);
    const rows = await this.db
      .select({ status: orders.status, orders: count(), value })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(agents, eq(agents.id, orders.agentId))
      .where(where)
      .groupBy(orders.status);
    const chronological = [...rows].sort((a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status));
    const total = rows.reduce((sum, row) => sum + row.orders, 0);
    const dispatched = rows.filter((row) => row.status === 'Dispatched' || row.status === 'Closed').reduce((sum, row) => sum + row.orders, 0);
    const cancelled = rows.filter((row) => row.status === 'Rejected' || row.status === 'Cancelled').reduce((sum, row) => sum + row.orders, 0);
    // Everything not yet off the book: held orders are still open, so the three counts always add up to the total.
    const open = total - dispatched - cancelled;
    const sort = query.sort || 'status';
    const dir = query.dir ?? (sort === 'status' ? ('asc' as const) : ('desc' as const));
    const tableSorted = [...chronological].sort((a, b) => {
      let cmp = ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status);
      if (sort === 'orders') cmp = a.orders - b.orders;
      else if (sort === 'value') cmp = a.value - b.value;
      return dir === 'asc' ? cmp : -cmp;
    });
    const tableRows: ReportRow[] = tableSorted.map((row) => ({ label: row.status, status: row.status, orders: row.orders, value: rounded(row.value) }));
    return {
      sort,
      dir,
      selection: null,
      metrics: [
        { key: 'orders', label: 'Orders in the period', value: total, format: 'count', hint: 'Requests and orders by order date' },
        { key: 'open', label: 'Open', value: open, format: 'count', hint: 'Still on the book, not dispatched or closed' },
        { key: 'dispatched', label: 'Dispatched / closed', value: dispatched, format: 'count', hint: 'On the road or completed' },
        { key: 'cancelled', label: 'Rejected / cancelled', value: cancelled, format: 'count', hint: 'Not proceeding' },
      ] satisfies ReportMetric[],
      chart: total
        ? {
            kind: 'donut' as const,
            format: 'count' as const,
            horizontal: false,
            points: chronological.map((row) => ({ label: row.status, value: row.orders })),
          }
        : null,
      table: { total: tableRows.length, rows: tableRows } satisfies ReportTable,
    };
  }

  private async customerPurchase(
    companyId: string,
    query: ReportQuery,
    period: { from: string; to: string; label: string },
    page: { offset: number; limit: number },
  ) {
    const selection = await this.selectedCustomer(companyId, query, period);
    if (!selection) {
      return {
        sort: query.sort || 'date',
        dir: query.dir ?? ('desc' as const),
        selection: null,
        metrics: emptyCustomerMetrics(),
        chart: null,
        table: { total: 0, rows: [] } satisfies ReportTable,
      };
    }
    const like = query.q ? `%${query.q}%` : undefined;
    const agentIds = uniqueIds(query.agentIds);
    const where = and(
      this.orderFilters(companyId, { ...query, customerId: selection.customerId }, period.from, period.to, { purchasedOnly: true }),
      like
        ? or(
            ilike(orders.tallySoNumber, like),
            ilike(sql`'ORD-' || coalesce(${orders.orderNumber}, ${orders.number})`, like),
            ilike(sql`'REQ-' || ${orders.number}`, like),
            ilike(sql`cast(coalesce(${orders.orderNumber}, ${orders.number}) as text)`, like),
            ilike(sql`cast(${orders.number} as text)`, like),
          )
        : undefined,
    )!;
    const month = monthOf(orderTimestamp);
    const itemCount = sql<number>`(select count(*) from ${orderItems} where ${orderItems.orderId} = ${orders.id})::int`;
    const sort = query.sort || 'date';
    const dir = query.dir ?? 'desc';
    const order = (() => {
      if (sort === 'value') return dir === 'asc' ? asc(orders.total) : desc(orders.total);
      if (sort === 'items') return dir === 'asc' ? asc(itemCount) : desc(itemCount);
      return dir === 'asc' ? asc(orderTimestamp) : desc(orderTimestamp);
    })();
    const [monthly, rows, [totalRow], [summary], [invoiced]] = await Promise.all([
      this.db
        .select({ key: month, value: moneySum(orders.total) })
        .from(orders)
        .where(where)
        .groupBy(month)
        .orderBy(asc(month)),
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          orderNumber: orders.orderNumber,
          tallySoNumber: orders.tallySoNumber,
          placedAt: orders.placedAt,
          orderedAt: orders.orderedAt,
          items: itemCount,
          value: orders.total,
          status: orders.status,
        })
        .from(orders)
        .where(where)
        .orderBy(order)
        .offset(page.offset)
        .limit(page.limit || 100_000),
      this.db.select({ n: count() }).from(orders).where(where),
      this.db
        .select({ orders: count(), value: moneySum(orders.total) })
        .from(orders)
        .where(where),
      this.db
        .select({ value: moneySum(invoices.total) })
        .from(invoices)
        .innerJoin(orders, eq(orders.id, invoices.orderId))
        .where(
          and(
            ne(invoices.source, 'app'),
            eq(invoices.companyId, companyId),
            eq(invoices.customerId, selection.customerId),
            gte(invoiceDay, period.from),
            lte(invoiceDay, period.to),
            agentIds ? inArray(orders.agentId, agentIds) : undefined,
          ),
        ),
    ]);
    const byMonth = new Map(monthly.map((row) => [row.key, row.value]));
    const months = monthRange(period.from, period.to);
    const tableRows: ReportRow[] = rows.map((row) => {
      const effectiveAt = row.orderedAt ?? row.placedAt;
      return {
        id: row.id,
        label: orderLabel({ number: row.number, orderNumber: row.orderNumber, tallySoNumber: row.tallySoNumber }, effectiveAt),
        value: rounded(row.value),
        items: row.items,
        status: row.status,
        date: istDate(effectiveAt),
      };
    });
    return {
      sort,
      dir,
      selection,
      metrics: [
        { key: 'orders', label: 'Orders', value: summary!.orders, format: 'count', hint: 'Orders placed in the period' },
        { key: 'orderValue', label: 'Order value', value: rounded(summary!.value), format: 'money', hint: 'Value of these orders' },
        {
          key: 'average',
          label: 'Average order',
          value: summary!.orders ? rounded(summary!.value / summary!.orders) : 0,
          format: 'money',
          hint: 'Order value ÷ orders',
        },
        { key: 'invoices', label: 'Invoiced', value: rounded(invoiced!.value), format: 'money', hint: 'Numbered invoices dated in the period' },
      ] satisfies ReportMetric[],
      chart: summary!.orders
        ? {
            kind: 'trend' as const,
            format: 'money' as const,
            horizontal: false,
            points: months.map((m) => ({ label: m.short, value: rounded(byMonth.get(m.key)) })),
          }
        : null,
      table: { total: totalRow!.n, rows: tableRows } satisfies ReportTable,
    };
  }

  private async selectedCustomer(companyId: string, query: ReportQuery, period: { from: string; to: string }) {
    if (query.customerId) {
      const [row] = await this.db
        .select({ customerId: customers.id, business: customers.business })
        .from(customers)
        .innerJoin(customerCompanies, and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyId), isNull(customerCompanies.removedAt)))
        .where(eq(customers.id, query.customerId))
        .limit(1);
      return row ?? null;
    }
    const [row] = await this.db
      .select({ customerId: orders.customerId, business: customers.business })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .where(this.orderFilters(companyId, query, period.from, period.to, { purchasedOnly: true }))
      .groupBy(orders.customerId, customers.business)
      .orderBy(desc(moneySum(orders.total)))
      .limit(1);
    return row ?? null;
  }
}

function emptyCustomerMetrics(): ReportMetric[] {
  return [
    { key: 'orders', label: 'Orders', value: 0, format: 'count', hint: 'No orders in this period' },
    { key: 'orderValue', label: 'Order value', value: 0, format: 'money', hint: 'No orders in this period' },
    { key: 'average', label: 'Average order', value: 0, format: 'money', hint: 'Order value ÷ orders' },
    { key: 'invoices', label: 'Invoiced', value: 0, format: 'money', hint: 'Numbered invoices dated in the period' },
  ];
}

// Spreadsheet apps run cells that start with = + - @ as formulas, so those are quoted as text.
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function financialYearLabel(now: number) {
  const start = fyStart(now).slice(0, 4);
  return `FY ${start}–${String(Number(start) + 1).slice(2)}`;
}

function toCsv(tab: ReportTab, report: Report) {
  const rows = report.table?.rows ?? [];
  const header = CSV_COLUMNS[tab];
  const lines = rows.map((row) => header.map((column) => column.value(row)));
  const metrics = report.metrics.map((metric) => [metric.label, String(metric.value), metric.hint]);
  const meta = [
    [`${report.title} report`, report.period.label],
    ['Period', `${report.period.from} to ${report.period.to}`],
    ['Basis', report.period.basis === 'invoice' ? 'Invoice date' : 'Order date'],
    ...(report.selection ? [['Customer', report.selection.business]] : []),
    ['Generated', report.generatedAt],
    [],
    ['Summary'],
    ['Metric', 'Value', 'Note'],
    ...metrics,
    [],
  ];
  return [...meta, header.map((column) => column.label), ...lines].map((cells) => cells.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

interface CsvColumn {
  label: string;
  value: (row: ReportRow) => string;
}

const CSV_COLUMNS: Record<ReportTab, CsvColumn[]> = {
  sales: [
    { label: 'Month', value: (row) => row.label },
    { label: 'Invoices', value: (row) => String(row.invoices ?? 0) },
    { label: 'Net sales', value: (row) => String(row.value ?? 0) },
    { label: 'Outstanding', value: (row) => String(row.outstanding ?? 0) },
  ],
  revenue: [
    { label: 'Month', value: (row) => row.label },
    { label: 'Receipts', value: (row) => String(row.receipts ?? 0) },
    { label: 'Collected', value: (row) => String(row.collected ?? 0) },
  ],
  outstanding: [
    { label: 'Customer', value: (row) => row.label },
    { label: 'Agent', value: (row) => row.sub ?? 'Direct' },
    { label: 'Invoices', value: (row) => String(row.invoices ?? 0) },
    { label: 'Outstanding', value: (row) => String(row.outstanding ?? 0) },
  ],
  product: [
    { label: 'Product', value: (row) => row.label },
    { label: 'Short no.', value: (row) => row.sub ?? '' },
    { label: 'Quantity', value: (row) => String(row.quantity ?? 0) },
    { label: 'Unit', value: (row) => row.unit ?? '' },
    { label: 'Line value', value: (row) => String(row.value ?? 0) },
    { label: 'Orders', value: (row) => String(row.orders ?? 0) },
  ],
  customer: [
    { label: 'Customer', value: (row) => row.label },
    { label: 'Agent', value: (row) => row.sub ?? 'Direct' },
    { label: 'Orders', value: (row) => String(row.orders ?? 0) },
    { label: 'Order value', value: (row) => String(row.value ?? 0) },
  ],
  agent: [
    { label: 'Agent', value: (row) => row.label },
    { label: 'Territory', value: (row) => row.sub ?? '' },
    { label: 'Orders', value: (row) => String(row.orders ?? 0) },
    { label: 'Invoices', value: (row) => String(row.invoices ?? 0) },
    { label: 'Sales', value: (row) => String(row.value ?? 0) },
  ],
  'order-status': [
    { label: 'Status', value: (row) => row.label },
    { label: 'Orders', value: (row) => String(row.orders ?? 0) },
    { label: 'Value', value: (row) => String(row.value ?? 0) },
  ],
  'customer-purchase': [
    { label: 'Order', value: (row) => row.label },
    { label: 'Date', value: (row) => row.date ?? '' },
    { label: 'Items', value: (row) => String(row.items ?? 0) },
    { label: 'Value', value: (row) => String(row.value ?? 0) },
    { label: 'Status', value: (row) => row.status ?? '' },
  ],
};
