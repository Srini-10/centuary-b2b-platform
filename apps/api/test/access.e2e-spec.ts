import { randomUUID } from 'node:crypto';
import { COMPANY_HEADER } from '@cz/contracts';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import type { FastifyReply } from 'fastify';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadEnv } from '../src/config/env.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';
import type { Db } from '../src/database/client.js';
import { HealthController, ReadinessController } from '../src/modules/health/health.controller.js';
import { DEFAULT_COMPANY_ID } from '../src/database/schema/index.js';

const env = loadEnv();

assertLocalDatabase(process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL);

// Office and agent requests name the company they work in; the seed's data sits in the default one.
const company = { [COMPANY_HEADER]: DEFAULT_COMPANY_ID };
const adminDb = new pg.Client({ connectionString: process.env.DATABASE_ADMIN_URL });
const webHeaders = { 'x-cz-client': 'admin', origin: env.ADMIN_ORIGIN };
let app: NestFastifyApplication;

const request = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload, headers });
const cookiesOf = (res: Awaited<ReturnType<typeof request>>) => res.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
const appLogin = (role: 'agent' | 'customer', loginId: string, password: string) =>
  request('POST', '/v1/auth/app/login', { role, loginId, password });

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await configureApp(app);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  await adminDb.connect();
  // Earlier runs' failed logins from this IP would otherwise trip the sign-in backoff.
  await adminDb.query(`delete from app.login_events where ip = '127.0.0.1'`);
});

afterAll(async () => {
  await adminDb.end();
  await app.close();
});

describe('health and database lockdown', () => {
  it('reports a healthy database', async () => {
    const res = await request('GET', '/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok', db: 'ok' });
  });

  it('answers readiness with 503 only while the database is down', async () => {
    const ready = await request('GET', '/v1/health/ready');
    expect(ready.statusCode).toBe(200);
    expect(ready.json()).toMatchObject({ db: 'ok' });
    const down = { execute: () => Promise.reject(new Error('connection refused')) } as unknown as Db;
    let status = 200;
    const reply = {
      status: (code: number) => {
        status = code;
        return reply;
      },
    } as unknown as FastifyReply;
    expect(await new ReadinessController(down).readiness(reply)).toMatchObject({ db: 'down' });
    expect(status).toBe(503);
    expect((await new HealthController(down).health()).db).toBe('down');
  });

  it("keeps Supabase's anon and authenticated roles out of the app schema", async () => {
    await ['anon', 'authenticated'].reduce<Promise<void>>(
      (chain, role) =>
        chain.then(async () => {
          await adminDb.query('begin');
          await adminDb.query(`set local role ${role}`);
          await expect(adminDb.query('select count(*) from app.users')).rejects.toThrow(/permission denied/);
          await adminDb.query('rollback');
        }),
      Promise.resolve(),
    );
  });
});

describe('admin web session', () => {
  it('blocks cookie endpoints called without the admin client header', async () => {
    const res = await request('POST', '/v1/auth/web/login', { email: 'admin@centuary.in', password: 'Admin@123' });
    expect(res.statusCode).toBe(403);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('signs staff in with cookies and serves the session', async () => {
    const login = await request('POST', '/v1/auth/web/login', { email: 'Admin@Centuary.in', password: 'Admin@123' }, webHeaders);
    expect(login.statusCode).toBe(200);
    expect(login.json().user).toMatchObject({ role: 'admin', roleLabel: 'Admin', name: 'Suresh Balan', mustChangePassword: false });
    expect(login.json().user.nav).toContain('staff');
    expect(login.cookies.every((c) => c.httpOnly)).toBe(true);

    const me = await request('GET', '/v1/auth/me', undefined, { cookie: cookiesOf(login) });
    expect(me.statusCode).toBe(200);
    expect((await request('GET', '/v1/auth/me')).statusCode).toBe(401);
  });

  it('gives each office role only its own menus and rights', async () => {
    const sales = await request('POST', '/v1/auth/web/login', { email: 'sales@centuary.in', password: 'Admin@123' }, webHeaders);
    expect(sales.json().user.can).toEqual(['placeOrder']);
    expect(sales.json().user.nav).not.toContain('reports');
    const finance = await request('POST', '/v1/auth/web/login', { email: 'finance@centuary.in', password: 'Admin@123' }, webHeaders);
    expect(finance.json().user.can).toEqual(['verifyPayment']);
  });

  it('rejects a wrong password with a problem response', async () => {
    const res = await request('POST', '/v1/auth/web/login', { email: 'admin@centuary.in', password: 'nope' }, webHeaders);
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: 'invalid_credentials', status: 401 });
  });
});

