import assert from 'node:assert/strict';
import { describe, it, before, after } from 'node:test';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createMockTallyServer, type MockTallyServer } from './mock-tally.ts';

const require = createRequire(import.meta.url);
const { Client } = require('../../api/node_modules/pg');

describe('4d: Crash/Recovery E2E Real Database & Child Process Tests', { timeout: 60000 }, () => {
  let dbClient: pg.Client;
  let testCompanyId: string;
  let testCustomerId: string;
  let mockTally: MockTallyServer;
  let apiServer: Server;
  let apiPort: number;
  let testDir: string;
  let configPath: string;
  let bundlePath: string;
  let dummyJwt: string;

  // Active child processes to ensure kill on test exit
  const activeProcesses: ChildProcess[] = [];

  function spawnConnector(envOverrides: Record<string, string> = {}): ChildProcess {
    const proc = spawn(process.execPath, [bundlePath, 'run-v2', '--config', configPath], {
      env: {
        ...process.env,
        CZ_CONNECTOR_HOME: testDir,
        ...envOverrides,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    proc.stdout?.on('data', (d) => process.stdout.write(`[PROC OUT] ${d}`));
    proc.stderr?.on('data', (d) => process.stderr.write(`[PROC ERR] ${d}`));
    activeProcesses.push(proc);
    return proc;
  }

  async function killProc(proc: ChildProcess, signal: NodeJS.Signals = 'SIGINT'): Promise<void> {
    if (!proc || proc.killed || proc.exitCode !== null) return;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {}
        resolve();
      }, 3000);
      proc.on('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      try {
        proc.kill(signal);
      } catch {
        clearTimeout(timer);
        resolve();
      }
    });
  }

  before(async () => {
    bundlePath = fileURLToPath(new URL('../dist/centuary-tally-connector.cjs', import.meta.url));
    testDir = mkdtempSync(join(tmpdir(), 'cz-4d-crash-'));

    // Connect to real local PostgreSQL
    dbClient = new Client({
      host: '127.0.0.1',
      port: 54322,
      user: 'postgres',
      password: 'postgres',
      database: 'cpm_branch_test',
    });
    await dbClient.connect();

    // Create isolated test company (with unique prefix)
    testCompanyId = '00000000-0000-4000-8000-00000000004d';
    const testCompanyName = '__TEST_CRASH_RECOVERY__ Mill';
    await dbClient.query(`
      INSERT INTO app.companies (id, name, tally_name, enabled, offline_sync_v2)
      VALUES ($1, $2, $2, false, true)
      ON CONFLICT (id) DO UPDATE SET name = $2, tally_name = $2, enabled = false, offline_sync_v2 = true;
    `, [testCompanyId, testCompanyName]);

    // Link customer
    const custRes = await dbClient.query('SELECT id FROM app.customers LIMIT 1');
    testCustomerId = custRes.rows[0].id;

    await dbClient.query(`
      INSERT INTO app.customer_companies (customer_id, company_id, tally_guid)
      VALUES ($1, $2, null)
      ON CONFLICT (customer_id, company_id) DO NOTHING;
    `, [testCustomerId, testCompanyId]);

    // Start mock Tally
    mockTally = await createMockTallyServer('ready');
    mockTally.setOpenCompany(testCompanyName);

    // Token
    const futureExp = Math.floor(Date.now() / 1000) + 30 * 86400;
    dummyJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(
      JSON.stringify({ sub: 'conn-4d', companyId: testCompanyId, exp: futureExp }),
    ).toString('base64url')}.sig`;
  });

  after(async () => {
    // Kill any surviving child processes
    for (const p of activeProcesses) {
      await killProc(p, 'SIGKILL');
    }

    if (apiServer) {
      await new Promise<void>((r) => apiServer.close(() => r()));
    }
    if (mockTally) {
      await mockTally.close();
    }

    // Clean up database test fixtures
    if (dbClient) {
      await dbClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
      await dbClient.query('DELETE FROM app.tally_outbox WHERE company_id = $1', [testCompanyId]);
      await dbClient.query(`
        DELETE FROM app.order_items
        WHERE order_id IN (SELECT id FROM app.orders WHERE company_id = $1)
      `, [testCompanyId]);
      await dbClient.query('DELETE FROM app.orders WHERE company_id = $1', [testCompanyId]);
      await dbClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
      await dbClient.query('DELETE FROM app.web_voucher_counters WHERE company_id = $1', [testCompanyId]);
      await dbClient.query('DELETE FROM app.customer_companies WHERE company_id = $1', [testCompanyId]);

      // Clean audit_log entries
      await dbClient.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
      await dbClient.query('DELETE FROM app.audit_log WHERE company_id = $1', [testCompanyId]);
      await dbClient.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');

      await dbClient.query('DELETE FROM app.companies WHERE id = $1', [testCompanyId]);
      await dbClient.end();
    }

    // Clean up temp dir
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {}
  });

  // Helper to query and print outbox rows from real DB
  async function dumpOutboxRows(tag: string): Promise<any[]> {
    const res = await dbClient.query(`
      SELECT id, event_seq, event_type, status, error_code, action,
             payload->>'voucherNo' as voucher_no, result
      FROM app.tally_outbox
      WHERE company_id = $1
      ORDER BY event_seq ASC, created_at ASC
    `, [testCompanyId]);
    console.log(`\n[DB OUTBOX ROWS AFTER SCENARIO: ${tag}]`);
    console.table(res.rows);
    return res.rows;
  }

  // Setup Mock API backed by real PostgreSQL
  async function startApiServer(hooks: {
    onResult?: (body: any, res: any) => boolean;
    leaseSeconds?: number;
  } = {}): Promise<void> {
    if (apiServer) {
      await new Promise<void>((r) => apiServer.close(() => r()));
    }

    const leaseSec = hooks.leaseSeconds ?? 10;

    apiServer = createServer((req, res) => {
      const url = new URL(req.url || '/', `http://${req.headers.host}`);
      let bodyStr = '';
      req.on('data', (c) => (bodyStr += c));
      req.on('end', async () => {
        res.setHeader('Content-Type', 'application/json');

        if (url.pathname === '/v1/connector/tally/master-cache') {
          return res.end(
            JSON.stringify({
              ok: true,
              version: 1,
              cachedAt: new Date().toISOString(),
              masters: {
                ledgers: ['Centuary Processing Mills', 'Acme Fabrics', 'Domestic Sales', 'Output CGST A/C', 'Output SGST A/C'],
                items: ['Cotton Yarn 40s'],
                units: ['Kgs'],
              },
            }),
          );
        }

        // Real DB claim endpoint
        if (url.pathname === '/v1/connector/tally/outbox/claim' && req.method === 'POST') {
          try {
            // Find pending or lease-expired rows for this company
            const claimRes = await dbClient.query(`
              WITH candidate_orders AS (
                SELECT DISTINCT order_id
                FROM app.tally_outbox
                WHERE company_id = $1
                  AND (status = 'pending' OR (status = 'syncing' AND claimed_until < now()))
                LIMIT 10
              ),
              ordered_events AS (
                SELECT o.id, o.order_id, o.event_seq, o.event_type, o.payload, o.status,
                       ROW_NUMBER() OVER (PARTITION BY o.order_id ORDER BY o.event_seq ASC) as rn
                FROM app.tally_outbox o
                JOIN candidate_orders c ON o.order_id = c.order_id
                WHERE o.company_id = $1
                  AND (o.status = 'pending' OR (o.status = 'syncing' AND o.claimed_until < now()))
              )
              UPDATE app.tally_outbox u
              SET status = 'syncing',
                  claimed_by = 'conn-4d',
                  claimed_until = now() + ($2 || ' seconds')::interval,
                  updated_at = now()
              FROM ordered_events oe
              WHERE u.id = oe.id AND oe.rn = 1
              RETURNING u.id as "outboxId", u.order_id as "orderId", u.event_type as "eventType",
                        u.event_seq as "eventSeq", u.payload, u.status, u.tally_guid as "tallyGuid",
                        coalesce(u.payload->>'voucherNo', '') as "voucherNo";
            `, [testCompanyId, leaseSec]);

            return res.end(JSON.stringify({ items: claimRes.rows }));
          } catch (err: any) {
            console.error('Error claiming outbox:', err);
            res.statusCode = 500;
            return res.end(JSON.stringify({ error: err.message }));
          }
        }

        // Real DB result endpoint
        if (url.pathname === '/v1/connector/tally/outbox/result' && req.method === 'POST') {
          const parsed = JSON.parse(bodyStr || '{}');

          if (hooks.onResult && hooks.onResult(parsed, res)) {
            // Hook handled response
            return;
          }

          try {
            await dbClient.query(`
              UPDATE app.tally_outbox
              SET status = $1,
                  error_code = $2,
                  error_message = $3,
                  result = $4,
                  tally_alterid = $5,
                  synced_at = CASE WHEN $1 = 'synced' THEN now() ELSE synced_at END,
                  updated_at = now()
              WHERE id = $6 AND company_id = $7;
            `, [
              parsed.status,
              parsed.errorCode ?? null,
              parsed.errorMessage ?? null,
              parsed.status === 'synced' ? 'Synchronized to Tally' : (parsed.errorMessage ?? 'Error'),
              parsed.tallyAlterid ?? null,
              parsed.outboxId,
              testCompanyId,
            ]);

            return res.end(JSON.stringify({ status: parsed.status, retryCount: 0 }));
          } catch (err: any) {
            console.error('Error reporting result:', err);
            res.statusCode = 500;
            return res.end(JSON.stringify({ error: err.message }));
          }
        }

        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not found' }));
      });
    });

    apiPort = await new Promise<number>((r) => {
      apiServer.listen(0, '127.0.0.1', () => {
        const addr = apiServer.address() as any;
        r(addr.port);
      });
    });

    // Write config
    configPath = join(testDir, 'connector.json');
    writeFileSync(
      configPath,
      JSON.stringify(
        {
          apiUrl: `http://127.0.0.1:${apiPort}`,
          key: dummyJwt,
          companyId: testCompanyId,
          mode: 'v2',
          tallyUrl: `http://127.0.0.1:${mockTally.port}`,
          expectedCompany: '__TEST_CRASH_RECOVERY__ Mill',
          batchSize: 10,
          pollIntervalMs: 50,
          logDir: join(testDir, 'logs'),
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  // Helper to insert minimal order to satisfy tally_outbox_order_id_fkey
  async function insertOrder(orderId: string, voucherNo: string | null = null): Promise<void> {
    const orderNum = Math.floor(Math.random() * 900000) + 100000;
    await dbClient.query(`
      INSERT INTO app.orders (
        id, company_id, customer_id, number, status, version, placed_by,
        pay_mode, delivery_mode, transport, delivery_place, remarks,
        subtotal, discount_pct, discount, proforma_discount, taxable,
        cgst, sgst, igst, total, voucher_no
      ) VALUES (
        $1, $2, $3, $4, 'Approved', 1, 'Test Agent',
        'Normal', 'Ready Delivery', 'Self', 'Salem', 'Test Order',
        1000, 0, 0, 0, 1000,
        50, 50, 0, 1100, $5
      ) ON CONFLICT (id) DO NOTHING;
    `, [orderId, testCompanyId, testCustomerId, orderNum, voucherNo]);
  }

  // Clear outbox & orders for clean scenario run
  async function resetTestOutbox(): Promise<void> {
    await dbClient.query('DELETE FROM app.tally_outbox WHERE company_id = $1', [testCompanyId]);
    await dbClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
    await dbClient.query('DELETE FROM app.orders WHERE company_id = $1', [testCompanyId]);
    await dbClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
  }

  // --------------------------------------------------------------------------
  // Scenario (a): Kill AFTER Tally created voucher but BEFORE result reported
  // --------------------------------------------------------------------------
  it('(a) kill AFTER Tally created voucher but BEFORE result reported: finds by lookup, reports synced, no duplicate', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const orderId = 'a0000001-0000-0000-0000-000000000001';
    const voucherNo = 'APP/26-27/WEB-A01';
    await insertOrder(orderId, voucherNo);

    // Insert outbox row
    await dbClient.query(`
      INSERT INTO app.tally_outbox (
        company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload
      ) VALUES (
        $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb
      )
    `, [
      testCompanyId,
      orderId,
      JSON.stringify({
        voucherType: 'App Sales Order',
        voucherNo,
        tallyGuid: orderId,
        date: '2026-11-21',
        party: 'Acme Fabrics',
        salesLedger: 'Domestic Sales',
        cgstLedger: 'Output CGST A/C',
        sgstLedger: 'Output SGST A/C',
        cgst: 50,
        sgst: 50,
        total: 1100,
        lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
      }),
    ]);

    let proc1Killed = false;
    let proc1: ChildProcess;

    await startApiServer({
      onResult: (parsed, res) => {
        if (!proc1Killed) {
          proc1Killed = true;
          // Tally already received and stored voucher. Kill child process BEFORE returning result to simulate crash!
          res.destroy(); // destroy connection
          proc1.kill('SIGKILL');
          return true;
        }
        return false;
      },
    });

    // Spawn Process 1
    proc1 = spawnConnector();
    await new Promise<void>((r) => proc1.on('exit', () => r()));

    // Verify voucher exists in Tally
    const inTally = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNo);
    assert.equal(inTally.length, 1, 'Tally must have created the voucher');

    // Reset lease so restart can claim immediately
    await dbClient.query(`
      UPDATE app.tally_outbox SET claimed_until = now() - interval '1 second'
      WHERE company_id = $1 AND order_id = $2::uuid
    `, [testCompanyId, orderId]);

    // Start API server normally
    await startApiServer();

    // Spawn Process 2 (restart)
    const proc2 = spawnConnector();

    // Wait until outbox row is updated to synced
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for synced status')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT status FROM app.tally_outbox WHERE order_id = $1', [orderId]);
        if (rows.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc2);

    // Verify zero duplicates created in Tally
    const inTallyAfter = mockTally.getStoredVouchers().filter((v) => v.voucherNo === voucherNo);
    assert.equal(inTallyAfter.length, 1, 'Exactly 1 voucher in Tally (zero duplicates)');

    const rows = await dumpOutboxRows('Scenario (a)');
    assert.equal(rows[0].status, 'synced');
  });

  // --------------------------------------------------------------------------
  // Scenario (b): Kill mid-batch with claimed rows: lease expires and completes
  // --------------------------------------------------------------------------
  it('(b) kill mid-batch with claimed rows: lease expires, rows return to pending and complete', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const order1 = 'b0000001-0000-0000-0000-000000000001';
    const order2 = 'b0000002-0000-0000-0000-000000000002';

    for (const [idx, oid] of [order1, order2].entries()) {
      await insertOrder(oid, `APP/26-27/WEB-B0${idx + 1}`);
      await dbClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb
        )
      `, [
        testCompanyId,
        oid,
        JSON.stringify({
          voucherType: 'App Sales Order',
          voucherNo: `APP/26-27/WEB-B0${idx + 1}`,
          tallyGuid: oid,
          date: '2026-11-21',
          party: 'Acme Fabrics',
          salesLedger: 'Domestic Sales',
          cgstLedger: 'Output CGST A/C',
          sgstLedger: 'Output SGST A/C',
          cgst: 50,
          sgst: 50,
          total: 1100,
          lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
        }),
      ]);
    }

    // Short 2s lease
    await startApiServer({ leaseSeconds: 2 });

    // Spawn Process 1
    const proc1 = spawnConnector();

    // Kill Process 1 after 100ms mid-batch
    await new Promise((r) => setTimeout(r, 100));
    await killProc(proc1, 'SIGKILL');

    // Wait 2.2s for lease to expire
    await new Promise((r) => setTimeout(r, 2200));

    // Spawn Process 2 (restart)
    const proc2 = spawnConnector();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for rows to sync in (b)')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT status FROM app.tally_outbox WHERE company_id = $1', [testCompanyId]);
        if (rows.rows.length === 2 && rows.rows.every((r) => r.status === 'synced')) {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc2);
    const rows = await dumpOutboxRows('Scenario (b)');
    assert.equal(rows.length, 2);
    assert.ok(rows.every((r) => r.status === 'synced'));
  });

  // --------------------------------------------------------------------------
  // Scenario (c): Order 2 fails (missing item), later alter event stays held
  // --------------------------------------------------------------------------
  it('(c) order 2 fails (missing item) and later alter stays held while others complete', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const order1 = 'c0000001-0000-0000-0000-000000000001';
    const order2 = 'c0000002-0000-0000-0000-000000000002';
    const order3 = 'c0000003-0000-0000-0000-000000000003';
    await insertOrder(order1, 'APP/26-27/WEB-C01');
    await insertOrder(order2, 'APP/26-27/WEB-C02');
    await insertOrder(order3, 'APP/26-27/WEB-C03');

    // Order 1: valid
    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, order1, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-C01', tallyGuid: order1, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1000, lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
    })]);

    // Order 2 event 1: invalid item -> fails with ITEM_MISSING
    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, order2, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-C02', tallyGuid: order2, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1000, lines: [{ item: 'Unknown Silk Fabric', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
    })]);

    // Order 2 event 2: alter event (must stay pending)
    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'alter', 2, 'alter', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, order2, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-C02', tallyGuid: order2, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1200, lines: [{ item: 'Cotton Yarn 40s', qty: 12, unit: 'Kgs', rate: 100, amount: 1200 }],
    })]);

    // Order 3: valid
    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, order3, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-C03', tallyGuid: order3, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1000, lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
    })]);

    await startApiServer();
    const proc = spawnConnector();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (c)')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT order_id, event_seq, status FROM app.tally_outbox WHERE company_id = $1', [testCompanyId]);
        const o1 = rows.rows.find((r) => r.order_id === order1);
        const o2Seq1 = rows.rows.find((r) => r.order_id === order2 && r.event_seq === 1);
        const o3 = rows.rows.find((r) => r.order_id === order3);

        if (o1?.status === 'synced' && o2Seq1?.status === 'needs_review' && o3?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc);
    const rows = await dumpOutboxRows('Scenario (c)');

    const o1Row = rows.find((r) => r.voucher_no === 'APP/26-27/WEB-C01');
    const o2Seq1Row = rows.find((r) => r.voucher_no === 'APP/26-27/WEB-C02' && r.event_seq === 1);
    const o2Seq2Row = rows.find((r) => r.voucher_no === 'APP/26-27/WEB-C02' && r.event_seq === 2);
    const o3Row = rows.find((r) => r.voucher_no === 'APP/26-27/WEB-C03');

    assert.equal(o1Row?.status, 'synced');
    assert.equal(o2Seq1Row?.status, 'needs_review');
    assert.equal(o2Seq1Row?.error_code, 'ITEM_MISSING');
    assert.equal(o2Seq2Row?.status, 'pending', 'Order 2 alter event must remain pending while event 1 is held');
    assert.equal(o3Row?.status, 'synced');
  });

  // --------------------------------------------------------------------------
  // Scenario (d): API unavailable when result reported: retries, result not lost
  // --------------------------------------------------------------------------
  it('(d) API unavailable when result reported: retries, result not lost', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const orderId = 'd0000001-0000-0000-0000-000000000001';
    await insertOrder(orderId, 'APP/26-27/WEB-D01');

    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, orderId, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-D01', tallyGuid: orderId, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1000, lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
    })]);

    let failureCount = 0;
    await startApiServer({
      onResult: (parsed, res) => {
        if (failureCount < 2) {
          failureCount++;
          res.statusCode = 503;
          res.end(JSON.stringify({ error: 'Service Unavailable' }));
          return true;
        }
        return false;
      },
    });

    const proc = spawnConnector();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (d)')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT status FROM app.tally_outbox WHERE order_id = $1', [orderId]);
        if (rows.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc);
    assert.ok(failureCount >= 2, 'Must have retried after initial failures');

    const rows = await dumpOutboxRows('Scenario (d)');
    assert.equal(rows[0].status, 'synced');
  });

  // --------------------------------------------------------------------------
  // Scenario (e): Tally off for whole run: nothing claimed, nothing failed
  // --------------------------------------------------------------------------
  it('(e) Tally off for whole run: nothing claimed, nothing failed; syncs when Tally returns', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const orderId = 'e0000001-0000-0000-0000-000000000001';
    await insertOrder(orderId, 'APP/26-27/WEB-E01');

    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, orderId, JSON.stringify({
      voucherType: 'App Sales Order', voucherNo: 'APP/26-27/WEB-E01', tallyGuid: orderId, date: '2026-11-21',
      party: 'Acme Fabrics', salesLedger: 'Domestic Sales', cgstLedger: 'Output CGST A/C', sgstLedger: 'Output SGST A/C',
      total: 1000, lines: [{ item: 'Cotton Yarn 40s', qty: 10, unit: 'Kgs', rate: 100, amount: 1000 }],
    })]);

    await startApiServer();

    // Turn mock Tally behavior to wrong_company or no_company (readiness fails)
    mockTally.setBehavior('wrong_company');

    const proc1 = spawnConnector();
    await new Promise((r) => setTimeout(r, 600)); // allow 2 cycles with Tally not ready
    await killProc(proc1);

    // Verify row is STILL pending (not claimed, not failed)
    const check1 = await dbClient.query('SELECT status FROM app.tally_outbox WHERE order_id = $1', [orderId]);
    assert.equal(check1.rows[0].status, 'pending', 'Outbox must remain pending when Tally is not ready');

    // Turn Tally back ON
    mockTally.setBehavior('ready');

    const proc2 = spawnConnector();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (e)')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT status FROM app.tally_outbox WHERE order_id = $1', [orderId]);
        if (rows.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc2);
    const rows = await dumpOutboxRows('Scenario (e)');
    assert.equal(rows[0].status, 'synced');
  });

  // --------------------------------------------------------------------------
  // Scenario (f): Web-admin-assigned voucher number flows through claim, XML, result
  // --------------------------------------------------------------------------
  it('(f) a web-admin-assigned voucher number flows through claim, XML and result', { timeout: 15000 }, async () => {
    await resetTestOutbox();
    const orderId = 'f0000001-0000-0000-0000-000000000001';
    const webVoucherNo = 'APP/26-27/WEB-777';
    await insertOrder(orderId, webVoucherNo);

    await dbClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, event_seq, event_type, status, tally_guid, payload)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create', 'pending', $2::text, $3::jsonb)
    `, [testCompanyId, orderId, JSON.stringify({
      voucherType: 'App Sales Order',
      voucherNo: webVoucherNo,
      tallyGuid: orderId,
      date: '2026-11-21',
      party: 'Acme Fabrics',
      salesLedger: 'Domestic Sales',
      cgstLedger: 'Output CGST A/C',
      sgstLedger: 'Output SGST A/C',
      cgst: 60,
      sgst: 60,
      total: 1320,
      lines: [{ item: 'Cotton Yarn 40s', qty: 12, unit: 'Kgs', rate: 100, amount: 1200 }],
    })]);

    await startApiServer();
    const proc = spawnConnector();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for scenario (f)')), 8000);
      const interval = setInterval(async () => {
        const rows = await dbClient.query('SELECT status FROM app.tally_outbox WHERE order_id = $1', [orderId]);
        if (rows.rows[0]?.status === 'synced') {
          clearInterval(interval);
          clearTimeout(timeout);
          resolve();
        }
      }, 50);
    });

    await killProc(proc);

    // Verify XML received by Tally contained web voucher number
    const sentImportXml = mockTally.getRequestLog().some((r) => r.body.includes(`<VOUCHERNUMBER>${webVoucherNo}</VOUCHERNUMBER>`));
    assert.ok(sentImportXml, 'XML must contain web voucher number');

    const inTally = mockTally.getStoredVouchers().find((v) => v.voucherNo === webVoucherNo);
    assert.ok(inTally, 'Voucher must be stored in Tally under web voucher number');
    assert.equal(inTally?.voucherNo, webVoucherNo);

    const rows = await dumpOutboxRows('Scenario (f)');
    assert.equal(rows[0].status, 'synced');
    assert.equal(rows[0].voucher_no, webVoucherNo);
  });
});
