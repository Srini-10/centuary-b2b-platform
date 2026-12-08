import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { hashConnectorKey } from '../src/common/auth/connector-auth.service.js';
import { ApiClient } from '../../tally-connector/src/api-client.js';
import { TallyClient } from '../../tally-connector/src/tally-client.js';
import { pushOnce } from '../../tally-connector/src/sync.js';
import type { ConnectorCompany } from '@cz/contracts';
import { assertSafeTestDatabase } from './assert-safe-db.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';

if (fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

assertLocalDatabase(process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL);

describe('Real Legacy Connector Integration (apps/tally-connector)', () => {
  let app: NestFastifyApplication;
  let apiPort: number;
  let mockTallyServer: http.Server;
  let tallyPort: number;
  let directClient: Client;

  const testCompanyId = randomUUID();
  const testOrderId = randomUUID();
  const testCustId = randomUUID();
  const testCustUserId = randomUUID();
  const testLoginId = `cust_legacy_${randomUUID().slice(0, 8)}`;
  const testProdId = randomUUID();
  const testSpId = randomUUID();
  const rawLegacyKey = `cztally_real_${randomUUID().replaceAll('-', '')}`;

  let logs: string[] = [];
  const log = (msg: string) => {
    logs.push(msg);
    console.log(`[CONNECTOR LOG] ${msg}`);
  };

  beforeAll(async () => {
    const connStr = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    assertSafeTestDatabase(connStr);
    directClient = new Client({ connectionString: connStr });
    await directClient.connect();

    // Clean prior test data
    await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
    await directClient.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
    await directClient.query(`
      DO $$ BEGIN
        DELETE FROM app.audit_log WHERE company_id = '${testCompanyId}';
        DELETE FROM app.tally_errors WHERE company_id = '${testCompanyId}';
        DELETE FROM app.tally_runs WHERE company_id = '${testCompanyId}';
        DELETE FROM app.tally_outbox WHERE company_id = '${testCompanyId}';
        DELETE FROM app.order_items WHERE order_id = '${testOrderId}' OR product_id = '${testProdId}';
        DELETE FROM app.orders WHERE company_id = '${testCompanyId}' OR id = '${testOrderId}';
        DELETE FROM app.customer_companies WHERE company_id = '${testCompanyId}';
        DELETE FROM app.customers WHERE id = '${testCustId}';
        DELETE FROM app.users WHERE id = '${testCustUserId}' OR login_id = 'cust_legacy_real';
        DELETE FROM app.products WHERE company_id = '${testCompanyId}' OR id = '${testProdId}';
        DELETE FROM app.salespersons WHERE id = '${testSpId}';
        DELETE FROM app.companies WHERE id = '${testCompanyId}';
      END $$;
    `);
    await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
    await directClient.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');

    // Seed flag-OFF company
    await directClient.query(`
      INSERT INTO app.companies (id, name, tally_name, tally_guid, enabled, is_default, offline_sync_v2, tally_ledgers)
      VALUES ($1, 'Legacy Mill Real', 'Legacy Mill Real', 'GUID-LEGACY-REAL', true, false, false,
        '{"bank": "Bank", "cash": "Cash", "cgst": "Output CGST", "igst": "IGST Output", "sgst": "Output SGST", "sales": "Sales", "debtors": "Sundry Debtors", "discount": "Trade Discount"}'::jsonb
      )
      ON CONFLICT (id) DO UPDATE SET offline_sync_v2 = false;
    `, [testCompanyId]);

    // Set static key hash in tally_settings
    await directClient.query(`
      INSERT INTO app.tally_settings (id, key_hash, key_hint)
      VALUES (1, $1, '123')
      ON CONFLICT (id) DO UPDATE SET key_hash = $1, key_hint = '123';
    `, [hashConnectorKey(rawLegacyKey)]);

    // Seed Customer & User
    await directClient.query(`
      INSERT INTO app.users (id, kind, login_id, status, password_hash)
      VALUES ($1, 'customer', $2, 'active', 'hash')
      ON CONFLICT (id) DO NOTHING;
    `, [testCustUserId, testLoginId]);

    await directClient.query(`
      INSERT INTO app.customers (id, user_id, business, contact, mobile, address, city)
      VALUES ($1, $2, 'Acme Cottons Real', 'John Doe', '9876543210', '123 Mill Rd, Tirupur, Tamil Nadu', 'Tirupur')
      ON CONFLICT (id) DO NOTHING;
    `, [testCustId, testCustUserId]);

    await directClient.query(`
      INSERT INTO app.customer_companies (customer_id, company_id)
      VALUES ($1, $2)
      ON CONFLICT DO NOTHING;
    `, [testCustId, testCompanyId]);

    await directClient.query(`
      INSERT INTO app.salespersons (id, name, active)
      VALUES ($1, 'Salesperson Real', true)
      ON CONFLICT (id) DO NOTHING;
    `, [testSpId]);

    await directClient.query(`
      INSERT INTO app.products (id, company_id, name, short_no, price, wth, gst_rate, colors, sizes, gsm, active)
      VALUES ($1, $2, 'Poplin Real', 'POP-R1', 250, 44, 5, '{"White"}', '{"L"}', '{"120"}', true)
      ON CONFLICT (id) DO NOTHING;
    `, [testProdId, testCompanyId]);

    // Seed approved order with line items
    await directClient.query(`
      INSERT INTO app.orders (
        id, company_id, customer_id, salesperson_id, number, order_number,
        status, subtotal, discount_pct, discount, proforma_discount,
        taxable, cgst, sgst, igst, total, placed_by
      ) VALUES (
        $1, $2, $3, $4, 9501, 9501,
        'Approved', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales'
      );
    `, [testOrderId, testCompanyId, testCustId, testSpId]);

    await directClient.query(`
      INSERT INTO app.order_items (
        id, order_id, product_id, color, size, gsm, tan, cut_piece,
        price, line_status, qty, gst_rate, position
      ) VALUES (
        gen_random_uuid(), $1, $2, 'White', 'L', 120, 10, 30,
        100, 'approved', 10, 5, 1
      );
    `, [testOrderId, testProdId]);

    let orderCreatedInTally = false;

    // Start mock Tally HTTP server
    mockTallyServer = http.createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        res.setHeader('Content-Type', 'text/xml; charset=utf-8');
        if (req.method === 'GET') {
          res.writeHead(200);
          res.end('Tally Server OK');
          return;
        }

        if (body.includes('CzEdu')) {
          res.writeHead(200);
          res.end('<ENVELOPE><BODY><DATA><COLLECTION><COMPANY><ISEDU>No</ISEDU></COMPANY></COLLECTION></DATA></BODY></ENVELOPE>');
          return;
        }

        if (body.includes('<TYPE>Unit</TYPE>')) {
          res.writeHead(200);
          res.end('<ENVELOPE><BODY><DATA><COLLECTION><UNIT><NAME>Mtr</NAME></UNIT><UNIT><NAME>Pcs</NAME></UNIT></COLLECTION></DATA></BODY></ENVELOPE>');
          return;
        }

        if (body.includes('CzVchTypeCheck')) {
          const m = /\$Name\s*=\s*"([^"]+)"/i.exec(body);
          const vchType = m?.[1] ?? 'Sales Order';
          res.writeHead(200);
          res.end(`<ENVELOPE><BODY><DATA><COLLECTION><VOUCHERTYPE NAME="${vchType}"><NAME>${vchType}</NAME><NUMBERINGMETHOD>Manual</NUMBERINGMETHOD></VOUCHERTYPE></COLLECTION></DATA></BODY></ENVELOPE>`);
          return;
        }

        if (body.includes('CzMaster')) {
          const m = /\$Name\s*=\s*"([^"]+)"/i.exec(body);
          const masterName = m?.[1] ?? '';
          const tagType = /<TYPE>StockItem<\/TYPE>/i.test(body) ? 'STOCKITEM' : 'LEDGER';
          res.writeHead(200);
          res.end(`<ENVELOPE><BODY><DATA><COLLECTION>${masterName ? `<${tagType} NAME="${masterName}"><NAME>${masterName}</NAME></${tagType}>` : ''}</COLLECTION></DATA></BODY></ENVELOPE>`);
          return;
        }

        if (body.includes('CzGodowns')) {
          res.writeHead(200);
          res.end('<ENVELOPE><BODY><DATA><COLLECTION><GODOWN NAME="Main Location"><NAME>Main Location</NAME></GODOWN></COLLECTION></DATA></BODY></ENVELOPE>');
          return;
        }

        if (body.includes('CzSalesOrder') || body.includes('$$IsSalesOrder')) {
          res.writeHead(200);
          if (orderCreatedInTally) {
            res.end(`
              <ENVELOPE>
                <BODY>
                  <DATA>
                    <COLLECTION>
                      <VOUCHER>
                        <GUID>${testOrderId}</GUID>
                        <NAME>ORD-9501</NAME>
                        <MASTERID>8888</MASTERID>
                        <ALTERID>1001</ALTERID>
                        <VOUCHERNUMBER>SO-9501</VOUCHERNUMBER>
                        <DATE>20261120</DATE>
                        <REFERENCE>ORD-9501</REFERENCE>
                        <BASICORDERREF>ORD-9501</BASICORDERREF>
                        <PARTYLEDGERNAME>Acme Cottons Real</PARTYLEDGERNAME>
                      </VOUCHER>
                    </COLLECTION>
                  </DATA>
                </BODY>
              </ENVELOPE>
            `);
          } else {
            res.end('<ENVELOPE><BODY><DATA><COLLECTION></COLLECTION></DATA></BODY></ENVELOPE>');
          }
          return;
        }

        // Voucher import (Create / Alter / Cancel)
        orderCreatedInTally = true;
        res.writeHead(200);
        res.end(`
          <RESPONSE>
            <CREATED>1</CREATED>
            <ALTERED>0</ALTERED>
            <DELETED>0</DELETED>
            <ERRORS>0</ERRORS>
            <EXCEPTIONS>0</EXCEPTIONS>
            <LASTVCHID>8888</LASTVCHID>
          </RESPONSE>
        `);
      });
    });

    await new Promise<void>((resolve) => {
      mockTallyServer.listen(0, '127.0.0.1', () => resolve());
    });
    tallyPort = (mockTallyServer.address() as any).port;

    // Start NestJS API application
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await configureApp(app);
    await app.init();
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    apiPort = typeof address === 'string' ? 0 : address.port;
  });

  afterAll(async () => {
    if (mockTallyServer) mockTallyServer.close();
    if (app) await app.close();
    if (directClient) {
      try {
        await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
        await directClient.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
        await directClient.query(`
          DO $$ BEGIN
            DELETE FROM app.audit_log WHERE company_id = '${testCompanyId}';
            DELETE FROM app.tally_errors WHERE company_id = '${testCompanyId}';
            DELETE FROM app.tally_runs WHERE company_id = '${testCompanyId}';
            DELETE FROM app.tally_outbox WHERE company_id = '${testCompanyId}';
            DELETE FROM app.order_items WHERE order_id = '${testOrderId}' OR product_id = '${testProdId}';
            DELETE FROM app.orders WHERE company_id = '${testCompanyId}' OR id = '${testOrderId}';
            DELETE FROM app.customer_companies WHERE company_id = '${testCompanyId}';
            DELETE FROM app.customers WHERE id = '${testCustId}';
            DELETE FROM app.users WHERE id = '${testCustUserId}';
            DELETE FROM app.products WHERE company_id = '${testCompanyId}' OR id = '${testProdId}';
            DELETE FROM app.salespersons WHERE id = '${testSpId}';
            DELETE FROM app.companies WHERE id = '${testCompanyId}';
          END $$;
        `);
      } finally {
        await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
        await directClient.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');
      }
      await directClient.end();
    }
  });

  let api: ApiClient;
  let tally: TallyClient;
  let company: ConnectorCompany;

  it('1. Real legacy connector picks and acks create against local API', async () => {
    api = new ApiClient(`http://127.0.0.1:${apiPort}`, rawLegacyKey, 'test-connector');
    tally = new TallyClient(`http://127.0.0.1:${tallyPort}`, 'Legacy Mill Real');
    company = {
      id: testCompanyId,
      name: 'Legacy Mill Real',
      tallyName: 'Legacy Mill Real',
      guid: 'GUID-LEGACY-REAL',
      enabled: true,
      isDefault: false,
      sort: 1,
      cursors: {},
    };

    // 1. Enqueue create (legacy outbox format)
    logs = [];
    const rCreate = await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, status, payload, next_retry_at, tally_guid)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'create', 'pending', '{}', now(), $2::uuid)
      RETURNING id;
    `, [testCompanyId, testOrderId]);
    const createOutboxId = rCreate.rows[0].id;

    console.log('[STEP 1] Running pushOnce for CREATE...');
    const okCreate = await pushOnce(api, tally, company, log);
    expect(okCreate).toBe(true);

    const checkCreate = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [createOutboxId]);
    expect(checkCreate.rows[0].status).toBe('done');
    console.log(`[STEP 1 SUCCESS] Create outbox row marked status: ${checkCreate.rows[0].status}`);

    const step1Log = logs.find((l) => l.includes('changes written into Tally'));
    expect(step1Log).toBeDefined();
    expect(step1Log).toContain('1 changes written into Tally');
    expect(step1Log).not.toContain('refused');
  });

  it('2. Real legacy connector picks and acks edit (upsert) against local API', async () => {
    logs = [];
    // 2. Enqueue edit (upsert)
    const rEdit = await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, status, payload, next_retry_at, tally_guid, event_seq, event_type)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'upsert', 'pending', '{}', now(), $2::uuid, 2, 'alter')
      RETURNING id;
    `, [testCompanyId, testOrderId]);
    const editOutboxId = rEdit.rows[0].id;

    console.log('[STEP 2] Running pushOnce for EDIT (UPSERT)...');
    const okEdit = await pushOnce(api, tally, company, log);
    expect(okEdit).toBe(true);

    const checkEdit = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [editOutboxId]);
    expect(checkEdit.rows[0].status).toBe('done');
    console.log(`[STEP 2 SUCCESS] Edit outbox row marked status: ${checkEdit.rows[0].status}`);

    const step2Log = logs.find((l) => l.includes('changes written into Tally'));
    expect(step2Log).toBeDefined();
    expect(step2Log).toContain('1 changes written into Tally');
    expect(step2Log).not.toContain('refused');
  });

  it('3. Real legacy connector picks and acks cancel against local API', async () => {
    logs = [];
    // 3. Mark order as Cancelled on platform and enqueue cancel
    await directClient.query(`UPDATE app.orders SET status = 'Cancelled', tally_so_guid = 'TALLY-SO-REAL-GUID', tally_so_number = 'SO-9501' WHERE id = $1`, [testOrderId]);
    const rCancel = await directClient.query(`
      INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, status, payload, next_retry_at, tally_guid, event_seq, event_type)
      VALUES ($1, $2::uuid, 'sales_order', $2::uuid, 'cancel', 'pending', '{}', now(), $2::uuid, 3, 'cancel')
      RETURNING id;
    `, [testCompanyId, testOrderId]);
    const cancelOutboxId = rCancel.rows[0].id;

    console.log('[STEP 3] Running pushOnce for CANCEL...');
    const okCancel = await pushOnce(api, tally, company, log);
    expect(okCancel).toBe(true);

    const checkCancel = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [cancelOutboxId]);
    expect(checkCancel.rows[0].status).toBe('done');
    console.log(`[STEP 3 SUCCESS] Cancel outbox row marked status: ${checkCancel.rows[0].status}`);

    const step3Log = logs.find((l) => l.includes('changes written into Tally'));
    expect(step3Log).toBeDefined();
    expect(step3Log).toContain('1 changes written into Tally');
    expect(step3Log).not.toContain('refused');
  });
});