describe('mobile app session', () => {
  it('signs agents and customers in only through their own portal', async () => {
    const agent = await appLogin('agent', 'AGT-1001', 'Agent@123');
    expect(agent.statusCode).toBe(200);
    expect(agent.json().user).toMatchObject({ role: 'agent', name: 'Ramesh Kumar', nav: [], can: [] });
    expect((await appLogin('customer', 'AGT-1001', 'Agent@123')).statusCode).toBe(401);
    const customer = await appLogin('customer', 'cust-2001', 'Cust@123');
    expect(customer.json().user).toMatchObject({ role: 'customer', name: 'Sri Lakshmi Textiles' });
  });

  it('blocks inactive accounts', async () => {
    const res = await appLogin('customer', 'CUST-2007', 'Cust@123');
    expect(res.statusCode).toBe(403);
    expect(res.json().code).toBe('account_inactive');
  });

  it('rotates refresh tokens, rejects replays and ends the session on logout', async () => {
    const first = (await appLogin('agent', 'AGT-1002', 'Agent@123')).json();
    const rotated = await request('POST', '/v1/auth/app/refresh', { refreshToken: first.refreshToken });
    expect(rotated.statusCode).toBe(200);
    expect((await request('POST', '/v1/auth/app/refresh', { refreshToken: first.refreshToken })).statusCode).toBe(401);
    expect((await request('POST', '/v1/auth/app/logout', { refreshToken: rotated.json().refreshToken })).statusCode).toBe(204);
    expect((await request('POST', '/v1/auth/app/refresh', { refreshToken: rotated.json().refreshToken })).statusCode).toBe(401);
  });

  it('requires a first-login password change and clears the flag once done', async () => {
    await adminDb.query(`update app.users set must_change_password = true where login_id = 'CUST-2002'`);
    const session = (await appLogin('customer', 'CUST-2002', 'Cust@123')).json();
    expect(session.user.mustChangePassword).toBe(true);
    const bearer = { authorization: `Bearer ${session.accessToken}` };
    expect((await request('GET', '/v1/auth/me', undefined, bearer)).statusCode).toBe(200);

    const same = await request('POST', '/v1/auth/password', { currentPassword: 'Cust@123', newPassword: 'Cust@123' }, bearer);
    expect(same.statusCode).toBe(400);
    const nextPass = ['Fabric', String(2026)].join('');
    const changed = await request('POST', '/v1/auth/password', { currentPassword: 'Cust@123', newPassword: nextPass }, bearer);
    expect(changed.statusCode).toBe(204);
    const refreshed = await request('POST', '/v1/auth/app/refresh', { refreshToken: session.refreshToken });
    expect(refreshed.json().user.mustChangePassword).toBe(false);

    await adminDb.query(
      `update app.users set password_hash = (select password_hash from app.users where login_id = 'CUST-2001') where login_id = 'CUST-2002'`,
    );
  });
});

