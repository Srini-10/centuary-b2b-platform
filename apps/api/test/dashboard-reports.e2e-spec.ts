import { COMPANY_HEADER, REPORT_TABS, type Dashboard, type Report } from '@cz/contracts';
import { fyStart, istDate } from '@cz/domain';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadEnv } from '../src/config/env.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';
import { DEFAULT_COMPANY_ID } from '../src/database/schema/index.js';

const env = loadEnv();
assertLocalDatabase(process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL);

const adminDb = new pg.Client({ connectionString: process.env.DATABASE_ADMIN_URL });
const webHeaders = { 'x-cz-client': 'admin', origin: env.ADMIN_ORIGIN };
const company = { [COMPANY_HEADER]: DEFAULT_COMPANY_ID };
let app: NestFastifyApplication;

const request = (method: 'GET' | 'POST', url: string, payload?: object, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload, headers });
const cookiesOf = (res: Awaited<ReturnType<typeof request>>) => res.cookies.map((c) => `${c.name}=${c.value}`).join('; ');

const office: Record<string, Record<string, string>> = {};
const as = (role: 'admin' | 'finance' | 'sales' | 'packing') => office[role]!;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await configureApp(app);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  await adminDb.connect();
  await adminDb.query(`delete from app.login_events where ip = '127.0.0.1'`);

  await Promise.all(
    (['admin', 'finance', 'sales', 'packing'] as const).map(async (role) => {
      const login = await request('POST', '/v1/auth/web/login', { email: `${role}@centuary.in`, password: 'Admin@123' }, webHeaders);
      expect(login.statusCode).toBe(200);
      office[role] = { ...webHeaders, ...company, cookie: cookiesOf(login) };
    }),
  );
});

afterAll(async () => {
  await adminDb.end();
  await app.close();
});

