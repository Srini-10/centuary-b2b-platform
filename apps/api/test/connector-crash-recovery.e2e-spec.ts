import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import pg from 'pg';
const { Client } = pg;

import { AppModule } from '../src/app.module.js';
import { OrdersService } from '../src/modules/orders/orders.service.js';
import { TallyService } from '../src/modules/tally/tally.service.js';
import { TokensService } from '../src/common/auth/tokens.service.js';
import { configureApp } from '../src/app.setup.js';
import { assertSafeTestDatabase } from './assert-safe-db.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';
import { createMockTallyServer, type MockTallyServer } from '../../tally-connector/src/mock-tally.js';
import type { SessionActor } from '../src/modules/auth/auth.types.js';

assertLocalDatabase(process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL);

interface TimelineEvent {
  timestamp: string;
  source: string;
  pid?: number;
  message: string;
}

describe('Real Connector Crash-Recovery E2E (apps/api/test/connector-crash-recovery.e2e-spec.ts)', () => {
  let app: NestFastifyApplication;
  let directClient: pg.Client;
  let ordersService: OrdersService;
  let tallyService: TallyService;
  let tokensService: TokensService;
  let mockTally: MockTallyServer;
  let apiPort: number;
  let testDir: string;
  let bundlePath: string;
  let mappingPath: string;

  const activeProcesses: ChildProcess[] = [];
  const testCompanyIds: string[] = [];
  const testUserIds: string[] = [];
  const testCustomerIds: string[] = [];
  const timeline: TimelineEvent[] = [];

  const staffUserId = '00000000-0000-4000-8000-000000000001';
  const spId = '00000000-0000-4000-8000-000000000002';

  function recordTimeline(source: string, message: string, pid?: number) {
    timeline.push({
      timestamp: new Date().toISOString(),
      source,
      pid,
      message: message.trim(),
    });
  }

  function dumpTimeline(title: string) {
    console.log(`\n=== [TIMELINE: ${title}] ===`);
    console.table(timeline.slice(-30).map((t) => ({ time: t.timestamp, src: t.source, pid: t.pid ?? '-', msg: t.message.slice(0, 80) })));
  }

  function spawnConnector(customConfigPath: string, envOverrides: Record<string, string> = {}): ChildProcess {
    const proc = spawn(process.execPath, [bundlePath, 'run-v2', '--config', customConfigPath], {
      env: {
        ...process.env,
        CZ_CONNECTOR_HOME: testDir,
        ...envOverrides,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const pid = proc.pid!;
    recordTimeline('TEST', `Spawned connector child process PID ${pid}`, pid);
    proc.stdout?.on('data', (d) => {
      const text = String(d);
      recordTimeline('CONNECTOR_STDOUT', text, pid);
      process.stdout.write(`[PID ${pid} OUT] ${text}`);
    });
    proc.stderr?.on('data', (d) => {
      const text = String(d);
      recordTimeline('CONNECTOR_STDERR', text, pid);
      process.stdout.write(`[PID ${pid} ERR] ${text}`);
    });
    activeProcesses.push(proc);
    return proc;
  }

  async function killProc(proc: ChildProcess): Promise<void> {
    const pid = proc.pid;
    if (!pid) return;
    recordTimeline('TEST', `Sending SIGKILL to PID ${pid}`, pid);
    try {
      process.kill(pid, 'SIGKILL');
    } catch { /* process already exited */ }

    await new Promise<void>((resolve) => {
      if (proc.exitCode !== null) return resolve();
      proc.on('exit', () => resolve());
      setTimeout(resolve, 2000);
    });

    // Assert PID is gone (ESRCH)
    let isAlive = true;
    try {
      process.kill(pid, 0);
    } catch (err: any) {
      if (err.code === 'ESRCH') isAlive = false;
    }
    expect(isAlive).toBe(false);
    recordTimeline('TEST', `PID ${pid} confirmed terminated (ESRCH)`, pid);
  }

  async function assertPostKillSilence(durationMs = 1000): Promise<void> {
    const initialRequests = mockTally.getRequestsCount();
    await new Promise((r) => setTimeout(r, durationMs));
    const finalRequests = mockTally.getRequestsCount();
    expect(finalRequests).toBe(initialRequests);
    recordTimeline('TEST', `Verified ${durationMs}ms post-kill silence: 0 requests arrived`);
  }

  async function createCompanyFixture(namePrefix: string, pollIntervalMs = 300, apiRetryBudgetMs?: number) {
    const companyId = randomUUID();
    const custId = randomUUID();
    const custUserId = randomUUID();
    const companyProdId = randomUUID();
    const companyDeviceId = randomUUID();
    const connectorId = `conn-${namePrefix.toLowerCase()}-${companyId.slice(0, 6)}`;
    const tallyName = `Centuary Crash ${namePrefix} ${companyId.slice(0, 4)}`;

    testCompanyIds.push(companyId);
    testCustomerIds.push(custId);
    testUserIds.push(custUserId);

    // 1. Insert Company
    await directClient.query(`
      INSERT INTO app.companies (id, tally_name, name, enabled, is_default, offline_sync_v2, gstin, tally_ledgers)
      VALUES (
        $1, $2, $2, false, false, true, '33AAAAA0000A1Z5',
        '{"sales": "Domestic Sales", "interstateSales": "Interstate Sales A/C", "cgst": "Output CGST A/C", "sgst": "Output SGST A/C", "igst": "IGST Output A/C", "discount": "Cash Discount"}'::jsonb
      )
    `, [companyId, tallyName]);

    // 2. Insert Customer & Links
    await directClient.query(`
      INSERT INTO app.users (id, kind, login_id, status, password_hash)
      VALUES ($1, 'customer', $2, 'active', 'hash')
      ON CONFLICT (id) DO NOTHING;
    `, [custUserId, `cust_${companyId.slice(0, 8)}`]);

    await directClient.query(`
      INSERT INTO app.customers (id, user_id, business, contact, mobile, address, city)
      VALUES ($1, $2, $3, 'John Doe', '9876543210', '123 Mill Rd', 'Coimbatore')
      ON CONFLICT (id) DO NOTHING;
    `, [custId, custUserId, `Party ${tallyName}`]);

    await directClient.query(`
      INSERT INTO app.customer_companies (customer_id, company_id)
      VALUES ($1, $2)
      ON CONFLICT (customer_id, company_id) DO NOTHING;
    `, [custId, companyId]);

    await directClient.query(`
      INSERT INTO app.products (id, company_id, name, short_no, price, wth, gst_rate, colors, sizes, gsm, active)
      VALUES ($1, $2, 'Premium Poplin', 'POP-101', 250, 44, 5, '{"White"}', '{"L"}', '{"120"}', true)
    `, [companyProdId, companyId]);

    await directClient.query(`
      INSERT INTO app.devices (id, company_id, device_code, name, status)
      VALUES ($1, $2, 'D01', 'Tablet Alpha', 'active')
    `, [companyDeviceId, companyId]);

    const actor: SessionActor = {
      id: staffUserId,
      kind: 'staff',
      role: 'admin',
      name: 'Admin User',
      sessionId: 'session_e2e_crash',
      mustChangePassword: false,
      partyId: null,
      companyId,
      companyIds: [companyId],
    };

    // Register connector & token
    await tallyService.registerConnector(actor, {
      companyId,
      connectorId,
      name: `Connector ${namePrefix}`,
    });

    const tokenRes = await tallyService.issueConnectorToken(actor, companyId, connectorId);
    const token = tokenRes.token;

    const configFilePath = path.join(testDir, `connector-${namePrefix.toLowerCase()}-${companyId.slice(0, 4)}.json`);
    fs.writeFileSync(
      configFilePath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${apiPort}`,
          key: token,
          companyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: tallyName,
          batchSize: 10,
          pollIntervalMs,
          ...(apiRetryBudgetMs !== undefined ? { apiRetryBudgetMs } : {}),
          mappingPath,
          logDir: path.join(testDir, `logs-${namePrefix.toLowerCase()}`),
        },
        null,
        2,
      ),
      'utf8',
    );

    return {
      companyId,
      custId,
      prodId: companyProdId,
      deviceId: companyDeviceId,
      connectorId,
      tallyName,
      token,
      actor,
      configFilePath,
    };
  }

  async function dumpOutboxRows(companyId: string, tag: string) {
    const res = await directClient.query(`
      SELECT o.order_id, o.event_seq, o.event_type, o.status, o.attempts, o.retry_count, o.claimed_by, o.claimed_until, o.error_code,
             COALESCE(ord.voucher_no, o.payload->>'voucherNo', '') as voucher_no, o.result
      FROM app.tally_outbox o
      LEFT JOIN app.orders ord ON ord.id = o.order_id
      WHERE o.company_id = $1
      ORDER BY o.event_seq ASC, o.created_at ASC
    `, [companyId]);
    console.log(`\n=== [OUTBOX ROWS: ${tag}] ===`);
    console.table(res.rows);
    return res.rows;
  }

  beforeAll(async () => {
    if (fs.existsSync('.env')) process.loadEnvFile('.env');
    const connStr = process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    assertSafeTestDatabase(connStr);

    directClient = new Client({ connectionString: connStr });
    await directClient.connect();

    // Seed shared fixtures: staff user, salesperson
    await directClient.query(`
      INSERT INTO app.users (id, kind, login_id, status, password_hash)
      VALUES ($1, 'staff', 'admin_e2e_crash_shared', 'active', 'hash')
      ON CONFLICT (id) DO NOTHING;
    `, [staffUserId]);

    await directClient.query(`
      INSERT INTO app.staff_profiles (user_id, name, role)
      VALUES ($1, 'Admin User', 'admin')
      ON CONFLICT (user_id) DO NOTHING;
    `, [staffUserId]);

    await directClient.query(`
      INSERT INTO app.salespersons (id, name, active)
      VALUES ($1, 'Salesperson Crash', true)
      ON CONFLICT (id) DO NOTHING;
    `, [spId]);

    // Start Mock Tally Server
    mockTally = await createMockTallyServer('ready');

    // Bootstrap NestJS Module
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    ordersService = moduleRef.get(OrdersService);
    tallyService = moduleRef.get(TallyService);

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await configureApp(app);
    await app.init();
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpServer().address();
    apiPort = typeof address === 'string' ? 0 : address.port;

    testDir = fs.mkdtempSync(path.join(tmpdir(), 'cz-real-crash-'));
    bundlePath = fileURLToPath(new URL('../../tally-connector/dist/centuary-tally-connector.cjs', import.meta.url));

    mappingPath = path.join(testDir, 'tally-mapping.json');
    fs.writeFileSync(
      mappingPath,
      JSON.stringify(
        {
          voucherType: 'App Sales Order',
          createAction: 'Create',
          alterAction: 'Alter',
          cancelAction: 'Cancel',
          useIsCancelledTag: false,
          matchAlterationBy: 'Voucher Number',
        },
        null,
        2,
      ),
      'utf8',
    );
  });

  afterEach(async () => {
    const procs = activeProcesses.splice(0, activeProcesses.length);
    await procs.reduce<Promise<void>>(
      (chain, p) => chain.then(() => killProc(p)),
      Promise.resolve(),
    );
    // Verify none is left running
    for (const p of activeProcesses) {
      if (p.pid) {
        expect(() => process.kill(p.pid!, 0)).toThrow();
      }
    }
  });

  afterAll(async () => {
    const procs = activeProcesses.splice(0, activeProcesses.length);
    await procs.reduce<Promise<void>>(
      (chain, p) => chain.then(() => killProc(p)),
      Promise.resolve(),
    );
    if (mockTally) await mockTally.close();
    if (app) await app.close();
    if (directClient) {
      try {
        await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
        await directClient.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
        for (const cid of testCompanyIds) {
          await directClient.query(`DELETE FROM app.audit_log WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.tally_errors WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.tally_runs WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.reconciliation_runs WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.connectors WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.order_items WHERE order_id IN (SELECT id FROM app.orders WHERE company_id = $1)`, [cid]);
          await directClient.query(`DELETE FROM app.order_events WHERE order_id IN (SELECT id FROM app.orders WHERE company_id = $1)`, [cid]);
          await directClient.query(`DELETE FROM app.orders WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.device_counters WHERE device_id IN (SELECT id FROM app.devices WHERE company_id = $1)`, [cid]);
          await directClient.query(`DELETE FROM app.devices WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.customer_companies WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.products WHERE company_id = $1`, [cid]);
          await directClient.query(`DELETE FROM app.companies WHERE id = $1`, [cid]);
        }
        await directClient.query(`DELETE FROM app.order_items WHERE order_id IN (SELECT id FROM app.orders WHERE salesperson_id = $1)`, [spId]);
        await directClient.query(`DELETE FROM app.order_events WHERE order_id IN (SELECT id FROM app.orders WHERE salesperson_id = $1)`, [spId]);
        await directClient.query(`DELETE FROM app.orders WHERE salesperson_id = $1`, [spId]);
        for (const cuid of testCustomerIds) {
          await directClient.query(`DELETE FROM app.customers WHERE id = $1`, [cuid]);
        }
        for (const uid of testUserIds) {
          await directClient.query(`DELETE FROM app.users WHERE id = $1`, [uid]);
        }
        await directClient.query(`DELETE FROM app.salespersons WHERE id = $1`, [spId]);
        await directClient.query(`DELETE FROM app.staff_profiles WHERE user_id = $1`, [staffUserId]);
        await directClient.query(`DELETE FROM app.users WHERE id = $1`, [staffUserId]);
      } finally {
        await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
        await directClient.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');
      }
      await directClient.end();
    }
    try {
      if (testDir) fs.rmSync(testDir, { recursive: true, force: true });
    } catch { /* process already exited */ }
  });

  it('Step 1 Smoke Test: real order -> real API -> connector child process -> synced', async () => {
    const fixture = await createCompanyFixture('Smoke');
    mockTally.setOpenCompany(fixture.tallyName);
    const smokeOrderId = randomUUID();
    const voucherNo = 'APP/26-27/D01-0001';

    await ordersService.uploadOffline(fixture.actor, {
      id: smokeOrderId,
      voucherNo,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'Fast Transport',
      deliveryPlace: 'Tirupur',
      remarks: 'Smoke Order',
    });

    await dumpOutboxRows(fixture.companyId, 'Smoke Test (Before Start)');

    const proc = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for smoke order to sync')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
          [fixture.companyId, smokeOrderId],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          // Wait 300ms so proc2 finishes unlinking / writing empty pending-results.json before SIGKILL
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc);

    const rows = await dumpOutboxRows(fixture.companyId, 'Smoke Test (After Sync)');
    expect(rows[0].status).toBe('synced');
    expect(rows[0].voucher_no).toBe(voucherNo);

    const stored = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNo);
    expect(stored.length).toBe(1);
  });

  it('1. B1 Dedicated Test: syncing row with expired lease is claimed via real API claim endpoint without manual release SQL', async () => {
    const fixture = await createCompanyFixture('B1Lease');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderId = randomUUID();
    const voucherNo = 'APP/26-27/D01-0002';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderId,
      voucherNo,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 5, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'Direct Transport',
      deliveryPlace: 'Tirupur',
      remarks: 'B1 Lease Expiration Test Order',
    });

    // Manually set status to 'syncing' with claimed_until in the PAST to simulate crashed connector lease
    await directClient.query(`
      UPDATE app.tally_outbox
      SET status = 'syncing',
          claimed_by = 'prior-dead-connector-pid-9999',
          claimed_until = now() - interval '1 second',
          attempts = 1
      WHERE company_id = $1 AND order_id = $2
    `, [fixture.companyId, orderId]);

    // Verify row is currently syncing with expired lease
    const beforeClaim = await directClient.query(`
      SELECT status, attempts, claimed_by, claimed_until FROM app.tally_outbox
      WHERE company_id = $1 AND order_id = $2
    `, [fixture.companyId, orderId]);
    expect(beforeClaim.rows[0].status).toBe('syncing');
    expect(beforeClaim.rows[0].attempts).toBe(1);

    // Call real claimOutbox API directly through real HTTP claim endpoint (ZERO manual release SQL in this test!)
    recordTimeline('API', 'Calling real /v1/connector/tally/outbox/claim HTTP endpoint');
    const claimRes = await fetch(`http://127.0.0.1:${apiPort}/v1/connector/tally/outbox/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${fixture.token}`,
      },
      body: JSON.stringify({ batchSize: 10 }),
    });
    expect(claimRes.status).toBe(200);
    const claimResult = await claimRes.json();

    expect(claimResult.items.length).toBe(1);
    const claimedItem = claimResult.items[0];
    expect(claimedItem.orderId).toBe(orderId);
    expect(claimedItem.attempts).toBe(2); // Attempts incremented!

    // Assert database state: status is syncing with new lease and attempts == 2
    const afterClaim = await directClient.query(`
      SELECT status, attempts, claimed_by, claimed_until FROM app.tally_outbox
      WHERE company_id = $1 AND order_id = $2
    `, [fixture.companyId, orderId]);
    expect(afterClaim.rows[0].status).toBe('syncing');
    expect(afterClaim.rows[0].claimed_by).toBe(fixture.connectorId);
    expect(afterClaim.rows[0].attempts).toBe(2);
  });

  it('Step 2 Scenario (a): kill after Tally created voucher, before result reported -> lease expires -> restart claims & syncs without manual release', async () => {
    const fixture = await createCompanyFixture('ScenarioA');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderAId = randomUUID();
    const voucherNoA = 'APP/26-27/D01-0003';

    mockTally.setDelayAfterStore(4000);

    await ordersService.uploadOffline(fixture.actor, {
      id: orderAId,
      voucherNo: voucherNoA,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 15, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (a) Crash Before Result',
    });

    await dumpOutboxRows(fixture.companyId, 'Scenario (a) - Before Connector Start');

    const proc1 = spawnConnector(fixture.configFilePath);

    // Wait until mock Tally stores voucher
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for mock Tally to store voucher')), 10000);
      const interval = setInterval(() => {
        if (mockTally.getStoredVouchers().some((v) => v.voucherNo === voucherNoA)) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 20);
    });

    // Kill proc1 mid-flight before result reached API
    await killProc(proc1);

    // Assert PID is gone and wait 1s silence: no requests reached mock Tally
    await assertPostKillSilence(1000);

    const storedMid = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNoA);
    expect(storedMid.length).toBe(1);

    const rowsAfterKill = await dumpOutboxRows(fixture.companyId, 'Scenario (a) - After SIGKILL (Mid-Flight)');
    expect(rowsAfterKill[0]?.status).toBe('syncing');
    expect(rowsAfterKill[0]?.attempts).toBe(1);

    mockTally.setDelayAfterStore(0);

    // Simulate time passing ONLY through single SQL UPDATE of claimed_until into the past
    console.log('\n[SCENARIO (a)] Simulating time passing ONLY by moving row claimed_until into the past via single SQL UPDATE');
    await directClient.query(
      `UPDATE app.tally_outbox SET claimed_until = now() - interval '1 second' WHERE company_id = $1 AND order_id = $2`,
      [fixture.companyId, orderAId],
    );

    // NO manual release_expired_leases call! The real claim endpoint releases and claims!
    const proc2 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for proc2 in Scenario (a)')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
          [fixture.companyId, orderAId],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          // Wait 300ms so proc2 finishes unlinking / writing empty pending-results.json before SIGKILL
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc2);

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (a) - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');
    expect(rowsFinal[0]?.attempts).toBe(2); // Attempts incremented on re-claim!

    const storedFinal = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNoA);
    expect(storedFinal.length).toBe(1);

    dumpTimeline('Scenario (a)');
  });

  it('3. Scenario (a2): duplicate-number rejection DISABLED in mock Tally -> restart still results in exactly 1 voucher', async () => {
    const fixture = await createCompanyFixture('ScenarioA2');
    mockTally.setOpenCompany(fixture.tallyName);
    // Explicitly DISABLE duplicate number prevention in mock Tally
    mockTally.setPreventDuplicates(false);

    const orderA2Id = randomUUID();
    const voucherNoA2 = 'APP/26-27/D01-0004';

    mockTally.setDelayAfterStore(4000);

    await ordersService.uploadOffline(fixture.actor, {
      id: orderA2Id,
      voucherNo: voucherNoA2,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 20, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (a2) No Duplicate Rejection Test',
    });

    const proc1 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for voucher in mock Tally')), 10000);
      const interval = setInterval(() => {
        if (mockTally.getStoredVouchers().some((v) => v.voucherNo === voucherNoA2)) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 20);
    });

    await killProc(proc1);
    await assertPostKillSilence(1000);

    mockTally.setDelayAfterStore(0);

    // Simulate time passing ONLY by moving row claimed_until into the past
    await directClient.query(
      `UPDATE app.tally_outbox SET claimed_until = now() - interval '1 second' WHERE company_id = $1 AND order_id = $2`,
      [fixture.companyId, orderA2Id],
    );

    const proc2 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for proc2 in Scenario (a2)')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
          [fixture.companyId, orderA2Id],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          // Wait 300ms so proc2 finishes unlinking / writing empty pending-results.json before SIGKILL
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc2);
    mockTally.setPreventDuplicates(true); // reset

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (a2) - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');
    expect(rowsFinal[0]?.attempts).toBe(2);

    // Proactive lookup prevented sending duplicate create even though mock would have accepted it!
    const storedFinal = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNoA2);
    expect(storedFinal.length).toBe(1);
    expect(mockTally.getAcceptedCreateCount(voucherNoA2)).toBe(1);
  });

  it('3. Scenario (a3): kill after CANCEL was stored in mock Tally before result reached API -> restart syncs without needs_review', async () => {
    const fixture = await createCompanyFixture('ScenarioA3');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderA3Id = randomUUID();
    const voucherNoA3 = 'APP/26-27/D01-0005';

    // 1. Create order and sync it first
    await ordersService.uploadOffline(fixture.actor, {
      id: orderA3Id,
      voucherNo: voucherNoA3,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (a3) Cancel Test',
    });

    const procSync = spawnConnector(fixture.configFilePath);
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for initial create to sync')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2 AND event_type = 'create'`,
          [fixture.companyId, orderA3Id],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          // Wait 300ms so proc2 finishes unlinking / writing empty pending-results.json before SIGKILL
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });
    await killProc(procSync);

    // 2. Add CANCEL event for this order
    const cancelPayload = {
      orderId: orderA3Id,
      voucherNo: voucherNoA3,
      date: '20261122',
      party: `Party ${fixture.tallyName}`,
      reason: 'Cancelled by customer',
    };
    await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, tally_guid, status, payload)
      VALUES ($1::uuid, $2::uuid, 'sales_order', $2::uuid, 'cancel', 2, 'cancel', $2::text, 'pending', $3::jsonb)
    `, [fixture.companyId, orderA3Id, JSON.stringify(cancelPayload)]);

    mockTally.setDelayAfterStore(4000);

    const procCancel1 = spawnConnector(fixture.configFilePath);

    // Wait until mock Tally stores the cancellation
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for cancel in mock Tally')), 10000);
      const interval = setInterval(() => {
        const found = mockTally.getStoredVouchers().find((v) => v.voucherNo === voucherNoA3);
        if (found?.isCancelled) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 20);
    });

    // Kill procCancel1 before result reaches API
    await killProc(procCancel1);
    await assertPostKillSilence(1000);

    mockTally.setDelayAfterStore(0);

    // Simulate time passing: move cancel event claimed_until into the past
    await directClient.query(
      `UPDATE app.tally_outbox SET claimed_until = now() - interval '1 second'
       WHERE company_id = $1 AND order_id = $2 AND event_type = 'cancel'`,
      [fixture.companyId, orderA3Id],
    );

    const procCancel2 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for cancel event to sync in Scenario (a3)')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2 AND event_type = 'cancel'`,
          [fixture.companyId, orderA3Id],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          // Wait 300ms so proc2 finishes unlinking / writing empty pending-results.json before SIGKILL
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(procCancel2);

    const cancelRows = await dumpOutboxRows(fixture.companyId, 'Scenario (a3) - Cancel Event Result');
    const cancelEvent = cancelRows.find((r) => r.event_type === 'cancel');
    expect(cancelEvent?.status).toBe('synced');
    expect(cancelEvent?.attempts).toBe(2);

    const storedVoucher = mockTally.getStoredVouchers().find((v) => v.voucherNo === voucherNoA3);
    expect(storedVoucher?.isCancelled).toBe(true);
  });

  it('Step 3 Scenario (b): kill mid-batch with claimed rows -> lease expires -> restart claims and syncs all three (0 duplicates)', async () => {
    const fixture = await createCompanyFixture('ScenarioB');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderB1Id = randomUUID();
    const orderB2Id = randomUUID();
    const orderB3Id = randomUUID();
    const voucherB1 = 'APP/26-27/D01-0006';
    const voucherB2 = 'APP/26-27/D01-0007';
    const voucherB3 = 'APP/26-27/D01-0008';

    await [
      [orderB1Id, voucherB1],
      [orderB2Id, voucherB2],
      [orderB3Id, voucherB3],
    ].reduce(
      (chain, [id, voucherNo]) =>
        chain.then(() =>
          ordersService.uploadOffline(fixture.actor, {
            id: id!,
            voucherNo: voucherNo!,
            deviceId: fixture.deviceId,
            deviceCreatedAt: new Date().toISOString(),
            deviceSentAt: new Date().toISOString(),
            salespersonId: spId,
            customerId: fixture.custId,
            lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
            payMode: 'Normal',
            deliveryMode: 'Ready Delivery',
            deliveryDate: null,
            transport: 'Southern Roadways',
            deliveryPlace: 'Tirupur',
            remarks: `Scenario (b) Batch Order ${voucherNo}`,
          }),
        ),
      Promise.resolve<unknown>(undefined),
    );

    await dumpOutboxRows(fixture.companyId, 'Scenario (b) - Before Connector Start');

    mockTally.setDelayAfterStore(4000);

    const proc1 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for order 1 in mock Tally')), 10000);
      const interval = setInterval(() => {
        if (mockTally.getStoredVouchers().some((v) => v.voucherNo === voucherB1)) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 20);
    });

    await killProc(proc1);
    await assertPostKillSilence(1000);

    const rowsMid = await dumpOutboxRows(fixture.companyId, 'Scenario (b) - Mid-Batch After SIGKILL');
    expect(rowsMid.length).toBe(3);
    for (const row of rowsMid) {
      expect(row.status).toBe('syncing');
      expect(row.claimed_by).toBe(fixture.connectorId);
      expect(row.claimed_until).not.toBeNull();
    }

    mockTally.setDelayAfterStore(0);

    // Simulate time passing ONLY by moving rows' claimed_until into the past via single SQL UPDATE
    console.log('\n[SCENARIO (b)] Simulating time passing ONLY by moving row claimed_until into the past via single SQL UPDATE');
    await directClient.query(
      `UPDATE app.tally_outbox SET claimed_until = now() - interval '1 second'
       WHERE company_id = $1 AND order_id = ANY($2::uuid[])`,
      [fixture.companyId, [orderB1Id, orderB2Id, orderB3Id]],
    );

    // NO manual release_expired_leases call!
    const proc2 = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for proc2 to sync all three in Scenario (b)')), 20000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT count(*) as count FROM app.tally_outbox WHERE company_id = $1 AND status = 'synced'`,
          [fixture.companyId],
        );
        if (Number(check.rows[0]?.count) === 3) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 100);
    });

    await killProc(proc2);

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (b) - Final End Result');
    expect(rowsFinal.length).toBe(3);
    for (const r of rowsFinal) {
      expect(r.status).toBe('synced');
    }

    for (const vNo of [voucherB1, voucherB2, voucherB3]) {
      const matching = mockTally.getStoredVouchers().filter((v) => v.voucherNo === vNo);
      expect(matching.length).toBe(1);
    }
  });

  it('Step 4 Scenario (d1): API unavailable when result reported -> proxy returns 503 for first 3 requests -> retries and syncs', async () => {
    const fixture = await createCompanyFixture('ScenarioD1');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderDId = randomUUID();
    const voucherD = 'APP/26-27/D01-0009';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderDId,
      voucherNo: voucherD,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'Proxy Express',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (d1) 503 Retry Test',
    });

    interface ProxyLogEntry {
      method: string;
      path: string;
      attempt: number;
      status: number;
      timestamp: string;
    }
    const proxyLog: ProxyLogEntry[] = [];
    let resultAttempts = 0;

    const proxyServer = http.createServer((cReq, cRes) => {
      const url = new URL(cReq.url || '/', `http://${cReq.headers.host}`);
      const chunks: Buffer[] = [];
      cReq.on('data', (chunk) => chunks.push(chunk));
      cReq.on('end', () => {
        const bodyBuf = Buffer.concat(chunks);

        if (url.pathname === '/v1/connector/tally/outbox/result') {
          resultAttempts++;
          if (resultAttempts <= 3) {
            proxyLog.push({
              method: cReq.method || 'POST',
              path: url.pathname,
              attempt: resultAttempts,
              status: 503,
              timestamp: new Date().toISOString(),
            });
            cRes.writeHead(503, { 'Content-Type': 'application/json' });
            cRes.end(JSON.stringify({ error: 'Service Unavailable (Simulated 503)' }));
            return;
          }
        }

        const fReq = http.request(
          `http://127.0.0.1:${apiPort}${cReq.url}`,
          {
            method: cReq.method,
            headers: { ...cReq.headers, host: `127.0.0.1:${apiPort}` },
          },
          (fRes) => {
            const resChunks: Buffer[] = [];
            fRes.on('data', (d) => resChunks.push(d));
            fRes.on('end', () => {
              if (url.pathname === '/v1/connector/tally/outbox/result') {
                proxyLog.push({
                  method: cReq.method || 'POST',
                  path: url.pathname,
                  attempt: resultAttempts,
                  status: fRes.statusCode || 200,
                  timestamp: new Date().toISOString(),
                });
              }
              cRes.writeHead(fRes.statusCode || 200, fRes.headers);
              cRes.end(Buffer.concat(resChunks));
            });
          },
        );
        fReq.on('error', (err) => {
          cRes.writeHead(502);
          cRes.end(JSON.stringify({ error: err.message }));
        });
        fReq.write(bodyBuf);
        fReq.end();
      });
    });

    const proxyPort = await new Promise<number>((resolve) => {
      proxyServer.listen(0, '127.0.0.1', () => {
        resolve((proxyServer.address() as any).port);
      });
    });

    const proxyConfigPath = path.join(testDir, `connector-proxy-d1-${fixture.companyId.slice(0, 4)}.json`);
    fs.writeFileSync(
      proxyConfigPath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${proxyPort}`,
          key: fixture.token,
          companyId: fixture.companyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: fixture.tallyName,
          batchSize: 10,
          pollIntervalMs: 300,
          mappingPath,
          logDir: path.join(testDir, 'logs-proxy-d1'),
        },
        null,
        2,
      ),
      'utf8',
    );

    const proc = spawnConnector(proxyConfigPath);

    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for Scenario (d1) to sync')), 20000);
        const interval = setInterval(async () => {
          const check = await directClient.query(
            `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
            [fixture.companyId, orderDId],
          );
          if (check.rows[0]?.status === 'synced') {
            clearInterval(interval);
            clearTimeout(timeout);
            resolve();
          }
        }, 100);
      });
    } finally {
      await killProc(proc);
      await new Promise<void>((r) => proxyServer.close(() => r()));
    }

    console.log('\n=== [SCENARIO (d1) TEST PROXY REQUEST LOG] ===');
    console.table(proxyLog);

    const retryLines = timeline.filter((t) => t.pid === proc.pid && t.message.includes('[ApiClient]'));
    console.log('\n=== [SCENARIO (d1) CONNECTOR RETRY LOG LINES] ===');
    retryLines.forEach((l) => console.log(l.message.trim()));

    expect(proxyLog.length).toBeGreaterThanOrEqual(4);
    expect(proxyLog[0].status).toBe(503);
    expect(proxyLog[1].status).toBe(503);
    expect(proxyLog[2].status).toBe(503);
    expect(proxyLog[3].status).toBe(200);

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (d1) - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');

    const matching = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherD);
    expect(matching.length).toBe(1);
    expect(mockTally.getAcceptedCreateCount(voucherD)).toBe(1);
  });

  it('Step 4 Scenario (d, 5s): API unavailable for 5 seconds -> proxy returns 503 for 5s -> connector retries and syncs', async () => {
    const fixture = await createCompanyFixture('ScenarioD5s');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderD5Id = randomUUID();
    const voucherD5 = 'APP/26-27/D01-0010';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderD5Id,
      voucherNo: voucherD5,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 12, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'Proxy Express 5s',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (d) 503 for 5 seconds Test',
    });

    interface ProxyLogEntry {
      method: string;
      path: string;
      attempt: number;
      status: number;
      elapsedMs: number;
      timestamp: string;
    }
    const proxyLog: ProxyLogEntry[] = [];
    let resultAttempts = 0;
    const proxyStartTime = Date.now();
    const DURATION_503_MS = 5000;

    const proxyServer = http.createServer((cReq, cRes) => {
      const url = new URL(cReq.url || '/', `http://${cReq.headers.host}`);
      const chunks: Buffer[] = [];
      cReq.on('data', (chunk) => chunks.push(chunk));
      cReq.on('end', () => {
        const bodyBuf = Buffer.concat(chunks);
        const elapsed = Date.now() - proxyStartTime;

        if (url.pathname === '/v1/connector/tally/outbox/result') {
          resultAttempts++;
          if (elapsed < DURATION_503_MS) {
            proxyLog.push({
              method: cReq.method || 'POST',
              path: url.pathname,
              attempt: resultAttempts,
              status: 503,
              elapsedMs: elapsed,
              timestamp: new Date().toISOString(),
            });
            cRes.writeHead(503, { 'Content-Type': 'application/json' });
            cRes.end(JSON.stringify({ error: `Service Unavailable (${elapsed}ms < 5000ms)` }));
            return;
          }
        }

        const fReq = http.request(
          `http://127.0.0.1:${apiPort}${cReq.url}`,
          {
            method: cReq.method,
            headers: { ...cReq.headers, host: `127.0.0.1:${apiPort}` },
          },
          (fRes) => {
            const resChunks: Buffer[] = [];
            fRes.on('data', (d) => resChunks.push(d));
            fRes.on('end', () => {
              if (url.pathname === '/v1/connector/tally/outbox/result') {
                proxyLog.push({
                  method: cReq.method || 'POST',
                  path: url.pathname,
                  attempt: resultAttempts,
                  status: fRes.statusCode || 200,
                  elapsedMs: Date.now() - proxyStartTime,
                  timestamp: new Date().toISOString(),
                });
              }
              cRes.writeHead(fRes.statusCode || 200, fRes.headers);
              cRes.end(Buffer.concat(resChunks));
            });
          },
        );
        fReq.on('error', (err) => {
          cRes.writeHead(502);
          cRes.end(JSON.stringify({ error: err.message }));
        });
        fReq.write(bodyBuf);
        fReq.end();
      });
    });

    const proxyPort = await new Promise<number>((resolve) => {
      proxyServer.listen(0, '127.0.0.1', () => {
        resolve((proxyServer.address() as any).port);
      });
    });

    const proxyConfigPath = path.join(testDir, `connector-proxy-d5s-${fixture.companyId.slice(0, 4)}.json`);
    fs.writeFileSync(
      proxyConfigPath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${proxyPort}`,
          key: fixture.token,
          companyId: fixture.companyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: fixture.tallyName,
          batchSize: 10,
          pollIntervalMs: 300,
          mappingPath,
          logDir: path.join(testDir, 'logs-proxy-d5s'),
        },
        null,
        2,
      ),
      'utf8',
    );

    const proc = spawnConnector(proxyConfigPath);

    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for Scenario (d-5s) to sync')), 25000);
        const interval = setInterval(async () => {
          const check = await directClient.query(
            `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
            [fixture.companyId, orderD5Id],
          );
          if (check.rows[0]?.status === 'synced') {
            clearInterval(interval);
            clearTimeout(timeout);
            resolve();
          }
        }, 100);
      });
    } finally {
      await killProc(proc);
      await new Promise<void>((r) => proxyServer.close(() => r()));
    }

    console.log('\n=== [SCENARIO (d-5s) TEST PROXY REQUEST LOG] ===');
    console.table(proxyLog);

    expect(proxyLog.some((e) => e.status === 503)).toBe(true);
    expect(proxyLog.at(-1)?.status).toBe(200);

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (d-5s) - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');

    const matching = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherD5);
    expect(matching.length).toBe(1);
    expect(mockTally.getAcceptedCreateCount(voucherD5)).toBe(1);
  });

  it('Step 4 Scenario (d2): apiRetryBudgetMs low (3000ms), proxy returns 503 for 8s -> flushed in next cycle -> synced (0 duplicates)', async () => {
    const fixture = await createCompanyFixture('ScenarioD2', 500, 3000);
    mockTally.setOpenCompany(fixture.tallyName);
    const orderD2Id = randomUUID();
    const voucherD2 = 'APP/26-27/D01-0011';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderD2Id,
      voucherNo: voucherD2,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 15, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'Proxy Express 8s Budget Test',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (d2) 8s Proxy 503 Budget Test',
    });

    interface ProxyLogEntry {
      method: string;
      path: string;
      attempt: number;
      status: number;
      elapsedMs: number;
      timestamp: string;
    }
    const proxyLog: ProxyLogEntry[] = [];
    let resultAttempts = 0;
    const proxyStartTime = Date.now();
    const DURATION_503_MS = 8000;

    const proxyServer = http.createServer((cReq, cRes) => {
      const url = new URL(cReq.url || '/', `http://${cReq.headers.host}`);
      const chunks: Buffer[] = [];
      cReq.on('data', (chunk) => chunks.push(chunk));
      cReq.on('end', () => {
        const bodyBuf = Buffer.concat(chunks);
        const elapsed = Date.now() - proxyStartTime;

        if (url.pathname === '/v1/connector/tally/outbox/result') {
          resultAttempts++;
          if (elapsed < DURATION_503_MS) {
            proxyLog.push({
              method: cReq.method || 'POST',
              path: url.pathname,
              attempt: resultAttempts,
              status: 503,
              elapsedMs: elapsed,
              timestamp: new Date().toISOString(),
            });
            cRes.writeHead(503, { 'Content-Type': 'application/json' });
            cRes.end(JSON.stringify({ error: `Service Unavailable (${elapsed}ms < 8000ms)` }));
            return;
          }
        }

        const fReq = http.request(
          `http://127.0.0.1:${apiPort}${cReq.url}`,
          {
            method: cReq.method,
            headers: { ...cReq.headers, host: `127.0.0.1:${apiPort}` },
          },
          (fRes) => {
            const resChunks: Buffer[] = [];
            fRes.on('data', (d) => resChunks.push(d));
            fRes.on('end', () => {
              if (url.pathname === '/v1/connector/tally/outbox/result') {
                proxyLog.push({
                  method: cReq.method || 'POST',
                  path: url.pathname,
                  attempt: resultAttempts,
                  status: fRes.statusCode || 200,
                  elapsedMs: Date.now() - proxyStartTime,
                  timestamp: new Date().toISOString(),
                });
              }
              cRes.writeHead(fRes.statusCode || 200, fRes.headers);
              cRes.end(Buffer.concat(resChunks));
            });
          },
        );
        fReq.on('error', (err) => {
          cRes.writeHead(502);
          cRes.end(JSON.stringify({ error: err.message }));
        });
        fReq.write(bodyBuf);
        fReq.end();
      });
    });

    const proxyPort = await new Promise<number>((resolve) => {
      proxyServer.listen(0, '127.0.0.1', () => {
        resolve((proxyServer.address() as any).port);
      });
    });

    const proxyConfigPath = path.join(testDir, `connector-proxy-d2-${fixture.companyId.slice(0, 4)}.json`);
    fs.writeFileSync(
      proxyConfigPath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${proxyPort}`,
          key: fixture.token,
          companyId: fixture.companyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: fixture.tallyName,
          batchSize: 10,
          pollIntervalMs: 500,
          apiRetryBudgetMs: 3000,
          mappingPath,
          logDir: path.join(testDir, 'logs-proxy-d2'),
        },
        null,
        2,
      ),
      'utf8',
    );

    const proc = spawnConnector(proxyConfigPath);

    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for Scenario (d2) to flush and sync')), 30000);
        const interval = setInterval(async () => {
          const check = await directClient.query(
            `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
            [fixture.companyId, orderD2Id],
          );
          if (check.rows[0]?.status === 'synced') {
            clearInterval(interval);
            clearTimeout(timeout);
            resolve();
          }
        }, 150);
      });
    } finally {
      await killProc(proc);
      await new Promise<void>((r) => proxyServer.close(() => r()));
    }

    console.log('\n=== [SCENARIO (d2) TEST PROXY REQUEST LOG] ===');
    console.table(proxyLog);

    expect(proxyLog.some((e) => e.status === 503)).toBe(true);
    expect(proxyLog.at(-1)?.status).toBe(200);

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (d2) - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');

    const matching = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherD2);
    expect(matching.length).toBe(1);
    expect(mockTally.getAcceptedCreateCount(voucherD2)).toBe(1);
  });

  it('2. Disk Persistence Test: kill connector while result is pending -> restart -> result delivered from JSON', async () => {
    const fixture = await createCompanyFixture('Persist', 500, 2000);
    mockTally.setOpenCompany(fixture.tallyName);
    const orderPId = randomUUID();
    const voucherP = 'APP/26-27/D01-0012';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderPId,
      voucherNo: voucherP,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Pending Results Disk Persistence Test',
    });

    // Proxy returns 503 indefinitely until we stop it
    let return503 = true;
    const proxyServer = http.createServer((cReq, cRes) => {
      const url = new URL(cReq.url || '/', `http://${cReq.headers.host}`);
      const chunks: Buffer[] = [];
      cReq.on('data', (chunk) => chunks.push(chunk));
      cReq.on('end', () => {
        const bodyBuf = Buffer.concat(chunks);
        if (url.pathname === '/v1/connector/tally/outbox/result' && return503) {
          cRes.writeHead(503, { 'Content-Type': 'application/json' });
          cRes.end(JSON.stringify({ error: 'Service Unavailable' }));
          return;
        }

        const fReq = http.request(
          `http://127.0.0.1:${apiPort}${cReq.url}`,
          { method: cReq.method, headers: { ...cReq.headers, host: `127.0.0.1:${apiPort}` } },
          (fRes) => {
            const resChunks: Buffer[] = [];
            fRes.on('data', (d) => resChunks.push(d));
            fRes.on('end', () => {
              cRes.writeHead(fRes.statusCode || 200, fRes.headers);
              cRes.end(Buffer.concat(resChunks));
            });
          },
        );
        fReq.on('error', () => {
          cRes.writeHead(502);
          cRes.end();
        });
        fReq.write(bodyBuf);
        fReq.end();
      });
    });

    const proxyPort = await new Promise<number>((r) => proxyServer.listen(0, '127.0.0.1', () => r((proxyServer.address() as any).port)));

    const persistDir = path.join(testDir, `persist-${fixture.companyId.slice(0, 4)}`);
    fs.mkdirSync(persistDir, { recursive: true });

    const persistConfigPath = path.join(persistDir, 'connector.json');
    fs.writeFileSync(
      persistConfigPath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${proxyPort}`,
          key: fixture.token,
          companyId: fixture.companyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: fixture.tallyName,
          batchSize: 10,
          pollIntervalMs: 500,
          apiRetryBudgetMs: 1500,
          mappingPath,
          logDir: path.join(persistDir, 'logs'),
        },
        null,
        2,
      ),
      'utf8',
    );

    // Spawn connector pointing to this persistDir
    const proc1 = spawnConnector(persistConfigPath, { CZ_CONNECTOR_HOME: persistDir });

    // Wait until budget is exhausted and result is written to pending-results.json
    const pendingJsonPath = path.join(persistDir, 'pending-results.json');
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for pending-results.json to be created')), 10000);
      const interval = setInterval(() => {
        if (fs.existsSync(pendingJsonPath)) {
          try {
            const content = JSON.parse(fs.readFileSync(pendingJsonPath, 'utf8'));
            if (Array.isArray(content) && content.length > 0) {
              clearInterval(interval);
              clearTimeout(timeout);
              resolve();
            }
          } catch { /* process already exited */ }
        }
      }, 50);
    });

    // Kill proc1 while result is pending on disk
    await killProc(proc1);
    await assertPostKillSilence(1000);

    // Verify pending file exists and holds the outbox result
    expect(fs.existsSync(pendingJsonPath)).toBe(true);
    const savedPending = JSON.parse(fs.readFileSync(pendingJsonPath, 'utf8'));
    expect(savedPending.length).toBe(1);
    expect(savedPending[0].result.status).toBe('synced');

    // Turn API back on (stop returning 503)
    return503 = false;

    // Spawn NEW connector proc2 with same CZ_CONNECTOR_HOME
    const proc2 = spawnConnector(persistConfigPath, { CZ_CONNECTOR_HOME: persistDir });

    // Wait until outbox row is synced via flushed pending result on cycle 1
    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout waiting for persisted pending result to flush')), 15000);
        const interval = setInterval(async () => {
          const check = await directClient.query(
            `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
            [fixture.companyId, orderPId],
          );
          if (check.rows[0]?.status === 'synced') {
            clearInterval(interval);
            clearTimeout(timeout);
            resolve();
          }
        }, 100);
      });
    } finally {
      await killProc(proc2);
      await new Promise<void>((r) => proxyServer.close(() => r()));
    }

    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Disk Persistence Test - Final End Result');
    expect(rowsFinal[0]?.status).toBe('synced');

    // File should now be unlinked or empty
    if (fs.existsSync(pendingJsonPath)) {
      const remaining = JSON.parse(fs.readFileSync(pendingJsonPath, 'utf8'));
      expect(remaining.length).toBe(0);
    }
  });

  it('Step 5 Scenario (e2): no company open -> cycles peacefully -> company opens -> claims and syncs without restart', async () => {
    const fixture = await createCompanyFixture('ScenarioE2', 200);
    // Set mock Tally to 'no_company' open
    mockTally.setBehavior('no_company');

    const orderAId = randomUUID();
    const orderBId = randomUUID();
    const voucherA = 'APP/26-27/D01-0020';
    const voucherB = 'APP/26-27/D01-0021';

    // 1. Order A (create)
    await ordersService.uploadOffline(fixture.actor, {
      id: orderAId,
      voucherNo: voucherA,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (e2) Order A create',
    });

    // 2. Order A (alter)
    const alterPayloadA = {
      orderId: orderAId,
      voucherNo: voucherA,
      date: '20261122',
      party: `Party ${fixture.tallyName}`,
      partyGuid: fixture.custId,
      total: 2625,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
    };
    await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, tally_guid, status, payload)
      VALUES ($1::uuid, $2::uuid, 'sales_order', $2::uuid, 'alter', 2, 'alter', $2::text, 'pending', $3::jsonb)
    `, [fixture.companyId, orderAId, JSON.stringify(alterPayloadA)]);

    // 3. Order B (create)
    await ordersService.uploadOffline(fixture.actor, {
      id: orderBId,
      voucherNo: voucherB,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 20, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (e2) Order B create',
    });

    const proc = spawnConnector(fixture.configFilePath);
    const initialPid = proc.pid!;

    // Wait over at least 5 poll cycles while no company is open
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for 5 no-company cycles')), 10000);
      const interval = setInterval(() => {
        const heartbeats = timeline.filter((t) => t.pid === initialPid && t.message.includes('[Heartbeat]'));
        if (heartbeats.length >= 5) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 100);
    });

    // Print outbox rows and heartbeat lines
    const midRows = await dumpOutboxRows(fixture.companyId, 'Scenario (e2) - Rows Over >= 5 No-Company Cycles');
    const heartbeats = timeline.filter((t) => t.pid === initialPid && t.message.includes('[Heartbeat]'));
    console.log('\n=== [HEARTBEAT LINES: Scenario (e2)] ===');
    heartbeats.forEach((h) => console.log(h.message.trim()));

    // Assert nothing is claimed and nothing is failed
    expect(midRows.length).toBe(3);
    expect(midRows.every((r) => r.status === 'pending' && Number(r.attempts) === 0)).toBe(true);
    expect(heartbeats.length).toBeGreaterThanOrEqual(5);
    expect(heartbeats.every((h) => h.message.includes('Not Ready') && h.message.includes('Claimed: 0'))).toBe(true);

    // Switch mock Tally to ready WITHOUT restarting connector
    recordTimeline('MOCK_TALLY', `Company ${fixture.tallyName} is now opened in Tally Prime (PID ${initialPid} unchanged)`);
    mockTally.setBehavior('ready');
    mockTally.setOpenCompany(fixture.tallyName);

    // Assert PID is unchanged
    expect(proc.pid).toBe(initialPid);
    let pidAlive = true;
    try {
      process.kill(initialPid, 0);
    } catch {
      pidAlive = false;
    }
    expect(pidAlive).toBe(true);

    // Wait for all 3 events to end synced
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for Scenario (e2) to recover and sync')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1`,
          [fixture.companyId],
        );
        if (check.rows.length === 3 && check.rows.every((r) => r.status === 'synced')) {
          clearInterval(interval);
          clearTimeout(timeout);
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc);

    // Assertions
    const rowsFinal = await dumpOutboxRows(fixture.companyId, 'Scenario (e2) - Final End Result');
    expect(rowsFinal.length).toBe(3);
    expect(rowsFinal.every((r) => r.status === 'synced')).toBe(true);

    // A's create reached mock before A's alter
    const reqs = mockTally.getRequestLog().filter((r) => r.body.includes(voucherA));
    const createIdx = reqs.findIndex((r) => /ACTION="Create"/i.test(r.body) || /<ACTION>Create<\/ACTION>/i.test(r.body));
    const alterIdx = reqs.findIndex((r) => /ACTION="Alter"/i.test(r.body) || /<ACTION>Alter<\/ACTION>/i.test(r.body));
    expect(createIdx).toBeGreaterThanOrEqual(0);
    expect(alterIdx).toBeGreaterThanOrEqual(0);
    expect(createIdx).toBeLessThan(alterIdx);

    // Exactly one stored voucher per voucher number
    const stored = mockTally.getStoredVouchers();
    const storedA = stored.filter((v) => v.voucherNo === voucherA);
    const storedB = stored.filter((v) => v.voucherNo === voucherB);
    expect(storedA.length).toBe(1);
    expect(storedB.length).toBe(1);
  });

  it('Step 6 Scenario (c): order 2 fails (missing item) and later alter stays held while others complete', async () => {
    const fixture = await createCompanyFixture('ScenarioC');
    mockTally.setOpenCompany(fixture.tallyName);
    const orderC1Id = randomUUID();
    const orderC2Id = randomUUID();
    const orderC3Id = randomUUID();
    const voucherC1 = 'APP/26-27/D01-0014';
    const voucherC2 = 'APP/26-27/D01-0015';
    const voucherC3 = 'APP/26-27/D01-0016';

    // 1. Order 1: valid
    await ordersService.uploadOffline(fixture.actor, {
      id: orderC1Id,
      voucherNo: voucherC1,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (c) Order 1',
    });

    // 2. Order 2 event 1: invalid item -> fails in mock Tally with missing_item
    mockTally.setOrderBehavior(voucherC2, 'missing_item');
    await ordersService.uploadOffline(fixture.actor, {
      id: orderC2Id,
      voucherNo: voucherC2,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (c) Order 2',
    });

    // Order 2 event 2: alter event (must stay pending while event 1 is held)
    const alterPayload = {
      orderId: orderC2Id,
      voucherNo: voucherC2,
      date: '20261122',
      party: `Party ${fixture.tallyName}`,
      lines: [{ item: 'Premium Poplin', qty: 12, rate: 250, amount: 3000 }],
    };
    await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, tally_guid, status, payload)
      VALUES ($1::uuid, $2::uuid, 'sales_order', $2::uuid, 'alter', 2, 'alter', $2::text, 'pending', $3::jsonb)
    `, [fixture.companyId, orderC2Id, JSON.stringify(alterPayload)]);

    // 3. Order 3: valid
    await ordersService.uploadOffline(fixture.actor, {
      id: orderC3Id,
      voucherNo: voucherC3,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (c) Order 3',
    });

    const proc = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (c)')), 15000);
      const interval = setInterval(async () => {
        const rows = await directClient.query(
          `SELECT order_id, event_seq, status, error_code FROM app.tally_outbox WHERE company_id = $1`,
          [fixture.companyId],
        );
        const o1 = rows.rows.find((r) => r.order_id === orderC1Id);
        const o2Seq1 = rows.rows.find((r) => r.order_id === orderC2Id && r.event_seq === 1);
        const o3 = rows.rows.find((r) => r.order_id === orderC3Id);

        if (o1?.status === 'synced' && o2Seq1?.status === 'needs_review' && o3?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc);

    const rows = await dumpOutboxRows(fixture.companyId, 'Scenario (c) - Final End Result');
    const o1Row = rows.find((r) => r.order_id === orderC1Id);
    const o2Seq1Row = rows.find((r) => r.order_id === orderC2Id && r.event_seq === 1);
    const o2Seq2Row = rows.find((r) => r.order_id === orderC2Id && r.event_seq === 2);
    const o3Row = rows.find((r) => r.order_id === orderC3Id);

    expect(o1Row?.status).toBe('synced');
    expect(o2Seq1Row?.status).toBe('needs_review');
    expect(o2Seq1Row?.error_code).toBe('ITEM_MISSING');
    expect(o2Seq2Row?.status).toBe('pending');
    expect(o3Row?.status).toBe('synced');
  });

  it('Step 6 Scenario (f): a web-admin-assigned voucher number flows through claim, XML and result', async () => {
    const fixture = await createCompanyFixture('ScenarioF');
    mockTally.clearRequestLog();
    mockTally.setOpenCompany(fixture.tallyName);
    const orderFId = randomUUID();
    const webVoucherNo = 'APP/26-27/D01-0017';

    await ordersService.uploadOffline(fixture.actor, {
      id: orderFId,
      voucherNo: webVoucherNo,
      deviceId: fixture.deviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: fixture.custId,
      lines: [{ productId: fixture.prodId, qty: 10, price: 250 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: 'VRL Logistics',
      deliveryPlace: 'Tirupur',
      remarks: 'Scenario (f) Web Voucher No Test',
    });

    const proc = spawnConnector(fixture.configFilePath);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (f)')), 15000);
      const interval = setInterval(async () => {
        const check = await directClient.query(
          `SELECT status FROM app.tally_outbox WHERE company_id = $1 AND order_id = $2`,
          [fixture.companyId, orderFId],
        );
        if (check.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          await new Promise((r) => setTimeout(r, 300));
          resolve();
        }
      }, 100);
    });

    await killProc(proc);

    // Log all requests received by mock Tally during Scenario (f) and verify the voucher push XML.
    const reqLog = mockTally.getRequestLog();
    console.log('--- SCENARIO (F) MOCK TALLY REQUEST LOG ---');
    reqLog.forEach((r, idx) => {
      const hasVch = r.body.includes(`<VOUCHERNUMBER>${webVoucherNo}</VOUCHERNUMBER>`);
      const isPush = r.body.includes('<IMPORTDATA>');
      console.log(`[${idx}] ts=${r.timestamp} isPush=${isPush} hasVoucherNo=${hasVch} len=${r.body.length} snippet=${r.body.slice(0, 140).replaceAll('\n', ' ')}`);
    });
    const pushReq = reqLog.find((r) => r.body.includes('<IMPORTDATA>') && r.body.includes(`<VOUCHERNUMBER>${webVoucherNo}</VOUCHERNUMBER>`));
    expect(pushReq).toBeDefined();

    const inTally = mockTally.getStoredVouchers().find((v) => v.voucherNo === webVoucherNo);
    expect(inTally).toBeDefined();
    expect(inTally?.voucherNo).toBe(webVoucherNo);

    const rows = await dumpOutboxRows(fixture.companyId, 'Scenario (f) - Final End Result');
    expect(rows[0]?.status).toBe('synced');
    expect(rows[0]?.voucher_no).toBe(webVoucherNo);
  });
});