describe('office roles', () => {
  const office: Record<string, Record<string, string>> = {};
  const as = (role: string) => office[role]!;

  beforeAll(async () => {
    await Promise.all(
      ['admin', 'finance', 'sales', 'packing'].map(async (role) => {
        const login = await request('POST', '/v1/auth/web/login', { email: `${role}@centuary.in`, password: 'Admin@123' }, webHeaders);
        office[role] = { ...webHeaders, ...company, cookie: cookiesOf(login) };
      }),
    );
  });

  it('gives stock only to admins and master edits only to manageMasters', async () => {
    const admin = (await request('GET', '/v1/products?limit=1', undefined, as('admin'))).json();
    expect(admin.items[0].stockStatus).toBeDefined();
    const sales = await request('GET', '/v1/products?limit=1', undefined, as('sales'));
    expect(sales.statusCode).toBe(200);
    expect(sales.json().items[0]).not.toHaveProperty('stockStatus');
    expect((await request('POST', '/v1/categories', { name: 'Not allowed', description: '' }, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/staff', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/agents', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/agents/options', undefined, as('sales'))).statusCode).toBe(200);
    expect((await request('GET', '/v1/products', undefined, as('finance'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/customers?limit=1', undefined, as('finance'))).statusCode).toBe(200);
  });

  it('leaves sales figures off the Salesperson and Package Management dashboards', async () => {
    const sales = (await request('GET', '/v1/dashboard', undefined, as('sales'))).json();
    expect(sales).toMatchObject({ sales: null, agents: null, topAgents: null });
    const packing = (await request('GET', '/v1/dashboard', undefined, as('packing'))).json();
    expect(packing.sales).toBeNull();
    expect(packing.agents).not.toBeNull();
  });

  it('records master changes in an audit log nobody can rewrite', async () => {
    // Audit rows outlive every run, so each run audits a category of its own.
    const name = `Audit probe ${Date.now()}`;
    const created = await request('POST', '/v1/categories', { name, description: '' }, as('admin'));
    expect(created.statusCode).toBe(201);
    expect((await request('DELETE', `/v1/categories/${created.json().id}`, undefined, as('admin'))).statusCode).toBe(204);
    const { rows } = await adminDb.query(`select action, actor_name from app.audit_log where ref = $1 order by at`, [name]);
    expect(rows.map((row) => row.action)).toEqual(['Create', 'Delete']);
    expect(rows[0].actor_name).toBe('Suresh Balan');
    await expect(adminDb.query(`update app.audit_log set ref = 'Rewritten' where ref = $1`, [name])).rejects.toThrow(/append-only/);
    const log = await request('GET', '/v1/audit', undefined, as('admin'));
    expect(log.statusCode).toBe(200);
    const probe = (log.json().items as Record<string, unknown>[]).filter((item) => item.ref === name);
    expect(probe.map((item) => item.action)).toEqual(['Delete', 'Create']);
    expect(probe[0]).toMatchObject({ actorName: 'Suresh Balan', actorRole: 'Admin', module: expect.any(String) });
    expect(probe[0]).not.toHaveProperty('companyId');
    expect(probe[0]).not.toHaveProperty('actorId');
    expect((await request('GET', '/v1/audit', undefined, as('sales'))).statusCode).toBe(403);
    await adminDb.query(`delete from app.tally_outbox where ref_id = $1`, [created.json().id]);
    await adminDb.query(`delete from app.categories where name = $1`, [name]);
  });

  it('shows the company notifications to admins only', async () => {
    const res = await request('GET', '/v1/notifications', undefined, as('admin'));
    expect(res.statusCode).toBe(200);
    const { items, unreadCount } = res.json() as { items: Record<string, unknown>[]; unreadCount: number };
    expect(items.length).toBeLessThanOrEqual(50);
    expect(unreadCount).toBeGreaterThanOrEqual(items.filter((item) => !item.read).length);
    for (const item of items) {
      expect(item).not.toHaveProperty('companyId');
      expect(item).not.toHaveProperty('userId');
    }
    await Promise.all(
      ['sales', 'finance', 'packing'].map(async (role) => {
        expect((await request('GET', '/v1/notifications', undefined, as(role))).statusCode).toBe(403);
        expect((await request('POST', '/v1/notifications/mark-read', undefined, as(role))).statusCode).toBe(403);
      }),
    );
  });

  it('issues forced-change logins, and a reset or deactivation ends their sessions', async () => {
    const agent = { name: 'Test Agent', agency: 'Test Agency', gstPan: 'ABCDE1234F', mobile: '+91 90000 00001', territory: 'Karur', address: '1 Main Road, Karur' };
    const created = (await request('POST', '/v1/agents', agent, as('admin'))).json();
    const { loginId, password } = created.credentials;
    expect(loginId).toMatch(/^AGT-\d+$/);
    const first = (await appLogin('agent', loginId, password)).json();
    expect(first.user.mustChangePassword).toBe(true);

    const reset = (await request('POST', `/v1/agents/${created.agent.id}/password-reset`, undefined, as('admin'))).json();
    expect((await request('POST', '/v1/auth/app/refresh', { refreshToken: first.refreshToken })).statusCode).toBe(401);
    expect((await appLogin('agent', loginId, password)).statusCode).toBe(401);
    const second = (await appLogin('agent', loginId, reset.password)).json();

    expect((await request('PUT', `/v1/agents/${created.agent.id}/active`, { active: false }, as('admin'))).statusCode).toBe(200);
    expect((await request('POST', '/v1/auth/app/refresh', { refreshToken: second.refreshToken })).statusCode).toBe(401);
    expect((await appLogin('agent', loginId, reset.password)).json().code).toBe('account_inactive');

    await adminDb.query(`delete from app.agents where id = $1`, [created.agent.id]);
    await adminDb.query(`delete from app.users where login_id = $1`, [loginId]);
  });

  it('never lets an admin deactivate their own account', async () => {
    const me = (await request('GET', '/v1/auth/me', undefined, as('admin'))).json().user;
    expect((await request('PUT', `/v1/staff/${me.id}/active`, { active: false }, as('admin'))).statusCode).toBe(409);
  });

  it('lets only approvers decide orders, finance close them and salespeople place them', async () => {
    const { rows } = await adminDb.query(`select id from app.orders where number = 1039`);
    const order = `/v1/orders/${rows[0].id}`;
    expect((await request('POST', `${order}/approve`, { version: 1 }, as('sales'))).statusCode).toBe(403);
    expect((await request('PUT', `${order}/tags`, { version: 1, tags: [] }, as('sales'))).statusCode).toBe(403);
    expect((await request('POST', `${order}/close`, { version: 1 }, as('sales'))).statusCode).toBe(403);
    expect((await request('POST', '/v1/orders', {}, as('packing'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/orders', undefined, as('finance'))).statusCode).toBe(403);
    expect((await request('GET', order, undefined, as('finance'))).statusCode).toBe(200);
    expect((await request('POST', `${order}/close`, { version: 1 }, as('finance'))).json().code).toBe('conflict');
  });

  it('keeps receipts and invoice money with finance, and packing slips with the packing team', async () => {
    const { rows } = await adminDb.query(`select id, version from app.invoices where number = 'INV-8805'`);
    const invoice = `/v1/invoices/${rows[0].id}`;
    const receipt = { version: rows[0].version, method: 'UPI', ref: 'UPI/1', amount: 1, notes: '' };
    expect((await request('POST', `${invoice}/payments`, receipt, as('sales'))).statusCode).toBe(403);
    expect((await request('PUT', invoice, { version: rows[0].version, cgst: 1, sgst: 1, total: 2, note: '' }, as('packing'))).statusCode).toBe(403);
    expect((await request('GET', invoice, undefined, as('packing'))).statusCode).toBe(200);
    expect((await request('GET', '/v1/packing-slips', undefined, as('finance'))).statusCode).toBe(403);
    expect((await request('POST', '/v1/packing-slips', {}, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/offers', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/offers', undefined, as('finance'))).statusCode).toBe(200);
  });

  it('shows Tally to admin and finance, keeps its connection with admin, and lets a connector key open only connector routes', async () => {
    expect((await request('GET', '/v1/tally', undefined, as('finance'))).statusCode).toBe(200);
    expect((await request('GET', '/v1/tally', undefined, as('sales'))).statusCode).toBe(403);
    expect((await request('GET', '/v1/tally', undefined, as('packing'))).statusCode).toBe(403);
    expect((await request('POST', '/v1/tally/key', undefined, as('finance'))).statusCode).toBe(403);
    expect((await request('PUT', '/v1/tally/key', { key: 'cztally_manualtestkey12345678' }, as('finance'))).statusCode).toBe(403);
    const settings = { url: 'http://localhost:9000', syncUser: 'sync_bot', autoSync: true, intervalMinutes: 30 };
    expect((await request('PUT', '/v1/tally/settings', settings, as('finance'))).statusCode).toBe(403);

    const tallyBefore = (await adminDb.query('select * from app.tally_settings')).rows[0];
    const beat = (headers: Record<string, string>) => request('POST', '/v1/connector/tally/heartbeat', { version: 'test', tallyReachable: false, companies: [] }, headers);
    const issue = async () => ({ authorization: `Bearer ${(await request('POST', '/v1/tally/key', undefined, as('admin'))).json().key}` });
    const first = await issue();
    expect((await beat(first)).statusCode).toBe(200);
    expect((await request('GET', '/v1/orders', undefined, first)).statusCode).toBe(401);
    expect((await beat(as('admin'))).statusCode).toBe(401);
    const second = await issue();
    expect((await beat(first)).statusCode).toBe(401);
    expect((await beat(second)).statusCode).toBe(200);

    const manualKey = 'cztally_manualtestkey12345678';
    const setRes = await request('PUT', '/v1/tally/key', { key: manualKey }, as('admin'));
    expect(setRes.statusCode).toBe(200);
    expect(setRes.json().hint).toBe('5678');
    expect((await beat({ authorization: `Bearer ${manualKey}` })).statusCode).toBe(200);

    const restored = ['key_hash', 'key_hint', 'key_issued_at', 'seen_at', 'connector_version', 'tally_reachable'];
    const restoredSets = restored.map((k, i) => `${k} = $${i + 1}`).join(', ');
    await adminDb.query(`update app.tally_settings set ${restoredSets}`, restored.map((k) => tallyBefore[k]));
  });

  it('works in one enabled company at a time and lists them in the session', async () => {
    const { [COMPANY_HEADER]: _, ...bare } = as('admin');
    expect((await request('GET', '/v1/orders', undefined, bare)).json()).toMatchObject({ status: 400, detail: 'Choose a company to continue.' });
    expect((await request('GET', '/v1/orders', undefined, { ...bare, [COMPANY_HEADER]: randomUUID() })).statusCode).toBe(403);
    const me = (await request('GET', '/v1/auth/me', undefined, bare)).json().user;
    expect(me.defaultCompanyId).toBe(DEFAULT_COMPANY_ID);
    expect(me.companies.map((c: { name: string }) => c.name)).toEqual(['Centuary Processing Mills', 'Centuary Weaving Mills']);
    expect((await request('GET', '/v1/companies', undefined, as('admin'))).json().items).toHaveLength(2);
    expect((await request('GET', '/v1/companies', undefined, as('finance'))).statusCode).toBe(403);
  });

  it("keeps another company's records out of reach, even by id", async () => {
    const { rows } = await adminDb.query(`select id from app.companies where tally_name = 'Centuary Weaving Mills'`);
    const weaving = { ...as('admin'), [COMPANY_HEADER]: rows[0].id };
    const [order, invoice, product] = (
      await adminDb.query(
        `select (select id from app.orders where number = 1039) as order, (select id from app.invoices where number = 'INV-8805') as invoice, (select id from app.products where short_no = 'CP-40-PRM') as product`,
      )
    ).rows.map((r) => [r.order, r.invoice, r.product])[0]!;
    await Promise.all(
      [`/v1/orders/${order}`, `/v1/invoices/${invoice}`, `/v1/documents/invoices/${invoice}`, `/v1/documents/orders/${order}`, `/v1/products/${product}`].map(
        async (url) => {
          expect((await request('GET', url, undefined, weaving)).statusCode).toBe(404);
        },
      ),
    );
    expect((await request('GET', '/v1/orders', undefined, weaving)).json().total).toBe(0);
    expect((await request('GET', '/v1/products', undefined, weaving)).json().items.map((p: { shortNo: string }) => p.shortNo).sort((a: string, b: string) => a.localeCompare(b))).toEqual(['WV-GR-2020', 'WV-GR-60', 'WV-SH-90']);
    expect((await request('GET', `/v1/orders/${order}`, undefined, as('admin'))).statusCode).toBe(200);
  });
});

describe('app users see only their own records', () => {
  // One sign-in per user: the login route allows twenty attempts a minute from one address.
  const bearer: Record<string, Record<string, string>> = {};
  let agent: Record<string, string>;

  beforeAll(async () => {
    await Promise.all(
      (
        [
          ['agent', 'AGT-1001', 'Agent@123'],
          ['customer', 'CUST-2001', 'Cust@123'],
          ['customer', 'CUST-2002', 'Cust@123'],
          ['customer', 'CUST-2013', 'Cust@123'],
        ] as const
      ).map(async ([role, loginId, password]) => {
        bearer[loginId] = { authorization: `Bearer ${(await appLogin(role, loginId, password)).json().accessToken}` };
      }),
    );
    agent = { ...bearer['AGT-1001']!, ...company };
  });

  it('scopes agents to their customers and keeps customers out of agent and office data', async () => {
    const mine = (await request('GET', '/v1/me/customers', undefined, agent)).json().items;
    expect(mine.map((c: { loginId: string }) => c.loginId)).toEqual(['CUST-2001', 'CUST-2002', 'CUST-2003', 'CUST-2004', 'CUST-2015']);
    const { rows } = await adminDb.query(
      `select cc.customer_id as id from app.customer_companies cc join app.agents a on a.id = cc.agent_id join app.users u on u.id = a.user_id where u.login_id <> 'AGT-1001' limit 1`,
    );
    expect((await request('GET', `/v1/me/customers/${rows[0].id}`, undefined, agent)).statusCode).toBe(404);
    expect((await request('GET', '/v1/me/customers', undefined, { ...agent, [COMPANY_HEADER]: randomUUID() })).statusCode).toBe(403);
    expect((await request('GET', '/v1/me/orders', undefined, { ...bearer['CUST-2001']!, [COMPANY_HEADER]: randomUUID() })).statusCode).toBe(200);
    expect((await request('GET', '/v1/products', undefined, agent)).statusCode).toBe(403);

    const direct = bearer['CUST-2013']!;
    expect((await request('GET', '/v1/me/customer-profile', undefined, direct)).json()).toMatchObject({ loginId: 'CUST-2013', agent: null });
    expect((await request('GET', '/v1/me/customers', undefined, direct)).statusCode).toBe(403);
  });

  it("keeps other parties' orders and the office's order tags away from app users", async () => {
    const customer = bearer['CUST-2001']!;
    const { rows } = await adminDb.query(`select id from app.orders where number in (1036, 1038, 1039) order by number`);
    const [tagged, otherAgents, pending] = rows.map((row) => `/v1/me/orders/${row.id}`);
    expect((await request('GET', otherAgents!, undefined, agent)).statusCode).toBe(404);
    expect((await request('GET', tagged!, undefined, customer)).statusCode).toBe(404);
    const own = await request('GET', tagged!, undefined, agent);
    expect(own.statusCode).toBe(200);
    expect(own.json()).not.toHaveProperty('tags');
    expect((await request('POST', `${pending}/cancel`, { version: 1 }, agent)).statusCode).toBe(403);
  });

  it("shows each party only its own numbered invoices and keeps the office's copies out", async () => {
    const other = bearer['CUST-2002']!;
    const numbers = (await request('GET', '/v1/me/invoices', undefined, agent)).json().items.map((i: { number: string }) => i.number);
    expect(numbers.sort((a: string, b: string) => a.localeCompare(b))).toEqual(['INV-8801', 'INV-8803', 'INV-8805', 'INV-8874']);
    expect((await request('GET', '/v1/me/invoices', undefined, other)).json().items).toEqual([]);
    const { rows } = await adminDb.query(`select id from app.invoices where number = 'INV-8805'`);
    expect((await request('GET', `/v1/me/invoices/${rows[0].id}`, undefined, other)).statusCode).toBe(404);
    expect((await request('GET', `/v1/me/invoices/${rows[0].id}/document`, undefined, other)).statusCode).toBe(404);
    expect((await request('GET', '/v1/me/outstanding', undefined, other)).statusCode).toBe(403);
  });

  it('exposes safe tally info, invoice payments, scoped proformas, and active packing slips to caller only', async () => {
    const cust = bearer['CUST-2001']!;
    const otherCust = bearer['CUST-2002']!;

    // 1) Order list carries packed/ordered metres & detail exposes safe tally subset + slips without internal fields.
    const listRes = await request('GET', '/v1/me/orders', undefined, agent);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().items[0]).toEqual(
      expect.objectContaining({
        orderedMetres: expect.any(Number),
        packedMetres: expect.any(Number),
      }),
    );

    const {
      rows: [custOrderRow],
    } = await adminDb.query(
      `select o.id, o.tally_so_guid, o.tally_so_narration, o.remarks from app.orders o join app.customers c on c.id = o.customer_id join app.users u on u.id = c.user_id
       where u.login_id = 'CUST-2001' and o.status <> 'Pending Approval' and o.withdrawn_at is null
       order by o.placed_at desc limit 1`,
    );
    const rawNarrationMarker = 'INTERNAL-MARGIN-25%-RAW';
    const privateRemarkMarker = 'PRIVATE-CUSTOMER-REMARK';
    await adminDb.query(
      `update app.orders set tally_so_guid = coalesce(tally_so_guid, 'test-access-so-guid'), tally_so_narration = $2, remarks = $3 where id = $1`,
      [custOrderRow.id, rawNarrationMarker, privateRemarkMarker],
    );
    try {
      const adminCookie = cookiesOf(
        await request('POST', '/v1/auth/web/login', { email: 'admin@centuary.in', password: 'Admin@123' }, webHeaders),
      );
      const staffOrderRes = await request('GET', `/v1/orders/${custOrderRow.id}`, undefined, {
        cookie: adminCookie,
        ...company,
      });
      expect(staffOrderRes.statusCode).toBe(200);
      expect(staffOrderRes.json().tally?.narration).toBe(rawNarrationMarker);

      for (const caller of [cust, agent]) {
        const orderRes = await request('GET', `/v1/me/orders/${custOrderRow.id}`, undefined, caller);
        expect(orderRes.statusCode).toBe(200);
        const body = orderRes.json();
        expect(body.tally).not.toBeNull();
        expect(body.tally).toMatchObject({
          state: expect.stringMatching(/^(queued|in_tally)$/),
          voucherNo: expect.any(String),
          orderNo: expect.any(String),
          transporterName: expect.any(String),
          deliveryPlace: expect.any(String),
          narration: expect.any(String),
        });
        expect(body.tally.narration).toContain('Delivery:');
        expect(body.tally.narration).not.toContain(rawNarrationMarker);
        expect(body.tally.narration).not.toContain(privateRemarkMarker);
        expect(body.tally).not.toHaveProperty('message');
        expect(body.tally).not.toHaveProperty('sentAt');
        expect(body.tally).not.toHaveProperty('lineAgentName');
        expect((body.slips as { status: string }[]).every((s) => s.status !== 'Cancelled')).toBe(true);
      }
      expect((await request('GET', `/v1/me/orders/${custOrderRow.id}`, undefined, otherCust)).statusCode).toBe(404);
    } finally {
      await adminDb.query(
        `update app.orders set tally_so_guid = $2, tally_so_narration = $3, remarks = $4 where id = $1`,
        [custOrderRow.id, custOrderRow.tally_so_guid, custOrderRow.tally_so_narration, custOrderRow.remarks],
      );
    }

    // 2) Invoice detail exposes caller's payments[] (method, ref, amount, receivedAt, notes) without internal metadata.
    const {
      rows: [invWithPay],
    } = await adminDb.query(
      `select p.invoice_id as id, p.ref as pay_ref, i.order_id as order_id
       from app.payments p join app.invoices i on i.id = p.invoice_id
       join app.customers c on c.id = i.customer_id join app.users u on u.id = c.user_id
       where u.login_id = 'CUST-2001' and i.source <> 'app' limit 1`,
    );
    if (invWithPay) {
      const invDetailRes = await request('GET', `/v1/me/invoices/${invWithPay.id}`, undefined, cust);
      expect(invDetailRes.statusCode).toBe(200);
      expect(invDetailRes.json().payments).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            ref: invWithPay.pay_ref,
            method: expect.any(String),
            amount: expect.any(Number),
            receivedAt: expect.any(String),
            notes: expect.any(String),
          }),
        ]),
      );
      expect(invDetailRes.json().payments[0]).not.toHaveProperty('recordedById');
      expect((await request('GET', `/v1/me/invoices/${invWithPay.id}`, undefined, otherCust)).statusCode).toBe(404);
    }

    // 3) Proformas endpoints enforce auth (401 unauthenticated) and strict caller scoping.
    expect((await request('GET', '/v1/me/proformas')).statusCode).toBe(401);
    const agentProformasRes = await request('GET', '/v1/me/proformas', undefined, agent);
    expect(agentProformasRes.statusCode).toBe(200);
    const otherProformasRes = await request('GET', '/v1/me/proformas', undefined, otherCust);
    expect(otherProformasRes.statusCode).toBe(200);

    const agentItems = agentProformasRes.json().items as Array<{
      id?: string;
      source?: string;
      orderId: string | null;
      slipId: string | null;
    }>;
    if (agentItems.length > 0) {
      const pf = agentItems[0]!;
      const pfTargetId = pf.orderId ?? pf.id!;
      const qs = new URLSearchParams();
      if (pf.slipId) qs.set('slipId', pf.slipId);
      if (pf.source === 'tally' && pf.id) qs.set('proformaId', pf.id);
      const qTail = qs.toString() ? `?${qs.toString()}` : '';

      const pfDetail = await request('GET', `/v1/me/proformas/${pfTargetId}${qTail}`, undefined, agent);
      expect(pfDetail.statusCode).toBe(200);
      const pfDoc = await request('GET', `/v1/me/proformas/${pfTargetId}/document${qTail}`, undefined, agent);
      expect(pfDoc.statusCode).toBe(200);

      // Unassigned customer CUST-2002 must not access CUST-2001/agent proforma detail or PDF HTML.
      expect((await request('GET', `/v1/me/proformas/${pfTargetId}${qTail}`, undefined, otherCust)).statusCode).toBe(404);
      expect((await request('GET', `/v1/me/proformas/${pfTargetId}/document${qTail}`, undefined, otherCust)).statusCode).toBe(404);
    }
  });
});

describe('sign-in backoff', () => {
  it('makes a login and IP wait after four misses, doubling with each further one', async () => {
    await Array.from({ length: 5 }).reduce<Promise<unknown>>(
      (chain) => chain.then(() => appLogin('customer', 'CUST-2003', 'wrong-password')),
      Promise.resolve(),
    );
    const blocked = await appLogin('customer', 'CUST-2003', 'Cust@123');
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().detail).toBe('Too many attempts. Try again in 1 minute.');
    await adminDb.query(`delete from app.login_events where login_id = 'CUST-2003'`);
  });
});