describe('Dashboard API (real DB verification & authorization)', () => {
  it('blocks unauthenticated callers and enforces role-scoped fields', async () => {
    expect((await request('GET', '/v1/dashboard')).statusCode).toBe(401);

    const adminRes = await request('GET', '/v1/dashboard', undefined, as('admin'));
    const financeRes = await request('GET', '/v1/dashboard', undefined, as('finance'));
    const salesRes = await request('GET', '/v1/dashboard', undefined, as('sales'));
    const packingRes = await request('GET', '/v1/dashboard', undefined, as('packing'));

    expect(adminRes.statusCode).toBe(200);
    expect(financeRes.statusCode).toBe(200);
    expect(salesRes.statusCode).toBe(200);
    expect(packingRes.statusCode).toBe(200);

    const adminBody = adminRes.json<Dashboard>();
    const financeBody = financeRes.json<Dashboard>();
    const salesBody = salesRes.json<Dashboard>();
    const packingBody = packingRes.json<Dashboard>();

    expect(adminBody.sales).not.toBeNull();
    expect(financeBody.sales).not.toBeNull();
    expect(adminBody.agents).not.toBeNull();
    expect(adminBody.topAgents).not.toBeNull();

    expect(salesBody.sales).toBeNull();
    expect(salesBody.agents).toBeNull();
    expect(salesBody.topAgents).toBeNull();
    for (const c of salesBody.topCustomers) expect(c.trend).toBeNull();

    expect(packingBody.sales).toBeNull();
    expect(packingBody.agents).not.toBeNull();
    expect(packingBody.topAgents).not.toBeNull();
    for (const c of packingBody.topCustomers) expect(c.trend).toBeNull();
  });

  it('computes all dashboard KPIs, debtors, and top lists accurately from PostgreSQL', async () => {
    const res = await request('GET', '/v1/dashboard', undefined, as('admin'));
    expect(res.statusCode).toBe(200);
    const body = res.json<Dashboard>();

    const fy = fyStart(Date.now());
    const month = istDate(Date.now()).slice(0, 7);

    const [ordersRow] = (
      await adminDb.query(
        `select
          count(*) filter (where status = 'Pending Approval')::int as pending_approval,
          count(*) filter (
            where status = 'Approved'
            and not exists (select 1 from app.packing_slips ps where ps.order_id = o.id and ps.status <> 'Cancelled')
          )::int as awaiting_packing,
          count(*) filter (where status in ('Approved','Packed','Proforma Invoice','Payment Confirmed','Invoice Generated'))::int as pipeline_count,
          coalesce(sum(total) filter (where status in ('Approved','Packed','Proforma Invoice','Payment Confirmed','Invoice Generated')), 0)::float as pipeline_value,
          count(*) filter (where status in ('Dispatched','Closed'))::int as dispatched
        from app.orders o
        where company_id = $1 and withdrawn_at is null`,
        [DEFAULT_COMPANY_ID],
      )
    ).rows;

    expect(body.pendingApproval).toBe(ordersRow.pending_approval);
    expect(body.awaitingPacking).toBe(ordersRow.awaiting_packing);
    expect(body.pipelineCount).toBe(ordersRow.pipeline_count);
    expect(body.pipelineValue).toBeCloseTo(ordersRow.pipeline_value, 2);
    expect(body.dispatched).toBe(ordersRow.dispatched);

    const [salesRow] = (
      await adminDb.query(
        `select
          coalesce(sum(total) filter (where (date at time zone 'Asia/Kolkata')::date >= $2::date), 0)::float as ytd,
          coalesce(sum(total) filter (where to_char(date at time zone 'Asia/Kolkata', 'YYYY-MM') = $3), 0)::float as mtd
        from app.invoices
        where company_id = $1 and source <> 'app'`,
        [DEFAULT_COMPANY_ID, fy, month],
      )
    ).rows;

    const [revRow] = (
      await adminDb.query(
        `select coalesce(sum(p.amount), 0)::float as revenue
        from app.payments p
        join app.invoices i on i.id = p.invoice_id
        where i.company_id = $1 and i.source <> 'app' and i.pay_status in ('Verified', 'Closed')
          and (p.received_at at time zone 'Asia/Kolkata')::date >= $2::date`,
        [DEFAULT_COMPANY_ID, fy],
      )
    ).rows;

    expect(body.sales?.ytd).toBeCloseTo(salesRow.ytd, 2);
    expect(body.sales?.mtd).toBeCloseTo(salesRow.mtd, 2);
    expect(body.sales?.revenue).toBeCloseTo(revRow.revenue, 2);
    expect(body.sales?.trend).toHaveLength(8);

    const [custRow] = (
      await adminDb.query(
        `select
          count(*)::int as total,
          count(*) filter (where u.status = 'active')::int as active
        from app.customers c
        join app.users u on u.id = c.user_id
        join app.customer_companies cc on cc.customer_id = c.id and cc.company_id = $1 and cc.removed_at is null`,
        [DEFAULT_COMPANY_ID],
      )
    ).rows;
    expect(body.customers).toEqual({ total: custRow.total, active: custRow.active });

    const debtorRows = (
      await adminDb.query(
        `select customer_id, round(sum(greatest(total - paid, 0)))::int as outstanding
        from app.invoices
        where company_id = $1 and source <> 'app'
        group by customer_id
        having round(sum(greatest(total - paid, 0))) > 0
        order by outstanding desc`,
        [DEFAULT_COMPANY_ID],
      )
    ).rows;

    expect(body.debtorCount).toBe(debtorRows.length);
    expect(body.outstanding).toBe(debtorRows.reduce((s, r) => s + r.outstanding, 0));
    expect(body.debtors.length).toBe(Math.min(5, debtorRows.length));
  });

  it('returns clean empty figures for an enabled company with no transactions', async () => {
    const emptyCompanyRes = await adminDb.query(
      `select id from app.companies where id <> $1 and enabled = true and not exists (select 1 from app.orders o where o.company_id = companies.id) limit 1`,
      [DEFAULT_COMPANY_ID],
    );
    if (!emptyCompanyRes.rows.length) return;
    const emptyId = emptyCompanyRes.rows[0].id as string;
    const res = await request('GET', '/v1/dashboard', undefined, { ...as('admin'), [COMPANY_HEADER]: emptyId });
    expect(res.statusCode).toBe(200);
    const body = res.json<Dashboard>();
    expect(body.pendingApproval).toBe(0);
    expect(body.awaitingPacking).toBe(0);
    expect(body.pipelineCount).toBe(0);
    expect(body.pipelineValue).toBe(0);
    expect(body.outstanding).toBe(0);
    expect(body.debtors).toEqual([]);
    expect(body.topProducts).toEqual([]);
    expect(body.topCustomers).toEqual([]);
    expect(body.topAgents).toEqual([]);
  });
});

describe('Reports API (all 8 tabs, filters, sorting, pagination, export, authorization)', () => {
  it('enforces reports access for admin and finance only, blocking sales, packing, and unauthenticated users', async () => {
    expect((await request('GET', '/v1/reports/sales')).statusCode).toBe(401);
    expect((await request('GET', '/v1/reports/sales', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/reports/sales/export', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/reports/sales', undefined, as('packing'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/reports/sales', undefined, as('finance'))).statusCode).toBe(200);
    expect((await request('GET', '/v1/reports/sales', undefined, as('admin'))).statusCode).toBe(200);
    expect((await request('GET', '/v1/reports/unknown-tab', undefined, as('admin'))).statusCode).toBe(400);
  });

  it('validates invalid date ranges with 400 problem responses', async () => {
    const reversed = await request('GET', '/v1/reports/sales?from=2026-12-01&to=2026-04-01', undefined, as('admin'));
    expect(reversed.statusCode).toBe(400);
    const tooWide = await request('GET', '/v1/reports/sales?from=2020-01-01&to=2026-12-01', undefined, as('admin'));
    expect(tooWide.statusCode).toBe(400);
  });

  it('serves accurate real database data across every report tab and exports CSV', async () => {
    await Promise.all(
      REPORT_TABS.map(async (tab) => {
        const res = await request('GET', `/v1/reports/${tab}`, undefined, as('admin'));
        expect(res.statusCode).toBe(200);
        const report = res.json<Report>();
        expect(report.tab).toBe(tab);
        expect(report.metrics).toHaveLength(4);
        expect(report.table).not.toBeNull();

        const csvRes = await request('GET', `/v1/reports/${tab}/export`, undefined, as('admin'));
        expect(csvRes.statusCode).toBe(200);
        expect(csvRes.headers['content-type']).toContain('text/csv');
        expect(csvRes.headers['content-disposition']).toContain(`${tab}-report-`);
        expect(csvRes.body).toContain(`${report.title} report`);
        expect(csvRes.body).toContain('Summary');
      }),
    );
  });

  it('matches Sales, Revenue, Outstanding, and Order Status calculations against SQL', async () => {
    const fy = fyStart(Date.now());
    const today = istDate(Date.now());

    // Sales
    const salesReport = (await request('GET', '/v1/reports/sales', undefined, as('admin'))).json<Report>();
    const [sqlSales] = (
      await adminDb.query(
        `select count(*)::int as invoices, count(distinct customer_id)::int as customers, coalesce(sum(total), 0)::float as sales
        from app.invoices
        where company_id = $1 and source <> 'app' and (date at time zone 'Asia/Kolkata')::date between $2::date and $3::date`,
        [DEFAULT_COMPANY_ID, fy, today],
      )
    ).rows;
    expect(salesReport.metrics.find((m) => m.key === 'sales')?.value).toBeCloseTo(sqlSales.sales, 2);
    expect(salesReport.metrics.find((m) => m.key === 'invoices')?.value).toBe(sqlSales.invoices);
    expect(salesReport.metrics.find((m) => m.key === 'customers')?.value).toBe(sqlSales.customers);

    // Revenue
    const revReport = (await request('GET', '/v1/reports/revenue', undefined, as('admin'))).json<Report>();
    const [sqlRev] = (
      await adminDb.query(
        `select count(*)::int as receipts, count(distinct i.customer_id)::int as customers, coalesce(sum(p.amount), 0)::float as collected
        from app.payments p
        join app.invoices i on i.id = p.invoice_id
        where i.company_id = $1 and i.source <> 'app' and i.pay_status in ('Verified', 'Closed')
          and (p.received_at at time zone 'Asia/Kolkata')::date between $2::date and $3::date`,
        [DEFAULT_COMPANY_ID, fy, today],
      )
    ).rows;
    expect(revReport.metrics.find((m) => m.key === 'collected')?.value).toBeCloseTo(sqlRev.collected, 2);
    expect(revReport.metrics.find((m) => m.key === 'receipts')?.value).toBe(sqlRev.receipts);

    // Outstanding
    const outReport = (await request('GET', '/v1/reports/outstanding', undefined, as('admin'))).json<Report>();
    const [sqlOut] = (
      await adminDb.query(
        `select count(*)::int as invoices, count(distinct customer_id)::int as customers, coalesce(sum(greatest(total - paid, 0)), 0)::float as outstanding
        from app.invoices
        where company_id = $1 and source <> 'app' and total > paid`,
        [DEFAULT_COMPANY_ID],
      )
    ).rows;
    expect(outReport.metrics.find((m) => m.key === 'outstanding')?.value).toBeCloseTo(sqlOut.outstanding, 2);
    expect(outReport.metrics.find((m) => m.key === 'customers')?.value).toBe(sqlOut.customers);
    expect(outReport.metrics.find((m) => m.key === 'invoices')?.value).toBe(sqlOut.invoices);
    expect(outReport.table?.total).toBe(sqlOut.customers);

    // Order Status
    const statusReport = (await request('GET', '/v1/reports/order-status', undefined, as('admin'))).json<Report>();
    const [sqlOrders] = (
      await adminDb.query(
        `select count(*)::int as total
        from app.orders
        where company_id = $1 and withdrawn_at is null and not (placed_by like 'Tally (%' and status = 'Cancelled')
          and (coalesce(ordered_at, placed_at) at time zone 'Asia/Kolkata')::date between $2::date and $3::date`,
        [DEFAULT_COMPANY_ID, fy, today],
      )
    ).rows;
    expect(statusReport.metrics.find((m) => m.key === 'orders')?.value).toBe(sqlOrders.total);
  });

  it('supports sorting, searching, filtering, and pagination across report tables', async () => {
    // Sales sorting keeps chart chronological while sorting table rows
    const salesDesc = (await request('GET', '/v1/reports/sales?sort=value&dir=desc', undefined, as('admin'))).json<Report>();
    expect(salesDesc.sort).toBe('value');
    expect(salesDesc.dir).toBe('desc');
    const salesValues = (salesDesc.table?.rows ?? []).map((r) => r.value ?? 0);
    expect(salesValues).toEqual([...salesValues].sort((a, b) => b - a));

    // Product pagination & sorting
    const prodPage1 = (await request('GET', '/v1/reports/product?sort=orders&dir=desc&limit=2&offset=0', undefined, as('admin'))).json<Report>();
    const prodPage2 = (await request('GET', '/v1/reports/product?sort=orders&dir=desc&limit=2&offset=2', undefined, as('admin'))).json<Report>();
    expect(prodPage1.table?.rows.length).toBeLessThanOrEqual(2);
    if ((prodPage1.table?.total ?? 0) > 2) {
      expect(prodPage2.table?.rows[0]?.id).not.toBe(prodPage1.table?.rows[0]?.id);
    }

    // Search on product
    const firstProd = prodPage1.table?.rows[0];
    if (firstProd) {
      const searched = (await request('GET', `/v1/reports/product?q=${encodeURIComponent(firstProd.label)}`, undefined, as('admin'))).json<Report>();
      expect(searched.table?.rows.some((r) => r.id === firstProd.id)).toBe(true);
    }

    // Customer Purchase auto-selection, search, and explicit customer selection
    const cpAuto = (await request('GET', '/v1/reports/customer-purchase', undefined, as('admin'))).json<Report>();
    if (cpAuto.selection) {
      const cpExplicit = (await request('GET', `/v1/reports/customer-purchase?customerId=${cpAuto.selection.customerId}`, undefined, as('admin'))).json<Report>();
      expect(cpExplicit.selection?.customerId).toBe(cpAuto.selection.customerId);
      expect(cpExplicit.table?.total).toBe(cpAuto.table?.total);
      const firstOrder = cpExplicit.table?.rows[0];
      if (firstOrder) {
        const cpSearch = (
          await request('GET', `/v1/reports/customer-purchase?customerId=${cpAuto.selection.customerId}&q=${encodeURIComponent(firstOrder.label)}`, undefined, as('admin'))
        ).json<Report>();
        expect(cpSearch.table?.rows.some((r) => r.id === firstOrder.id)).toBe(true);
      }
    }

    // Agent filter
    const agentRes = (await request('GET', '/v1/reports/agent', undefined, as('admin'))).json<Report>();
    const firstAgent = agentRes.table?.rows[0];
    if (firstAgent?.id) {
      const filtered = (await request('GET', `/v1/reports/agent?agentIds=${firstAgent.id}`, undefined, as('admin'))).json<Report>();
      expect(filtered.table?.total).toBe(1);
      expect(filtered.table?.rows[0]?.id).toBe(firstAgent.id);
    }
  });
});
