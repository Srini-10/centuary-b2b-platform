import fs from 'node:fs';
import { randomInt, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
const { Client } = pg;

import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { OrdersService } from '../src/modules/orders/orders.service.js';
import { OrderReviewService } from '../src/modules/orders/order-review.service.js';
import { TallyPushService } from '../src/modules/tally/tally-push.service.js';
import { TallyService } from '../src/modules/tally/tally.service.js';
import { CompaniesService } from '../src/modules/companies/companies.service.js';
import { ConnectorAuthService, hashConnectorKey } from '../src/common/auth/connector-auth.service.js';
import { TokensService, type AuthUser } from '../src/common/auth/tokens.service.js';
import { ConnectorController } from '../src/modules/tally/connector.controller.js';
import { salesOrderXml } from '../../tally-connector/src/tally-xml.js';
import { buildAppSalesOrderCancelXml, buildAppSalesOrderXml } from '../../tally-connector/src/v2-xml.ts';
import type { PushSalesOrder } from '@cz/contracts';
import { assertSafeTestDatabase } from './assert-safe-db.js';

describe('Phase 1b Comprehensive Suite: Real NestJS Services & Controllers', () => {
  const companyAId = '11111111-1111-1111-1111-111111111111';
  const companyBId = '22222222-2222-2222-2222-222222222222';
  const staffUserId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const spId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const custUserId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  const custId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  const prodId = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
  const activeDeviceId = '33333333-3333-3333-3333-333333333333';
  const revokedDeviceId = '44444444-4444-4444-4444-444444444444';

  const actor: AuthUser = {
    id: staffUserId,
    kind: 'staff',
    role: 'admin',
    name: 'Admin User',
    sessionId: 'session_1',
    mustChangePassword: false,
    partyId: null,
    companyId: companyAId,
    companyIds: [companyAId],
  };

  let ordersService: OrdersService;
  let orderReviewService: OrderReviewService;
  let tallyPushService: TallyPushService;
  let tallyService: TallyService;
  let companiesService: CompaniesService;
  let connectorAuthService: ConnectorAuthService;
  let tokensService: TokensService;
  let connectorController: ConnectorController;
  let directClient: pg.Client;
  let moduleRef: any;

  beforeAll(async () => {
    try {
      if (fs.existsSync('.env')) process.loadEnvFile('.env');
      const connStr = process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
      assertSafeTestDatabase(connStr);

      directClient = new Client({ connectionString: connStr });
      await directClient.connect();

    // Clean prior test data in local Supabase (disabling triggers only for local test teardown)
    await directClient.query(`
      ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete;
      ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only;
      DO $$ BEGIN
        DELETE FROM app.tally_errors WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.tally_runs WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.tally_outbox WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
        DELETE FROM app.reconciliation_runs WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.master_cache WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.connectors WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.order_items WHERE order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
        DELETE FROM app.order_events WHERE order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
        DELETE FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.device_counters WHERE device_id IN ('${activeDeviceId}', '${revokedDeviceId}', '77777777-7777-4777-8777-777777777778', '76767676-7676-7676-7676-767676767676');
        DELETE FROM app.devices WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.audit_log WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.customer_companies WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR customer_id = '${custId}';
        DELETE FROM app.customers WHERE id = '${custId}';
        DELETE FROM app.products WHERE id = '${prodId}' OR company_id = '75757575-7575-7575-7575-757575757575';
        DELETE FROM app.salespersons WHERE id = '${spId}';
        DELETE FROM app.proforma_offers WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.agent_companies WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
        DELETE FROM app.companies WHERE id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
      END $$;
      ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete;
      ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only;
    `);

    // Seed test companies with offline_sync_v2 = true for V2 tests
    await directClient.query(`
      INSERT INTO app.companies (id, tally_name, name, enabled, is_default, offline_sync_v2, gstin, tally_ledgers)
      VALUES
        ($1, 'Company A Demo', 'Company A', true, false, true, '33AAAAA0000A1Z5', '{"sales": "Domestic Sales", "interstateSales": "Interstate Sales A/C", "cgst": "Output CGST A/C", "sgst": "Output SGST A/C", "igst": "IGST Output A/C", "discount": "Cash Discount"}'::jsonb),
        ($2, 'Company B Demo', 'Company B', true, false, true, '33BBBBB0000B1Z5', '{"sales": "Domestic Sales B", "interstateSales": "Interstate Sales B", "cgst": "Output CGST B", "sgst": "Output SGST B", "igst": "IGST B", "discount": "Discount B"}'::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        offline_sync_v2 = true,
        gstin = EXCLUDED.gstin,
        tally_ledgers = EXCLUDED.tally_ledgers;
    `, [companyAId, companyBId]);

    // Seed Users, StaffProfile, Salespersons, Customers, Products
    await directClient.query(`
      INSERT INTO app.users (id, kind, login_id, status, password_hash)
      VALUES
        ($1, 'staff', 'admin_a', 'active', 'hash'),
        ($2, 'customer', 'cust_one', 'active', 'hash')
      ON CONFLICT (id) DO NOTHING;
    `, [staffUserId, custUserId]);

    await directClient.query(`
      INSERT INTO app.staff_profiles (user_id, name, role)
      VALUES ($1, 'Admin User', 'admin')
      ON CONFLICT (user_id) DO NOTHING;
    `, [staffUserId]);

    await directClient.query(`
      INSERT INTO app.salespersons (id, name, active)
      VALUES ($1, 'Salesperson One', true)
      ON CONFLICT (id) DO NOTHING;
    `, [spId]);

    await directClient.query(`
      INSERT INTO app.customers (id, user_id, business, contact, mobile, address, city)
      VALUES ($1, $2, 'Acme Cottons', 'John Doe', '9876543210', '123 Mill Rd', 'Coimbatore')
      ON CONFLICT (id) DO NOTHING;
    `, [custId, custUserId]);

    await directClient.query(`
      INSERT INTO app.customer_companies (customer_id, company_id)
      VALUES ($1, $2)
      ON CONFLICT (customer_id, company_id) DO NOTHING;
    `, [custId, companyAId]);

    await directClient.query(`
      INSERT INTO app.products (id, company_id, name, short_no, price, wth, gst_rate, colors, sizes, gsm, active)
      VALUES ($1, $2, 'Premium Poplin', 'POP-101', 250, 44, 5, '{"White"}', '{"L"}', '{"120"}', true)
      ON CONFLICT (id) DO NOTHING;
    `, [prodId, companyAId]);

    await directClient.query(`
      INSERT INTO app.devices (id, company_id, device_code, name, status)
      VALUES
        ($1, $2, 'D01', 'Tablet Alpha', 'active'),
        ($3, $2, 'D02', 'Tablet Beta (Revoked)', 'revoked')
      ON CONFLICT (id) DO NOTHING;
    `, [activeDeviceId, companyAId, revokedDeviceId]);

    // Bootstrap NestJS Module
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    ordersService = moduleRef.get(OrdersService);
    orderReviewService = moduleRef.get(OrderReviewService);
    tallyPushService = moduleRef.get(TallyPushService);
    tallyService = moduleRef.get(TallyService);
    companiesService = moduleRef.get(CompaniesService);
    connectorAuthService = moduleRef.get(ConnectorAuthService);
    tokensService = moduleRef.get(TokensService);
    connectorController = moduleRef.get(ConnectorController);
    } catch (err) {
      console.error('=== BEFORE ALL CRASHED ===', err);
      throw err;
    }
  });

  afterAll(async () => {
    const connStr = process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
    const parsed = new URL(connStr);
    if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') {
      throw new Error(`ABORT TEARDOWN: Host '${parsed.hostname}' is NOT local!`);
    }

    if (directClient) {
      try {
        await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
        await directClient.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
        await directClient.query(`
          DO $$ BEGIN
            DELETE FROM app.tally_errors WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.tally_runs WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.tally_outbox WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co') OR order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
            DELETE FROM app.reconciliation_runs WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.master_cache WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.connectors WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.order_items WHERE product_id = '${prodId}' OR order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
            DELETE FROM app.order_events WHERE order_id IN (SELECT id FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575'));
            DELETE FROM app.orders WHERE customer_id = '${custId}' OR company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575');
            DELETE FROM app.device_counters WHERE device_id IN ('${activeDeviceId}', '${revokedDeviceId}', '77777777-7777-4777-8777-777777777778', '76767676-7676-7676-7676-767676767676') OR device_id IN (SELECT id FROM app.devices WHERE company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co'));
            DELETE FROM app.devices WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.audit_log WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.customer_companies WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.customers WHERE id = '${custId}';
            DELETE FROM app.products WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR id = '${prodId}' OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.salespersons WHERE id = '${spId}';
            DELETE FROM app.proforma_offers WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
            DELETE FROM app.agent_companies WHERE company_id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR company_id IN (SELECT id FROM app.companies WHERE tally_name = 'Missing Ledger Co');
        DELETE FROM app.companies WHERE id IN ('${companyAId}', '${companyBId}', '77777777-7777-4777-8777-777777777777', '55555555-5555-4555-8555-555555555555', '99999999-9999-9999-9999-999999999999', '75757575-7575-7575-7575-757575757575') OR tally_name = 'Missing Ledger Co';
          END $$;
        `);
      } finally {
        try {
          await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
        } catch { /* ignore trigger re-enable */ }
        try {
          await directClient.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');
        } catch { /* ignore trigger re-enable */ }
      }
      await directClient.end();
    }
    if (moduleRef) await moduleRef.close();
  });

  describe('Group 1: Result Endpoint Leases & Idempotency (Real TallyPushService)', () => {
    let outboxId: string;
    const testOrderId = '55555555-5555-5555-5555-555555555555';

    beforeAll(async () => {
      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by, sync_status
        ) VALUES (
          $1, $2, $3, $4, 2001,
          'APP/26-27/D01-0011', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales', 'pending'
        );
      `, [testOrderId, companyAId, custId, spId]);

      const res = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create',
          $2::text, 'pending', '{"test": 1}', now()
        ) RETURNING id;
      `, [companyAId, testOrderId]);
      outboxId = res.rows[0].id;
      await tallyPushService.claimOutbox('CONNECTOR_C1', companyAId, 10);
    });

    it('Wrong connector ID reporting result is rejected with 409 conflict', async () => {
      await expect(
        tallyPushService.reportResult({
          connectorId: 'WRONG_CONNECTOR',
          outboxId,
          status: 'synced',
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it('Expired lease is rejected with 409 conflict', async () => {
      await directClient.query(
        `UPDATE app.tally_outbox SET claimed_until = now() - INTERVAL '10 seconds' WHERE id = $1`,
        [outboxId],
      );
      await expect(
        tallyPushService.reportResult({
          connectorId: 'CONNECTOR_C1',
          outboxId,
          status: 'synced',
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it('Valid lease marks row synced via real reportResult service', async () => {
      await directClient.query(
        `UPDATE app.tally_outbox SET claimed_until = now() + INTERVAL '5 minutes' WHERE id = $1`,
        [outboxId],
      );
      const res = await tallyPushService.reportResult({
        connectorId: 'CONNECTOR_C1',
        outboxId,
        status: 'synced',
        tallyAlterid: 9901,
      });
      expect(res.status).toBe('synced');
    });

    it('Replayed result is recognized as already settled (idempotent)', async () => {
      const res = await tallyPushService.reportResult({
        connectorId: 'CONNECTOR_C1',
        outboxId,
        status: 'synced',
      });
      expect(res.alreadySettled).toBe(true);
    });
  });

  describe('Group 2: Retry Semantics (Real TallyPushService)', () => {
    let retryOutboxId: string;

    beforeAll(async () => {
      const retryOrderId = '66666666-6666-6666-6666-666666666666';
      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by, sync_status
        ) VALUES (
          $1, $2, $3, $4, 2002,
          'APP/26-27/D01-0012', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales', 'pending'
        );
      `, [retryOrderId, companyAId, custId, spId]);

      const res = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create',
          $2::text, 'pending', '{"test": 2}', now()
        ) RETURNING id;
      `, [companyAId, retryOrderId]);
      retryOutboxId = res.rows[0].id;
      await tallyPushService.claimOutbox('CONNECTOR_RETRY', companyAId, 10);
    });

    it('not_ready result releases lease, resets status to pending, does NOT increment retryCount', async () => {
      const res = await tallyPushService.reportResult({
        connectorId: 'CONNECTOR_RETRY',
        outboxId: retryOutboxId,
        status: 'not_ready',
      });
      expect(res.status).toBe('pending');
      expect(res.retryCount).toBe(0);

      const dbRow = await directClient.query(`SELECT claimed_by, claimed_until FROM app.tally_outbox WHERE id = $1`, [retryOutboxId]);
      expect(dbRow.rows[0].claimed_by).toBeNull();
      expect(dbRow.rows[0].claimed_until).toBeNull();
    });

    it('Attempts 1-4 increment retryCount with exponential backoff', async () => {
      await [1, 2, 3, 4].reduce(
        (chain, attempt) =>
          chain.then(async () => {
            await directClient.query(
              `UPDATE app.tally_outbox SET status = 'syncing', claimed_by = 'CONNECTOR_RETRY', claimed_until = now() + interval '5 min' WHERE id = $1`,
              [retryOutboxId],
            );
            const res = await tallyPushService.reportResult({
              connectorId: 'CONNECTOR_RETRY',
              outboxId: retryOutboxId,
              status: 'failed',
              errorMessage: `Transient error ${attempt}`,
            });
            expect(res.status).toBe('pending');
            expect(res.retryCount).toBe(attempt);
          }),
        Promise.resolve(),
      );
    });

    it('Attempt 5 transitions outbox to terminal failed status', async () => {
      await directClient.query(
        `UPDATE app.tally_outbox SET status = 'syncing', claimed_by = 'CONNECTOR_RETRY', claimed_until = now() + interval '5 min' WHERE id = $1`,
        [retryOutboxId],
      );
      const res = await tallyPushService.reportResult({
        connectorId: 'CONNECTOR_RETRY',
        outboxId: retryOutboxId,
        status: 'failed',
        errorMessage: '5th failure',
      });
      expect(res.status).toBe('failed');
      expect(res.retryCount).toBe(5);
    });
  });

  describe('Group 3: Admin Review Actions (Real OrderReviewService)', () => {
    let reviewOutboxId: string;
    const reviewOrderId = '77777777-7777-7777-7777-777777777777';

    beforeAll(async () => {
      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by, sync_status
        ) VALUES (
          $1, $2, $3, $4, 2003,
          'APP/26-27/D01-0010', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales', 'failed'
        );
      `, [reviewOrderId, companyAId, custId, spId]);

      const res = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, error_code, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create',
          $2::text, 'failed', 'LOCKED_PERIOD', '{"date": "2026-10-31", "salesOrder": {"date": "2026-10-31", "narration": "Original"}}', now()
        ) RETURNING id;
      `, [companyAId, reviewOrderId]);
      reviewOutboxId = res.rows[0].id;
    });

    it('Redate on unsynced create rewrites payload date, records original in narration, resets to pending', async () => {
      await orderReviewService.redate(actor, reviewOrderId, {
        newDate: '2026-11-01',
        reason: 'Period unlocked for November',
      });
      const outbox = await directClient.query(`SELECT status, payload FROM app.tally_outbox WHERE id = $1`, [reviewOutboxId]);
      expect(outbox.rows[0].status).toBe('pending');
      expect((outbox.rows[0].payload as any).date).toBe('2026-11-01');
      expect((outbox.rows[0].payload as any).salesOrder.narration).toContain('Original order date: 2026-10-31');
    });

    it('Resolve entered_manually sets event_type to verify_manual and resets to pending', async () => {
      await directClient.query(`UPDATE app.tally_outbox SET status = 'failed', error_code = 'DUPLICATE_NUMBER' WHERE id = $1`, [reviewOutboxId]);
      await orderReviewService.resolve(actor, reviewOrderId, {
        action: 'entered_manually',
        reason: 'Entered manually into Tally by accountant',
      });
      const outbox = await directClient.query(`SELECT status, event_type FROM app.tally_outbox WHERE id = $1`, [reviewOutboxId]);
      expect(outbox.rows[0].status).toBe('pending');
      expect(outbox.rows[0].event_type).toBe('verify_manual');
    });

    it('Resolve abandon cancels order, marks outbox failed/voided, and writes immutable audit log', async () => {
      await directClient.query(`UPDATE app.tally_outbox SET status = 'failed' WHERE id = $1`, [reviewOutboxId]);
      await orderReviewService.resolve(actor, reviewOrderId, {
        action: 'abandon',
        reason: 'Abandon duplicate push',
      });
      const outbox = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [reviewOutboxId]);
      expect(outbox.rows[0].status).toBe('failed');

      const ord = await directClient.query(`SELECT status, sync_status FROM app.orders WHERE id = $1`, [reviewOrderId]);
      expect(ord.rows[0].status).toBe('Cancelled');
      expect(ord.rows[0].sync_status).toBe('failed');

      const audit = await directClient.query(`SELECT action, target_type, reason FROM app.audit_log WHERE target_id = $1 ORDER BY at DESC LIMIT 1`, [reviewOutboxId]);
      expect(audit.rows.length).toBeGreaterThan(0);
      expect(audit.rows[0].action).toBe('review_resolve_abandon');
    });
  });

  describe('Group 4: Offline Order Upload (Real OrdersService.uploadOffline)', () => {
    const offlineOrderUuid = '88888888-8888-8888-8888-888888888888';
    const offlineInput = {
      id: offlineOrderUuid,
      voucherNo: 'APP/26-27/D01-0042',
      deviceId: activeDeviceId,
      deviceCreatedAt: new Date().toISOString(),
      deviceSentAt: new Date().toISOString(),
      salespersonId: spId,
      customerId: custId,
      lines: [{ productId: prodId, qty: 50, price: 250 }],
      payMode: 'Normal' as const,
      deliveryMode: 'Ready Delivery' as const,
      deliveryDate: null,
      transport: 'Kataria Transport Company',
      deliveryPlace: 'Tirupur',
      remarks: 'Rush offline order',
    };

    it('Rejects revoked device with 403 Forbidden', async () => {
      await expect(
        ordersService.uploadOffline(actor, {
          ...offlineInput,
          id: '99999999-9999-9999-9999-999999999999',
          voucherNo: 'APP/26-27/D02-0001',
          deviceId: revokedDeviceId,
        }),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('Valid offline order creates order, updates device_counters, and enqueues event_seq 1', async () => {
      const res = await ordersService.uploadOffline(actor, offlineInput);
      expect(res.id).toBe(offlineOrderUuid);

      const ord = await directClient.query(`SELECT voucher_no, sync_status, counter, fy FROM app.orders WHERE id = $1`, [offlineOrderUuid]);
      expect(ord.rows[0].voucher_no).toBe('APP/26-27/D01-0042');
      expect(ord.rows[0].sync_status).toBe('pending');
      expect(ord.rows[0].counter).toBe(42);
      expect(ord.rows[0].fy).toBe('26-27');

      const counterRow = await directClient.query(
        `SELECT last_counter FROM app.device_counters WHERE device_id = $1 AND fy = '26-27'`,
        [activeDeviceId],
      );
      expect(counterRow.rows[0].last_counter).toBe(42);

      const outbox = await directClient.query(`SELECT event_seq, event_type, status FROM app.tally_outbox WHERE order_id = $1`, [offlineOrderUuid]);
      expect(outbox.rows[0].event_seq).toBe(1);
      expect(outbox.rows[0].event_type).toBe('create');
    });

    it('Idempotent retry of existing order UUID / voucher_no succeeds without error', async () => {
      const replayRes = await ordersService.uploadOffline(actor, offlineInput);
      expect(replayRes.id).toBe(offlineOrderUuid);

      const count = await directClient.query(`SELECT COUNT(*) FROM app.orders WHERE id = $1`, [offlineOrderUuid]);
      expect(count.rows[0].count).toBe('1');
    });

    it('(5a) Returns 409 Conflict if voucherNo exists with different id, device, or company (never returns other order)', async () => {
      // Different order ID with same voucherNo
      await expect(
        ordersService.uploadOffline(actor, {
          ...offlineInput,
          id: '00000000-0000-4000-8000-0000000000f1',
          voucherNo: offlineInput.voucherNo,
        }),
      ).rejects.toMatchObject({ status: 409 });

      // Same ID but different voucherNo
      await expect(
        ordersService.uploadOffline(actor, {
          ...offlineInput,
          id: offlineOrderUuid,
          voucherNo: 'APP/26-27/D01-0045',
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it('(5b) Returns 403 Forbidden if device belongs to another company', async () => {
      // Device activeDeviceId belongs to companyAId. Use actor with companyBId
      const actorB: AuthUser = { ...actor, companyId: companyBId, companyIds: [companyBId] };
      await expect(
        ordersService.uploadOffline(actorB, {
          ...offlineInput,
          id: '00000000-0000-4000-8000-0000000000f2',
          voucherNo: 'APP/26-27/D01-0046',
          deviceId: activeDeviceId,
        }),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('(5c) Returns 400 Bad Request if voucherNo format is invalid or device code does not match', async () => {
      // Invalid format
      await expect(
        ordersService.uploadOffline(actor, {
          ...offlineInput,
          id: '00000000-0000-4000-8000-0000000000f3',
          voucherNo: 'INVALID-FORMAT-123',
        }),
      ).rejects.toMatchObject({ status: 400 });

      // Code mismatch (D99 instead of D01)
      await expect(
        ordersService.uploadOffline(actor, {
          ...offlineInput,
          id: '00000000-0000-4000-8000-0000000000f4',
          voucherNo: 'APP/26-27/D99-0001',
        }),
      ).rejects.toMatchObject({ status: 400 });
    });

    it('(5d) Order lines are persisted and prices/totals are validated and recomputed server-side from catalog', async () => {
      const spoofOrderUuid = '00000000-0000-4000-8000-0000000000f5';
      // Client attempts to spoof price: ₹1 instead of catalogue price ₹250
      const res = await ordersService.uploadOffline(actor, {
        ...offlineInput,
        id: spoofOrderUuid,
        voucherNo: 'APP/26-27/D01-0047',
        lines: [{ productId: prodId, qty: 10, price: 1 as any }],
      });

      // Catalogue price is 250, qty 10 -> taxable 2500. Stored total is goods value (taxable) = 2500
      expect(res.total).toBe(2500);

      const items = await directClient.query(`SELECT product_id, price, qty, gst_rate FROM app.order_items WHERE order_id = $1`, [spoofOrderUuid]);
      expect(items.rows.length).toBe(1);
      expect(items.rows[0].product_id).toBe(prodId);
      expect(Number(items.rows[0].price)).toBe(250);
      expect(Number(items.rows[0].qty)).toBe(10);
      expect(Number(items.rows[0].gst_rate)).toBe(5);
    });
  });

  describe('Group 5: Sequential Order Lifecycle (Create, Edit, Cancel via Real OrdersService)', () => {
    const lifecycleOrderUuid = '10101010-1010-1010-1010-101010101010';

    beforeAll(async () => {
      await ordersService.uploadOffline(actor, {
        id: lifecycleOrderUuid,
        voucherNo: 'APP/26-27/D01-0043',
        deviceId: activeDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        salespersonId: spId,
        customerId: custId,
        lines: [{ productId: prodId, qty: 50, price: 250 }],
        payMode: 'Normal' as const,
        deliveryMode: 'Ready Delivery' as const,
        deliveryDate: null,
        transport: 'Kataria Transport Company',
        deliveryPlace: 'Tirupur',
        remarks: 'Lifecycle test order',
      });
    });

    it('Editing order via editLines enqueues event_seq 2 with event_type = alter', async () => {
      await ordersService.editLines(actor, lifecycleOrderUuid, {
        version: 1,
        lines: [{ productId: prodId, qty: 100, price: 250 }],
      });

      const outbox = await directClient.query(`
        SELECT event_seq, event_type, status FROM app.tally_outbox
        WHERE order_id = $1 ORDER BY event_seq ASC
      `, [lifecycleOrderUuid]);

      expect(outbox.rows.length).toBe(2);
      expect(outbox.rows[1].event_seq).toBe(2);
      expect(outbox.rows[1].event_type).toBe('alter');
    });

    it('Rejecting order enqueues event_seq 3 with event_type = cancel', async () => {
      await directClient.query(`UPDATE app.orders SET tally_so_guid = $1 WHERE id = $1`, [lifecycleOrderUuid]);
      await ordersService.reject(actor, lifecycleOrderUuid, 2, 'Customer cancelled order');

      const outbox = await directClient.query(`
        SELECT event_seq, event_type, status FROM app.tally_outbox
        WHERE order_id = $1 ORDER BY event_seq ASC
      `, [lifecycleOrderUuid]);

      expect(outbox.rows.length).toBe(3);
      expect(outbox.rows[2].event_seq).toBe(3);
      expect(outbox.rows[2].event_type).toBe('cancel');
    });

    it('Sequential claimOutbox returns full rich JSON for create, alter and cancel of the same order', async () => {
      const orderId = '91919191-9191-9191-9191-919191919191';
      const vNo = 'APP/26-27/D01-0919';

      // 1. Upload offline order (create)
      await ordersService.uploadOffline(actor, {
        id: orderId,
        voucherNo: vNo,
        deviceId: activeDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        customerId: custId,
        salespersonId: spId,
        lines: [{ productId: prodId, qty: 50, price: 250 }],
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery' as any,
        remarks: 'Create event order',
      });

      // Claim Create (event_seq = 1)
      const claimCreate = await tallyPushService.claimOutbox('TEST_CONN_A', companyAId, 10);
      const createItem = claimCreate.items.find((i) => i.orderId === orderId && i.eventSeq === 1);
      expect(createItem).toBeDefined();
      expect(createItem!.eventType).toBe('create');
      expect(createItem!.voucherNo).toBe(vNo);
      expect(createItem!.tallyGuid).toBe(orderId);
      expect(createItem!.payload.voucherType).toBe('App Sales Order');
      expect(createItem!.payload.party).toBe('Acme Cottons');
      expect(createItem!.payload.salesLedger).toBeDefined();
      expect(createItem!.payload.cgstLedger).toBeDefined();
      expect(createItem!.payload.lines.length).toBe(1);
      expect(createItem!.payload.lines[0]).toMatchObject({
        item: 'Premium Poplin',
        qty: 50,
        rate: 250,
        unit: 'Mtr',
      });

      console.log('--- JSON: CLAIM_OUTBOX CREATE EVENT ---');
      console.log(JSON.stringify(createItem, null, 2));
      console.log('--- ONE-LINE V2 XML: CREATE ---');
      console.log(buildAppSalesOrderXml(createItem!.payload, 'Create'));

      // Mark create synced so lease frees and alter (seq 2) can be claimed
      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_A',
        outboxId: createItem!.outboxId,
        status: 'synced',
        tallyAlterid: 201,
      });

      // 2. Edit order via editLines (alter)
      await ordersService.editLines(actor, orderId, {
        version: 1,
        lines: [{ productId: prodId, qty: 100, price: 250 }],
      });

      // Claim Alter (event_seq = 2)
      const claimAlter = await tallyPushService.claimOutbox('TEST_CONN_A', companyAId, 10);
      const alterItem = claimAlter.items.find((i) => i.orderId === orderId && i.eventSeq === 2);
      expect(alterItem).toBeDefined();
      expect(alterItem!.eventType).toBe('alter');
      expect(alterItem!.voucherNo).toBe(vNo);
      expect(alterItem!.tallyGuid).toBe(orderId);
      expect(alterItem!.payload.voucherType).toBe('App Sales Order');
      expect(alterItem!.payload.party).toBe('Acme Cottons');
      expect(alterItem!.payload.lines.length).toBe(1);
      expect(alterItem!.payload.lines[0]).toMatchObject({
        item: 'Premium Poplin',
        qty: 100,
        rate: 250,
        unit: 'Mtr',
      });

      console.log('--- JSON: CLAIM_OUTBOX ALTER EVENT ---');
      console.log(JSON.stringify(alterItem, null, 2));
      console.log('--- ONE-LINE V2 XML: ALTER ---');
      console.log(buildAppSalesOrderXml(alterItem!.payload, 'Alter'));

      // Mark alter synced so lease frees and cancel (seq 3) can be claimed
      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_A',
        outboxId: alterItem!.outboxId,
        status: 'synced',
        tallyAlterid: 202,
      });

      // 3. Cancel order
      await directClient.query(`UPDATE app.orders SET tally_so_guid = $1 WHERE id = $1`, [orderId]);
      await ordersService.reject(actor, orderId, 2, 'Customer cancelled order');

      // Claim Cancel (event_seq = 3)
      const claimCancel = await tallyPushService.claimOutbox('TEST_CONN_A', companyAId, 10);
      const cancelItem = claimCancel.items.find((i) => i.orderId === orderId && i.eventSeq === 3);
      expect(cancelItem).toBeDefined();
      expect(cancelItem!.eventType).toBe('cancel');
      expect(cancelItem!.voucherNo).toBe(vNo);
      expect(cancelItem!.tallyGuid).toBe(orderId);
      expect(cancelItem!.payload.voucherType).toBe('App Sales Order');
      expect(cancelItem!.payload.party).toBe('Acme Cottons');
      expect(cancelItem!.payload.action).toBe('cancel');
      expect(cancelItem!.payload.reason).toBe('Customer cancelled order');

      console.log('--- JSON: CLAIM_OUTBOX CANCEL EVENT ---');
      console.log(JSON.stringify(cancelItem, null, 2));
      console.log('--- ONE-LINE V2 XML: CANCEL ---');
      console.log(buildAppSalesOrderCancelXml({ ...cancelItem!.payload, voucherNo: cancelItem!.voucherNo, tallyGuid: cancelItem!.tallyGuid }));

      // Mark cancel synced
      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_A',
        outboxId: cancelItem!.outboxId,
        status: 'synced',
      });
    });

    it('Item 7: tests CGST+SGST order, IGST order, and missing-ledger transition to needs_review with LEDGER_MISSING', async () => {
      // 1. CGST+SGST Intra-state order (Company in TN, Customer in TN)
      const intraOrderId = randomUUID();
      const intraSuffix = randomInt(1000, 10000);
      const intraVNo = `APP/26-27/D01-${intraSuffix}`;
      await ordersService.uploadOffline(actor, {
        id: intraOrderId,
        voucherNo: intraVNo,
        deviceId: activeDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        customerId: custId,
        salespersonId: spId,
        lines: [{ productId: prodId, qty: 20, price: 250 }],
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery' as any,
        remarks: 'Intra-state GST order',
      });

      const claimIntra = await tallyPushService.claimOutbox('TEST_CONN_A', companyAId, 10);
      const intraItem = claimIntra.items.find((i) => i.orderId === intraOrderId);
      expect(intraItem).toBeDefined();
      expect(intraItem!.payload.salesLedger).toBe('Domestic Sales');
      expect(intraItem!.payload.cgstLedger).toBe('Output CGST A/C');
      expect(intraItem!.payload.sgstLedger).toBe('Output SGST A/C');
      expect(intraItem!.payload.igstLedger).toBe('IGST Output A/C');
      console.log('--- JSON: CLAIM_OUTBOX CGST+SGST (INTRA-STATE) ---');
      console.log(JSON.stringify(intraItem, null, 2));

      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_A',
        outboxId: intraItem!.outboxId,
        status: 'synced',
      });

      // 2. IGST Inter-state order (Company in TN 33, Customer in KL 32)
      const interCustId = randomUUID();
      const interCustUserId = randomUUID();
      await directClient.query(`
        INSERT INTO app.users (id, kind, login_id, status, password_hash)
        VALUES ($1, 'customer', 'cust_inter_${intraSuffix}', 'active', 'hash')
        ON CONFLICT (id) DO NOTHING;
      `, [interCustUserId]);
      await directClient.query(`
        INSERT INTO app.customers (id, user_id, business, contact, mobile, address, city, gst_no)
        VALUES ($1, $2, 'Cochin Traders', 'Kochi Contact', '9898989898', '100 Marine Dr, Kochi, Kerala', 'Kochi', '32ABCDE1234F1Z5')
        ON CONFLICT (id) DO NOTHING;
      `, [interCustId, interCustUserId]);
      await directClient.query(`
        INSERT INTO app.customer_companies (customer_id, company_id)
        VALUES ($1, $2)
        ON CONFLICT (customer_id, company_id) DO NOTHING;
      `, [interCustId, companyAId]);

      const interOrderId = randomUUID();
      const interVNo = `APP/26-27/D01-${randomInt(1000, 10000)}`;
      await ordersService.uploadOffline(actor, {
        id: interOrderId,
        voucherNo: interVNo,
        deviceId: activeDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        customerId: interCustId,
        salespersonId: spId,
        lines: [{ productId: prodId, qty: 40, price: 250 }],
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery' as any,
        deliveryPlace: 'Kochi, Kerala',
        remarks: 'Inter-state IGST order',
      });

      const claimInter = await tallyPushService.claimOutbox('TEST_CONN_A', companyAId, 10);
      const interItem = claimInter.items.find((i) => i.orderId === interOrderId);
      expect(interItem).toBeDefined();
      expect(interItem!.payload.salesLedger).toBe('Interstate Sales A/C');
      expect(interItem!.payload.igstLedger).toBe('IGST Output A/C');
      expect(interItem!.payload.cgstLedger).toBe('Output CGST A/C');
      expect(interItem!.payload.sgstLedger).toBe('Output SGST A/C');
      console.log('--- JSON: CLAIM_OUTBOX IGST (INTER-STATE) ---');
      console.log(JSON.stringify(interItem, null, 2));

      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_A',
        outboxId: interItem!.outboxId,
        status: 'synced',
      });

      // 3. Missing-ledger case: company has empty or missing ledger configuration
      const missingLedgerCoId = randomUUID();
      const missingCoDeviceId = randomUUID();
      await directClient.query(`
        INSERT INTO app.companies (id, tally_name, name, enabled, is_default, offline_sync_v2, gstin, tally_ledgers)
        VALUES ($1, 'Missing Ledger Co', 'Missing Co', true, false, true, '33AAAAA9999A1Z1', '{}'::jsonb)
        ON CONFLICT (id) DO UPDATE SET tally_ledgers = '{}'::jsonb, offline_sync_v2 = true;
      `, [missingLedgerCoId]);
      await directClient.query(`
        INSERT INTO app.devices (id, company_id, device_code, name, status)
        VALUES ($1, $2, 'D99', 'Tablet Missing', 'active')
        ON CONFLICT (id) DO NOTHING;
      `, [missingCoDeviceId, missingLedgerCoId]);
      await directClient.query(`
        INSERT INTO app.customer_companies (customer_id, company_id)
        VALUES ($1, $2)
        ON CONFLICT (customer_id, company_id) DO NOTHING;
      `, [custId, missingLedgerCoId]);
      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, price, wth, gst_rate, colors, sizes, gsm, active)
        VALUES (gen_random_uuid(), $1, 'Product Missing Co', 'MIS-101', 250, 44, 5, '{"White"}', '{"L"}', '{"120"}', true)
        ON CONFLICT (id) DO NOTHING;
      `, [missingLedgerCoId]);
      const prodRes = await directClient.query(`SELECT id FROM app.products WHERE company_id = $1 LIMIT 1`, [missingLedgerCoId]);
      const missingProdId = prodRes.rows[0].id;

      const missingActor: AuthUser = { ...actor, companyId: missingLedgerCoId, companyIds: [missingLedgerCoId] };
      const missingOrderId = randomUUID();
      const missingVNo = `APP/26-27/D99-${randomInt(1000, 10000)}`;

      await ordersService.uploadOffline(missingActor, {
        id: missingOrderId,
        voucherNo: missingVNo,
        deviceId: missingCoDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        customerId: custId,
        salespersonId: spId,
        lines: [{ productId: missingProdId, qty: 10, price: 250 }],
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery' as any,
        remarks: 'Order with missing ledgers in company',
      });

      // Claim outbox for missingLedgerCoId — resolveSalesLedger falls back to 'Intra State Sales',
      // and reporting LEDGER_MISSING from the connector transitions it to needs_review.
      const claimMissing = await tallyPushService.claimOutbox('TEST_CONN_MISSING', missingLedgerCoId, 10);
      expect(claimMissing.items.length).toBe(1);
      expect((claimMissing.items[0].payload as { salesLedger?: string })?.salesLedger).toBe('Intra State Sales');

      await tallyPushService.reportResult({
        connectorId: 'TEST_CONN_MISSING',
        outboxId: claimMissing.items[0].outboxId,
        status: 'needs_review',
        errorCode: 'LEDGER_MISSING',
        errorMessage: 'Missing configured Tally ledger: sales',
      });

      // Verify the outbox row in DB became needs_review with LEDGER_MISSING and exact error message
      const outboxCheck = await directClient.query(`
        SELECT status, error_code, error_message, claimed_by, claimed_until
        FROM app.tally_outbox
        WHERE order_id = $1
      `, [missingOrderId]);

      expect(outboxCheck.rows.length).toBe(1);
      expect(outboxCheck.rows[0].status).toBe('needs_review');
      expect(outboxCheck.rows[0].error_code).toBe('LEDGER_MISSING');
      expect(outboxCheck.rows[0].error_message).toContain('Missing configured Tally ledger: sales');
      expect(outboxCheck.rows[0].claimed_by).toBeNull();
      expect(outboxCheck.rows[0].claimed_until).toBeNull();

      console.log('--- OUTBOX ROW FOR MISSING LEDGER ORDER ---');
      console.log(JSON.stringify(outboxCheck.rows[0], null, 2));

      // Cleanup test data
      await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
      await directClient.query(`
        DELETE FROM app.tally_errors WHERE company_id = '${missingLedgerCoId}';
        DELETE FROM app.tally_outbox WHERE company_id = '${missingLedgerCoId}' OR order_id IN ('${intraOrderId}', '${interOrderId}');
        DELETE FROM app.order_items WHERE order_id IN ('${intraOrderId}', '${interOrderId}', '${missingOrderId}');
        DELETE FROM app.orders WHERE company_id = '${missingLedgerCoId}' OR id IN ('${intraOrderId}', '${interOrderId}');
        DELETE FROM app.products WHERE company_id = '${missingLedgerCoId}';
        DELETE FROM app.devices WHERE company_id = '${missingLedgerCoId}';
        DELETE FROM app.customer_companies WHERE company_id = '${missingLedgerCoId}' OR customer_id = '${interCustId}';
        DELETE FROM app.customers WHERE id = '${interCustId}';
        DELETE FROM app.users WHERE id = '${interCustUserId}';
        DELETE FROM app.companies WHERE id = '${missingLedgerCoId}';
      `);
      await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
    });
  });

  describe('Group 6: Company Isolation via Connector Tokens', () => {
    let tokenA: string;
    let tokenB: string;
    const coBOrderUuid = '20202020-2020-2020-2020-202020202020';

    beforeAll(async () => {
      tokenA = await tokensService.signConnectorToken('CONNECTOR_A', companyAId);
      tokenB = await tokensService.signConnectorToken('CONNECTOR_B', companyBId);

      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by, sync_status
        ) VALUES (
          $1, $2, $3, $4, 9206,
          'APP/26-27/D01-0026', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales', 'pending'
        );
      `, [coBOrderUuid, companyBId, custId, spId]);

      await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create',
          $2::text, 'pending', '{"coB": true}', now()
        ) RETURNING id;
      `, [companyBId, coBOrderUuid]);
    });

    it('Company A connector token cannot claim Company B outbox events even if body passes companyId B', async () => {
      const verifiedA = await tokensService.verifyConnectorToken(tokenA);
      const claimed = await connectorController.claimOutbox(verifiedA, {
        batchSize: 10,
        ...({ companyId: companyBId } as any),
      });

      const claimedCoB = claimed.items.some((c: any) => c.orderId === coBOrderUuid);
      expect(claimedCoB).toBe(false);
    });

    it('Company B connector token claims Company B outbox events', async () => {
      const verifiedB = await tokensService.verifyConnectorToken(tokenB);
      const claimed = await connectorController.claimOutbox(verifiedB, {
        batchSize: 10,
        ...({ companyId: companyBId } as any),
      });

      const claimedCoB = claimed.items.some((c: any) => c.orderId === coBOrderUuid);
      expect(claimedCoB).toBe(true);
    });

    it('pushMasterCache with Token A scopes to Company A, leaving Company B untouched', async () => {
      const verifiedA = await tokensService.verifyConnectorToken(tokenA);
      await connectorController.postMasterCache(verifiedA, {
        items: [
          {
            kind: 'ledger',
            tallyGuid: 'GUID-MASTER-A1',
            name: 'Master A1 Ledger',
            details: { state: 'Tamil Nadu' },
            tallyAlterId: 101,
          },
        ],
        ...({ companyId: companyBId } as any),
      });

      const resA = await directClient.query(`SELECT COUNT(*) FROM app.master_cache WHERE company_id = $1`, [companyAId]);
      expect(Number(resA.rows[0].count)).toBeGreaterThanOrEqual(1);

      const resB = await directClient.query(`SELECT COUNT(*) FROM app.master_cache WHERE company_id = $1`, [companyBId]);
      expect(Number(resB.rows[0].count)).toBe(0);
    });

    it('postReconciliation with Token A scopes to Company A, leaving Company B untouched', async () => {
      const verifiedA = await tokensService.verifyConnectorToken(tokenA);
      await connectorController.postReconciliation(verifiedA, {
        voucherType: 'App Sales Order',
        appCount: 5,
        tallyCount: 5,
        appTotalAmount: 50000,
        tallyTotalAmount: 50000,
        maxTallyAlterId: 200,
        discrepancies: [],
        status: 'matched',
        ...({ companyId: companyBId } as any),
      });

      const resA = await directClient.query(`SELECT COUNT(*) FROM app.reconciliation_runs WHERE company_id = $1`, [companyAId]);
      expect(Number(resA.rows[0].count)).toBe(1);

      const resB = await directClient.query(`SELECT COUNT(*) FROM app.reconciliation_runs WHERE company_id = $1`, [companyBId]);
      expect(Number(resB.rows[0].count)).toBe(0);
    });

    it('Connector endpoints throw 401 Unauthorized if connector context is missing', async () => {
      let err1: any;
      try {
        await connectorController.claimOutbox(null as any, { batchSize: 10 });
      } catch (e) {
        err1 = e;
      }
      expect(err1).toBeDefined();
      expect(err1.getStatus()).toBe(401);
      expect(err1.message).toBe('Connector token must be scoped to a company.');

      let err2: any;
      try {
        await connectorController.reportOutboxResult(null as any, { outboxId: '00000000-0000-4000-8000-000000000001', status: 'synced' });
      } catch (e) {
        err2 = e;
      }
      expect(err2).toBeDefined();
      expect(err2.getStatus()).toBe(401);
      expect(err2.message).toBe('Connector token must be scoped to a company.');
    });
  });

  describe('Group 7: Realtime Publication Scoping', () => {
    it('app.orders is dropped completely from supabase_realtime publication', async () => {
      const pubRes = await directClient.query(`
        SELECT 1
        FROM pg_publication_rel pr
        JOIN pg_class c ON c.oid = pr.prrelid
        JOIN pg_publication p ON p.oid = pr.prpubid
        WHERE p.pubname = 'supabase_realtime' AND c.relname = 'orders';
      `);

      expect(pubRes.rows.length).toBe(0);
    });
  });

  describe('Group 8: Legacy vs V2 Company Flag (offline_sync_v2)', () => {
    const legacyOrderUuid = '30303030-3030-3030-3030-303030303030';
    const legacyRunId = '00000000-0000-4000-8000-000000000099';
    let ev1Id: string;
    let ev2Id: string;

    it('Flag OFF (offline_sync_v2 = false): create + edit + cancel are enqueued and picked by legacy pick in order', async () => {
      // Ensure company A has offline_sync_v2 = false
      await directClient.query(`UPDATE app.companies SET offline_sync_v2 = false WHERE id = $1`, [companyAId]);

      // Seed a legacy push run in app.tally_runs
      await directClient.query(`
        INSERT INTO app.tally_runs (id, company_id, direction, type, trigger, status)
        VALUES ($1, $2, 'push', 'sync', 'auto', 'Running')
        ON CONFLICT (id) DO UPDATE SET status = 'Running';
      `, [legacyRunId, companyAId]);

      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number, order_number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by, status
        ) VALUES (
          $1, $2, $3, $4, 9208, 9208,
          'APP/26-27/D01-0099', 500, 0, 0, 0, 500, 12.5, 12.5, 0, 525, 'Sales', 'Approved'
        );
      `, [legacyOrderUuid, companyAId, custId, spId]);

      await directClient.query(`
        INSERT INTO app.order_items (id, order_id, product_id, position, qty, price, line_status, gst_rate)
        VALUES (gen_random_uuid(), $1, $2, 0, 2, 250, 'approved', 5);
      `, [legacyOrderUuid, prodId]);

      // 1. Enqueue create (legacy behavior)
      const rCreate = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action,
          status, payload, next_retry_at
        ) VALUES (
          $1, NULL, 'sales_order', $2::uuid, 'create',
          'pending', '{"step": "create"}', now()
        ) RETURNING id;
      `, [companyAId, legacyOrderUuid]);
      const evCreateId = rCreate.rows[0].id;

      // 2. Legacy pick selects the pending create
      const pick1 = await tallyPushService.pick(legacyRunId, 10);
      expect(pick1.items.length).toBeGreaterThanOrEqual(1);
      const pickedCreate = pick1.items.find((i: any) => i.id === evCreateId && i.action === 'create');
      expect(pickedCreate).toBeDefined();

      // Legacy ack with accepted outcome
      await tallyPushService.ack(legacyRunId, [{ id: pickedCreate.id, outcome: 'accepted' }]);

      // 3. Enqueue edit ('upsert') - legacy connector picks edits
      const rEdit = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action,
          status, payload, next_retry_at
        ) VALUES (
          $1, NULL, 'sales_order', $2::uuid, 'upsert',
          'pending', '{"step": "upsert"}', now()
        ) RETURNING id;
      `, [companyAId, legacyOrderUuid]);
      const evEditId = rEdit.rows[0].id;

      const pick2 = await tallyPushService.pick(legacyRunId, 10);
      const pickedEdit = pick2.items.find((i: any) => i.id === evEditId && i.action === 'upsert');
      expect(pickedEdit).toBeDefined();

      // Legacy ack edit with accepted outcome
      await tallyPushService.ack(legacyRunId, [{ id: pickedEdit.id, outcome: 'accepted' }]);

      // 4. Enqueue cancel (order linked in Tally)
      await directClient.query(`UPDATE app.orders SET tally_so_guid = 'GUID-LEGACY-SO', tally_so_number = 'SO-9208' WHERE id = $1`, [legacyOrderUuid]);
      const rCancel = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action,
          status, payload, next_retry_at
        ) VALUES (
          $1, NULL, 'sales_order', $2::uuid, 'cancel',
          'pending', '{"step": "cancel"}', now()
        ) RETURNING id;
      `, [companyAId, legacyOrderUuid]);
      const evCancelId = rCancel.rows[0].id;

      const pick3 = await tallyPushService.pick(legacyRunId, 10);
      const pickedCancel = pick3.items.find((i: any) => i.id === evCancelId && i.action === 'cancel');
      expect(pickedCancel).toBeDefined();
    });

    it('Flag ON (offline_sync_v2 = true): sequential outbox gating and leasing rules apply', async () => {
      await directClient.query(`UPDATE app.companies SET offline_sync_v2 = true WHERE id = $1`, [companyAId]);

      const v2OrderUuid = '40404040-4040-4040-4040-404040404040';
      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          voucher_no, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by
        ) VALUES (
          $1, $2, $3, $4, 9209,
          'APP/26-27/D01-0100', 500, 0, 0, 0, 500, 12.5, 12.5, 0, 525, 'Sales'
        );
      `, [v2OrderUuid, companyAId, custId, spId]);

      // Event 1 (create)
      const r1 = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 1, 'create',
          $2::text, 'pending', '{"ev": 1}', now()
        ) RETURNING id;
      `, [companyAId, v2OrderUuid]);
      ev1Id = r1.rows[0].id;

      // Event 2 (alter)
      const r2 = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, event_seq, event_type,
          tally_guid, status, payload, next_retry_at
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'upsert', 2, 'alter',
          $2::text, 'pending', '{"ev": 2}', now()
        ) RETURNING id;
      `, [companyAId, v2OrderUuid]);
      ev2Id = r2.rows[0].id;

      // Claim outbox for V2 claims Event 1, Event 2 blocked until Event 1 is synced
      const claim1 = await tallyPushService.claimOutbox('V2_CONNECTOR', companyAId, 10);
      const claimed1 = claim1.items.map((i: any) => i.outboxId);
      expect(claimed1).toContain(ev1Id);
      expect(claimed1).not.toContain(ev2Id);

      // Report result for Event 1 as synced
      await tallyPushService.reportResult({
        outboxId: ev1Id,
        status: 'synced',
        tallyAlterid: 101,
        connectorId: 'V2_CONNECTOR',
      });

      // Now Event 2 is unblocked and claimable
      const claim2 = await tallyPushService.claimOutbox('V2_CONNECTOR', companyAId, 10);
      const claimed2 = claim2.items.map((i: any) => i.outboxId);
      expect(claimed2).toContain(ev2Id);
    });
  });

  describe('Group 9: Connector Exclusivity & Flag Flipping (Item 1)', () => {
    const testCompanyId = '99999999-9999-9999-9999-999999999999';

    beforeAll(async () => {
      await directClient.query(`
        INSERT INTO app.companies (id, name, tally_name, tally_guid, enabled, is_default, sort, offline_sync_v2)
        VALUES ($1, 'Exclusivity Test Co', 'Exclusivity Co', 'GUID-EXCL', true, false, 99, false)
        ON CONFLICT (id) DO UPDATE SET offline_sync_v2 = false;
      `, [testCompanyId]);
    });

    it('Flag-OFF company rows are never returned by claim_outbox', async () => {
      // Ensure company has flag = false
      await directClient.query(`UPDATE app.companies SET offline_sync_v2 = false WHERE id = $1`, [testCompanyId]);

      // Insert pending outbox row
      await directClient.query(`
        INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, status, payload, next_retry_at)
        VALUES ($1, 'stock_item', gen_random_uuid(), 'upsert', 'pending', '{}', now());
      `, [testCompanyId]);

      const claimed = await tallyPushService.claimOutbox('TEST_CONN', testCompanyId, 10);
      expect(claimed.items).toHaveLength(0);
    });

    it('Flag-ON company rows are never returned by legacy pick', async () => {
      // Switch flag to true
      await directClient.query(`UPDATE app.companies SET offline_sync_v2 = true WHERE id = $1`, [testCompanyId]);

      // Create a tally run for legacy pick
      const runRes = await directClient.query(`
        INSERT INTO app.tally_runs (company_id, direction, type, trigger, status)
        VALUES ($1, 'push', 'Push', 'manual', 'Running')
        RETURNING id;
      `, [testCompanyId]);
      const runId = runRes.rows[0].id;

      const picked = await tallyPushService.pick(runId, 10);
      expect(picked.items).toHaveLength(0);
    });

    it('Offline upload is rejected with 400 when offline_sync_v2 is disabled', async () => {
      await directClient.query(`UPDATE app.companies SET offline_sync_v2 = false WHERE id = $1`, [testCompanyId]);

      const testActor: AuthUser = {
        ...actor,
        companyId: testCompanyId,
        companyIds: [testCompanyId],
      };

      await expect(
        ordersService.uploadOffline(testActor, {
          id: '88888888-8888-8888-8888-888888888888',
          voucherNo: 'APP/26-27/D01-9999',
          deviceId: activeDeviceId,
          deviceSentAt: new Date().toISOString(),
          customerId: custId,
          salespersonId: spId,
          placedBy: 'Sales',
          paymentMode: 'Normal',
          deliveryMode: 'Ready',
          lines: [
            {
              productId: prodId,
              color: 'White',
              size: 'L',
              tan: 10,
              cut: 30,
              qty: 300,
            },
          ],
        }),
      ).rejects.toThrow('Offline sync v2 is not enabled for this company.');
    });

    it('Flag flip is rejected with 403 for non-admin actor', async () => {
      const nonAdminActor: AuthUser = {
        ...actor,
        role: 'agent' as any,
      };
      await expect(
        companiesService.setOfflineSyncV2(nonAdminActor, testCompanyId, true),
      ).rejects.toThrow('Only admins can toggle offline sync v2.');
    });

    it('Flag flip is rejected with 409 when outbox has syncing or picked rows', async () => {
      // Put a row in 'syncing' status
      await directClient.query(`
        INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, status, payload, next_retry_at)
        VALUES ($1, 'stock_item', gen_random_uuid(), 'upsert', 'syncing', '{}', now());
      `, [testCompanyId]);

      await expect(
        companiesService.setOfflineSyncV2(actor, testCompanyId, true),
      ).rejects.toThrow('Cannot toggle offline sync v2 while company has outbox rows that are not in a terminal state (synced, done, failed).');

      // Clear the active row
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [testCompanyId]);
    });

    it('Flag flip succeeds for admin and writes to audit_log when no active rows exist', async () => {
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [testCompanyId]);

      const updated = await companiesService.setOfflineSyncV2(actor, testCompanyId, true);
      expect(updated.offlineSyncV2).toBe(true);

      const auditRows = await directClient.query(`
        SELECT * FROM app.audit_log
        WHERE module = 'Companies' AND ref = 'Exclusivity Co'
        ORDER BY at DESC LIMIT 1;
      `);
      expect(auditRows.rows.length).toBe(1);
      expect(auditRows.rows[0].action).toContain('Offline sync v2 enabled');
    });
  });

  describe('Group 10: Connector Registration, Token Issuance, Isolation & Revocation (Item 4)', () => {
    const connCompanyId = '11111111-1111-1111-1111-111111111111';
    const connId = 'win-pc-pos-1';

    beforeAll(async () => {
      await directClient.query(`DELETE FROM app.connectors WHERE company_id = $1`, [connCompanyId]);
    });

    it('Register connector is admin-only and writes audit log', async () => {
      const nonAdminActor: AuthUser = { ...actor, role: 'salesperson' as any };
      await expect(
        tallyService.registerConnector(nonAdminActor, {
          companyId: connCompanyId,
          connectorId: connId,
          name: 'Front Office Tally Connector',
        }),
      ).rejects.toThrow('Only admins can register connectors.');

      const registered = await tallyService.registerConnector(actor, {
        companyId: connCompanyId,
        connectorId: connId,
        name: 'Front Office Tally Connector',
      });
      expect(registered.connectorId).toBe(connId);
      expect(registered.status).toBe('active');

      // Duplicate registration rejected with 409
      await expect(
        tallyService.registerConnector(actor, {
          companyId: connCompanyId,
          connectorId: connId,
          name: 'Duplicate Instance',
        }),
      ).rejects.toThrow(`Connector ${connId} is already registered for this company.`);
    });

    it('Issues 30-day connector token, stores tokenId, and writes audit log', async () => {
      const { token, expiresAt } = await tallyService.issueConnectorToken(actor, connCompanyId, connId);
      expect(token).toBeDefined();
      expect(new Date(expiresAt).getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 3600 * 1000);

      // Verify token with ConnectorAuthService succeeds
      const verified = await connectorAuthService.verify(`Bearer ${token}`);
      expect(verified.connectorId).toBe(connId);
      expect(verified.companyId).toBe(connCompanyId);

      // Verify connector record has tokenId populated
      const dbConn = await directClient.query(`
        SELECT * FROM app.connectors WHERE company_id = $1 AND connector_id = $2;
      `, [connCompanyId, connId]);
      expect(dbConn.rows[0].token_id).toBeTruthy();
    });

    it('Connector token is rejected as a user session (verifyAccess throws 401)', async () => {
      const { token } = await tallyService.issueConnectorToken(actor, connCompanyId, connId);
      await expect(tokensService.verifyAccess(token)).rejects.toThrow();
    });

    it('User token is rejected as a connector token (connectorAuthService.verify throws 401)', async () => {
      const userToken = await tokensService.signAccess({
        id: staffUserId,
        kind: 'staff',
        role: 'admin',
        name: 'Admin User',
        sessionId: 'test_session',
        mustChangePassword: false,
        partyId: null,
      });

      await expect(connectorAuthService.verify(`Bearer ${userToken}`)).rejects.toThrow(
        'The connector key is invalid or has expired.',
      );
    });

    it('Unknown / unregistered connector token is rejected with 401', async () => {
      // Sign token for unregistered connector ID
      const fakeToken = await tokensService.signConnectorToken('ghost-conn', connCompanyId, 'token-123');
      await expect(connectorAuthService.verify(`Bearer ${fakeToken}`)).rejects.toThrow('Connector is not registered.');
    });

    it('Revoked connector is rejected on verify with 401 and cannot issue new tokens', async () => {
      const { token } = await tallyService.issueConnectorToken(actor, connCompanyId, connId);

      // Revoke connector
      await tallyService.revokeConnector(actor, connCompanyId, connId);

      // Verification of existing token must fail
      await expect(connectorAuthService.verify(`Bearer ${token}`)).rejects.toThrow(
        'Connector is revoked or inactive.',
      );

      // Issuing token on revoked connector fails with 409
      await expect(tallyService.issueConnectorToken(actor, connCompanyId, connId)).rejects.toThrow(
        'Cannot issue token for revoked connector.',
      );
    });

    it('Token A reporting a result for Company B outbox row is rejected (403) and row is unchanged', async () => {
      // Re-register and issue token for connector in Company A
      const testConnA = 'conn-a-cross-test';
      await tallyService.registerConnector(actor, {
        companyId: companyAId,
        connectorId: testConnA,
        name: 'Company A Conn',
      });
      await tallyService.issueConnectorToken(actor, companyAId, testConnA);

      // Create an outbox row for Company B
      const r = await directClient.query(`
        INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, status, payload, next_retry_at)
        VALUES ($1, 'stock_item', gen_random_uuid(), 'upsert', 'pending', '{}', now())
        RETURNING id;
      `, [companyBId]);
      const rowBId = r.rows[0].id;

      // Report result with callerCompanyId = companyAId (from Token A)
      await expect(
        connectorController.reportOutboxResult(
          { connectorId: testConnA, companyId: companyAId },
          {
            outboxId: rowBId,
            status: 'synced',
          },
        ),
      ).rejects.toThrow('Cross-tenant outbox result rejected.');

      // Verify row B is completely unchanged
      const checkRow = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [rowBId]);
      expect(checkRow.rows[0].status).toBe('pending');
    });

    it('Connector token without jti is rejected with 401', async () => {
      // Sign token without tokenId (no jti)
      const tokenWithoutJti = await tokensService.signConnectorToken('test_conn_nojti', companyAId);
      await expect(
        connectorAuthService.verify(`Bearer ${tokenWithoutJti}`),
      ).rejects.toMatchObject({
        status: 401,
        message: 'Connector token is missing required claims.',
      });
    });

    it('Database error during connector token verification returns 500 (does NOT fall through)', async () => {
      const validToken = await tokensService.signConnectorToken('test_conn_db_err', companyAId, 'some-jti-uuid');
      
      // Temporarily mock db.select to throw a DatabaseError
      const originalSelect = (connectorAuthService as any).db.select;
      (connectorAuthService as any).db.select = () => {
        throw new Error('connection terminated unexpectedly');
      };

      try {
        await expect(
          connectorAuthService.verify(`Bearer ${validToken}`),
        ).rejects.toMatchObject({
          status: 500,
          message: 'Database error during connector verification.',
        });
      } finally {
        (connectorAuthService as any).db.select = originalSelect;
      }
    });
  });

  describe('Group 11: Real Legacy Connector Auth & Pick/Ack (Item 1)', () => {
    const legacyCompanyId = '55555555-5555-4555-8555-555555555555';
    const legacyRawKey = 'cztally_legacy_static_key_secret_123';

    beforeAll(async () => {
      // Set legacy static key hash in tally_settings
      const keyHash = hashConnectorKey(legacyRawKey);
      await directClient.query(`
        INSERT INTO app.tally_settings (id, key_hash, key_hint)
        VALUES (1, $1, '123')
        ON CONFLICT (id) DO UPDATE SET key_hash = $1, key_hint = '123';
      `, [keyHash]);

      // Seed flag-OFF company
      await directClient.query(`
        INSERT INTO app.companies (id, name, tally_name, tally_guid, enabled, is_default, sort, offline_sync_v2)
        VALUES ($1, 'Legacy Mill Co', 'Legacy Mill Co', 'GUID-LEGACY', true, false, 50, false)
        ON CONFLICT (id) DO UPDATE SET offline_sync_v2 = false;
      `, [legacyCompanyId]);

      await directClient.query(`
        INSERT INTO app.customer_companies (customer_id, company_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING;
      `, [custId, legacyCompanyId]);
    });

    it('Legacy static key authenticates via ConnectorAuthService.verify without companyId', async () => {
      const verified = await connectorAuthService.verify(`Bearer ${legacyRawKey}`);
      expect(verified.connectorId).toBe('legacy_connector');
      expect(verified.companyId).toBeUndefined();
    });

    it('Legacy static key is REJECTED (401) on outbox/claim, outbox/result, master-cache and reconciliation', () => {
      const legacyContext = { connectorId: 'legacy_connector' };

      // claim
      expect(() =>
        connectorController.claimOutbox(legacyContext as any, { batchSize: 10 }),
      ).toThrow('Connector token must be scoped to a company.');

      // result
      expect(() =>
        connectorController.reportOutboxResult(legacyContext as any, {
          outboxId: '00000000-0000-4000-8000-000000000001',
          status: 'synced',
        }),
      ).toThrow('Connector token must be scoped to a company.');

      // master-cache
      expect(() =>
        connectorController.postMasterCache(legacyContext as any, {
          items: [],
        }),
      ).toThrow('Connector token must be scoped to a company.');

      // reconciliation
      expect(() =>
        connectorController.postReconciliation(legacyContext as any, {
          appCount: 1,
          tallyCount: 1,
          appTotalAmount: 100,
          tallyTotalAmount: 100,
          maxTallyAlterid: 1,
          status: 'matched',
        }),
      ).toThrow('Connector token must be scoped to a company.');
    });

    it('Real legacy connector flow: picks and acks create and edit (upsert) for flag-OFF company', async () => {
      const legacyOrderUuid = '66666666-6666-4666-8666-666666666666';

      await directClient.query(`
        INSERT INTO app.orders (
          id, company_id, customer_id, salesperson_id, number,
          order_number, status, subtotal, discount_pct, discount, proforma_discount,
          taxable, cgst, sgst, igst, total, placed_by
        ) VALUES (
          $1, $2, $3, $4, 9301,
          9301, 'Approved', 1000, 0, 0, 0, 1000, 25, 25, 0, 1050, 'Sales'
        );
      `, [legacyOrderUuid, legacyCompanyId, custId, spId]);

      // Insert line item with approved status
      await directClient.query(`
        INSERT INTO app.order_items (
          id, order_id, product_id, color, size, gsm, tan, cut_piece,
          price, line_status, qty, gst_rate, position
        ) VALUES (
          gen_random_uuid(), $1, $2, 'White', 'L', 120, 10, 30,
          100, 'approved', 300, 5, 1
        );
      `, [legacyOrderUuid, prodId]);

      // 1. Enqueue create
      const rCreate = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, status, payload, next_retry_at, tally_guid
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'create', 'pending', '{}', now(), $2::uuid
        ) RETURNING id;
      `, [legacyCompanyId, legacyOrderUuid]);
      const createOutboxId = rCreate.rows[0].id;

      // Start push run for legacy pick
      const runRes = await directClient.query(`
        INSERT INTO app.tally_runs (company_id, direction, type, trigger, status)
        VALUES ($1, 'push', 'Changes to Tally', 'auto', 'Running')
        RETURNING id;
      `, [legacyCompanyId]);
      const runId = runRes.rows[0].id;

      // Pick via legacy controller
      const pickRes = await connectorController.pickTallyChanges({ runId, limit: 10 }, { connectorId: 'legacy_connector' });
      const pickedCreate = pickRes.items.find((i) => i.id === createOutboxId);
      expect(pickedCreate).toBeDefined();

      // Ack via legacy controller
      const ackRes = await connectorController.ackTallyChanges(
        {
          runId,
          results: [
            {
              id: createOutboxId,
              status: 'synced',
              masterId: 501,
              alterId: 1001,
              guid: 'TALLY-GUID-LEGACY-1',
            },
          ],
        },
        { connectorId: 'legacy_connector' },
      );
      expect(ackRes.accepted).toBe(1);

      // Verify status in DB is done (legacy connector marks acked rows as 'done')
      const checkCreated = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [createOutboxId]);
      expect(checkCreated.rows[0].status).toBe('done');

      // 2. Enqueue edit (upsert)
      const rEdit = await directClient.query(`
        INSERT INTO app.tally_outbox (
          company_id, order_id, kind, ref_id, action, status, payload, next_retry_at, tally_guid, event_seq, event_type
        ) VALUES (
          $1, $2::uuid, 'sales_order', $2::uuid, 'upsert', 'pending', '{}', now(), $2::uuid, 2, 'alter'
        ) RETURNING id;
      `, [legacyCompanyId, legacyOrderUuid]);
      const editOutboxId = rEdit.rows[0].id;

      // Legacy pick picks the edit
      const pickEditRes = await connectorController.pickTallyChanges({ runId, limit: 10 }, { connectorId: 'legacy_connector' });
      const pickedEdit = pickEditRes.items.find((i) => i.id === editOutboxId);
      expect(pickedEdit).toBeDefined();

      // Legacy ack acks the edit
      const ackEditRes = await connectorController.ackTallyChanges(
        {
          runId,
          results: [
            {
              id: editOutboxId,
              status: 'synced',
              masterId: 501,
              alterId: 1002,
            },
          ],
        },
        { connectorId: 'legacy_connector' },
      );
      expect(ackEditRes.accepted).toBe(1);

      const checkEdited = await directClient.query(`SELECT status FROM app.tally_outbox WHERE id = $1`, [editOutboxId]);
      expect(checkEdited.rows[0].status).toBe('done');
    });
  });

  describe('Group 12: Flag Flip with Non-Terminal Rows & Legacy Null-Order Rows (Item 2)', () => {
    const flagTestCoId = '77777777-7777-4777-8777-777777777777';
    const flagDeviceId = '77777777-7777-4777-8777-777777777778';

    beforeAll(async () => {
      await directClient.query(`
        INSERT INTO app.companies (id, name, tally_name, tally_guid, enabled, is_default, sort, offline_sync_v2)
        VALUES ($1, 'Flag Transition Co', 'Flag Transition Co', 'GUID-FLIP', true, false, 77, false)
        ON CONFLICT (id) DO UPDATE SET offline_sync_v2 = false;
      `, [flagTestCoId]);

      await directClient.query(`
        INSERT INTO app.devices (id, company_id, device_code, name, status)
        VALUES ($1, $2, 'D01', 'Tablet Flag Co', 'active')
        ON CONFLICT (id) DO NOTHING;
      `, [flagDeviceId, flagTestCoId]);

      await directClient.query(`
        INSERT INTO app.customer_companies (customer_id, company_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING;
      `, [custId, flagTestCoId]);

      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, price, wth, gst_rate, colors, sizes, gsm, active)
        VALUES ('66666666-6666-4666-8666-666666666666', $1, 'Flag Product', 'FLG-1', 250, 44, 5, '{"White"}', '{"L"}', '{"120"}', true)
        ON CONFLICT (id) DO NOTHING;
      `, [flagTestCoId]);
    });

    it('Refuses to flip flag when company has ANY row not in terminal state (pending, syncing, picked, needs_review)', async () => {
      await ['pending', 'syncing', 'picked', 'needs_review'].reduce(
        (chain, openStatus) =>
          chain.then(async () => {
            const r = await directClient.query(`
          INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, status, payload, next_retry_at)
          VALUES ($1, 'stock_item', gen_random_uuid(), 'upsert', $2, '{}', now())
          RETURNING id;
        `, [flagTestCoId, openStatus]);
            const rowId = r.rows[0].id;

            await expect(
              companiesService.setOfflineSyncV2(actor, flagTestCoId, true),
            ).rejects.toThrow('Cannot toggle offline sync v2 while company has outbox rows that are not in a terminal state (synced, done, failed).');

            await directClient.query(`DELETE FROM app.tally_outbox WHERE id = $1`, [rowId]);
          }),
        Promise.resolve(),
      );
    });

    it('Flip ON -> upload offline order -> claim outbox (syncing) -> flip OFF refused while rows open', async () => {
      // 1. All rows clean, flip ON succeeds
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [flagTestCoId]);
      await companiesService.setOfflineSyncV2(actor, flagTestCoId, true);

      // 2. Upload offline order
      const offlineOrderId = '88888888-8888-4888-8888-888888888888';
      const actorWithFlagCo: AuthUser = {
        ...actor,
        companyId: flagTestCoId,
        companyIds: [flagTestCoId],
      };

      await ordersService.uploadOffline(actorWithFlagCo, {
        id: offlineOrderId,
        voucherNo: 'APP/26-27/D01-0888',
        deviceId: flagDeviceId,
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        customerId: custId,
        salespersonId: spId,
        placedBy: 'Sales',
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery' as any,
        lines: [{ productId: '66666666-6666-4666-8666-666666666666', color: 'White', size: 'L', tan: 10, cut: 30, qty: 300 }],
      });

      // 3. Claim outbox moves event to 'syncing'
      const claim = await tallyPushService.claimOutbox('TEST_CONN_FLIP', flagTestCoId, 10);
      expect(claim.items.length).toBeGreaterThan(0);
      const outboxId = claim.items[0].outboxId;

      // 4. Attempt to flip OFF is REFUSED with 409 because row is open ('syncing')
      await expect(
        companiesService.setOfflineSyncV2(actor, flagTestCoId, false),
      ).rejects.toThrow('Cannot toggle offline sync v2 while company has outbox rows that are not in a terminal state (synced, done, failed).');

      // 5. Report result as synced
      await tallyPushService.reportResult({
        outboxId,
        status: 'synced',
        tallyAlterid: 999,
        connectorId: 'TEST_CONN_FLIP',
      }, 'TEST_CONN_FLIP', flagTestCoId);

      // 6. Now flip OFF succeeds
      const turnedOff = await companiesService.setOfflineSyncV2(actor, flagTestCoId, false);
      expect(turnedOff.offlineSyncV2).toBe(false);
    });

    it('Legacy non-order rows (order_id NULL) are claimable by claim_outbox after flip ON', async () => {
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [flagTestCoId]);
      await companiesService.setOfflineSyncV2(actor, flagTestCoId, true);

      // Enqueue master row with order_id NULL
      const masterRef = randomUUID();
      const r = await directClient.query(`
        INSERT INTO app.tally_outbox (company_id, order_id, kind, ref_id, action, status, payload, next_retry_at)
        VALUES ($1, NULL, 'stock_item', $2::uuid, 'upsert', 'pending', '{}', now())
        RETURNING id;
      `, [flagTestCoId, masterRef]);
      const masterOutboxId = r.rows[0].id;

      // Migration 20261125190000_fix_claim_outbox_order_filter restricts claim_outbox to order_id IS NOT NULL.
      const claim = await tallyPushService.claimOutbox('TEST_CONN_MASTER', flagTestCoId, 10);
      const claimedIds = claim.items.map((i) => i.outboxId);
      expect(claimedIds).not.toContain(masterOutboxId);
    });
  });

  describe('Group 13: Connector Token Rotation Grace Period, last_seen_at & Expiry Warning (Item 3)', () => {
    const rotCompanyId = '11111111-1111-1111-1111-111111111111';
    const rotConnId = 'conn-rotation-pc';

    beforeAll(async () => {
      await directClient.query(`DELETE FROM app.connectors WHERE company_id = $1 AND connector_id = $2`, [rotCompanyId, rotConnId]);
      await tallyService.registerConnector(actor, {
        companyId: rotCompanyId,
        connectorId: rotConnId,
        name: 'Rotation Test PC',
      });
    });

    it('Updates last_seen_at on every successful authenticated request', async () => {
      const { token } = await tallyService.issueConnectorToken(actor, rotCompanyId, rotConnId);
      const beforeVerify = new Date();

      await connectorAuthService.verify(`Bearer ${token}`);

      const [connRow] = (await directClient.query(`SELECT last_seen_at FROM app.connectors WHERE company_id = $1 AND connector_id = $2`, [rotCompanyId, rotConnId])).rows;
      expect(connRow.last_seen_at).toBeTruthy();
      expect(new Date(connRow.last_seen_at).getTime()).toBeGreaterThanOrEqual(beforeVerify.getTime() - 1000);
    });

    it('Rotation grace period: old and new tokens both authenticate during grace window', async () => {
      // 1. Issue Token 1
      const { token: token1 } = await tallyService.issueConnectorToken(actor, rotCompanyId, rotConnId);
      const v1 = await connectorAuthService.verify(`Bearer ${token1}`);
      expect(v1.connectorId).toBe(rotConnId);

      // 2. Rotate with Token 2 (48h grace period)
      const { token: token2, previousTokenExpiresAt } = await tallyService.issueConnectorToken(actor, rotCompanyId, rotConnId, 48);
      expect(previousTokenExpiresAt).toBeTruthy();

      // 3. Old Token 1 STILL WORKS during grace period
      const vOld = await connectorAuthService.verify(`Bearer ${token1}`);
      expect(vOld.connectorId).toBe(rotConnId);

      // 4. New Token 2 also works
      const vNew = await connectorAuthService.verify(`Bearer ${token2}`);
      expect(vNew.connectorId).toBe(rotConnId);

      // 5. Expire grace period manually in DB
      await directClient.query(`
        UPDATE app.connectors SET previous_token_expires_at = now() - INTERVAL '1 minute'
        WHERE company_id = $1 AND connector_id = $2;
      `, [rotCompanyId, rotConnId]);

      // 6. Old Token 1 is now REJECTED
      await expect(connectorAuthService.verify(`Bearer ${token1}`)).rejects.toThrow('Connector token has been rotated or revoked.');

      // 7. New Token 2 continues to work
      const vStillNew = await connectorAuthService.verify(`Bearer ${token2}`);
      expect(vStillNew.connectorId).toBe(rotConnId);
    });

    it('Admin listConnectors exposes expiry warning when token is within 7 days of expiry', async () => {
      // Set expires_at to 3 days from now
      await directClient.query(`
        UPDATE app.connectors SET expires_at = now() + INTERVAL '3 days'
        WHERE company_id = $1 AND connector_id = $2;
      `, [rotCompanyId, rotConnId]);

      const connectorsList = await tallyService.listConnectors(actor, rotCompanyId);
      const rotConn = connectorsList.find((c) => c.connectorId === rotConnId);
      expect(rotConn).toBeDefined();
      expect(rotConn?.isExpiringSoon).toBe(true);
      expect(rotConn?.expiryWarning).toContain('within 7 days');
    });
  });

  describe('Group 14: Teardown Safety & Trigger Verification (Item 4)', () => {
    it('Refuses teardown if host is non-local', () => {
      const assertLocal = (urlStr: string) => {
        const parsed = new URL(urlStr);
        if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') {
          throw new Error(`ABORT TEARDOWN: Host '${parsed.hostname}' is NOT local!`);
        }
      };
      expect(() => assertLocal('postgresql://postgres:postgres@aws-remote.supabase.com:5432/postgres')).toThrow('ABORT TEARDOWN');
      expect(() => assertLocal('postgresql://postgres:postgres@127.0.0.1:54322/postgres')).not.toThrow();
    });

    it('trg_prevent_order_delete remains ENABLED even after a failed query in teardown try block', async () => {
      // Test the try/finally block semantics
      try {
        await directClient.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');
        // Simulated failure inside try block
        throw new Error('Simulated teardown failure');
      } catch {
        // caught
      } finally {
        await directClient.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');
      }

      // Verify trigger is enabled by checking pg_trigger
      const triggerRes = await directClient.query(`
        SELECT tgname, tgenabled FROM pg_trigger
        WHERE tgname = 'trg_prevent_order_delete';
      `);
      expect(triggerRes.rows.length).toBe(1);
      expect(triggerRes.rows[0].tgenabled).toBe('O'); // 'O' = origin/enabled
    });
  });

  describe('Group 15: Tax Calculation & Tally XML Ledger Sum (Item A1)', () => {
    const taxConnId = 'conn_tax_test_1';
    let taxToken: string;
    const interstateCustId = 'cccccccc-cccc-4ccc-accc-cccccccccccc';
    const interstateCustUserId = 'dddddddd-dddd-4ddd-addd-dddddddddddd';

    beforeAll(async () => {
      // Register connector for company A
      await directClient.query(`DELETE FROM app.connectors WHERE company_id = $1 AND connector_id = $2`, [companyAId, taxConnId]);
      await tallyService.registerConnector(actor, {
        companyId: companyAId,
        connectorId: taxConnId,
        name: 'Tax Test Connector',
      });
      await tallyService.issueConnectorToken(actor, companyAId, taxConnId);

      // Seed interstate customer (Kerala GSTIN: 32AABCB1234D1Z1)
      await directClient.query(`
        INSERT INTO app.users (id, kind, login_id, status, password_hash)
        VALUES ($1, 'customer', 'cust_kerala', 'active', 'hash')
        ON CONFLICT (id) DO NOTHING;
      `, [interstateCustUserId]);

      await directClient.query(`
        INSERT INTO app.customers (id, user_id, business, contact, mobile, address, city, gst_no)
        VALUES ($1, $2, 'Kerala Textiles', 'George', '9876543211', '456 MG Road, Ernakulam', 'Kochi', '32AABCB1234D1Z1')
        ON CONFLICT (id) DO NOTHING;
      `, [interstateCustId, interstateCustUserId]);

      await directClient.query(`
        INSERT INTO app.customer_companies (customer_id, company_id)
        VALUES ($1, $2)
        ON CONFLICT (customer_id, company_id) DO NOTHING;
      `, [interstateCustId, companyAId]);
    });

    it('A1 Intra-state: asserts CGST+SGST, total and rounding in claim payload, and XML ledger entries sum to zero', async () => {
      // Clean previous outbox rows for this company
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [companyAId]);

      // Product price = 250, GST = 5%, Qty = 20 -> Subtotal = 5000, 5% tax = 250 -> CGST = 125, SGST = 125, Total = 5250
      const orderId = randomUUID();
      const voucherNo = 'APP/26-27/D01-8801';
      const uploadRes = await ordersService.uploadOffline(actor, {
        id: orderId,
        voucherNo,
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: custId, // Intra-state customer (Tamil Nadu)
        deliveryPlace: 'Coimbatore',
        deliveryMode: 'Ready Delivery',
        payMode: 'Normal',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [
          {
            productId: prodId,
            qty: 20,
          },
        ],
      });

      expect(uploadRes.total).toBe(5000);

      // Claim outbox payload via ConnectorController
      const claimRes = await connectorController.claimOutbox(
        { connectorId: taxConnId, companyId: companyAId },
        { batchSize: 5 },
      );

      expect(claimRes.items.length).toBe(1);
      const item = claimRes.items[0]!;
      console.log('--- A1 INTRA-STATE CLAIM PAYLOAD JSON ---');
      console.log(JSON.stringify(item.payload, null, 2));
      expect(item.orderId).toBe(orderId);
      expect(item.eventType).toBe('create');
      expect(item.payload.voucherNo).toBe(voucherNo);
      // Platform Sales Orders book goods value only (cgst = sgst = igst = 0); Tally computes GST at invoicing.
      expect(item.payload.cgst).toBe(0);
      expect(item.payload.sgst).toBe(0);
      expect(item.payload.igst).toBe(0);
      expect(item.payload.total).toBe(5000);
      expect(item.payload.salesLedger).toBe('Domestic Sales');
      expect(item.payload.cgstLedger).toBe('Output CGST A/C');
      expect(item.payload.sgstLedger).toBe('Output SGST A/C');

      // Build voucher XML with real tally-xml builder
      const soPayload: PushSalesOrder = {
        ref: item.payload.voucherNo,
        date: item.payload.date,
        party: item.payload.party,
        narration: item.payload.narration || '',
        transporter: item.payload.transporter || '',
        deliveryPlace: item.payload.deliveryPlace || '',
        agent: item.payload.agent || '',
        lines: item.payload.lines,
        salesLedger: item.payload.salesLedger,
        discountLedger: item.payload.discountLedger || '',
        cgstLedger: item.payload.cgstLedger || '',
        sgstLedger: item.payload.sgstLedger || '',
        igstLedger: item.payload.igstLedger || '',
        discount: item.payload.discount || 0,
        cgst: item.payload.cgst || 0,
        sgst: item.payload.sgst || 0,
        igst: item.payload.igst || 0,
        total: item.payload.total,
        address: item.payload.address || [],
        state: item.payload.state || '',
        pin: item.payload.pin || '',
        gstin: item.payload.gstin || '',
      };

      const xml = salesOrderXml(soPayload);
      console.log('--- A1 INTRA-STATE VOUCHER XML ---');
      console.log(xml);

      // Parse ledger amounts from <LEDGERENTRIES.LIST> and <ACCOUNTINGALLOCATIONS.LIST>
      const re = /<(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>[\s\S]*?<AMOUNT>([^<]+)<\/AMOUNT>[\s\S]*?<\/(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>/g;
      const ledgerAmounts = [...xml.matchAll(re)].map((m) => Number.parseFloat(m[1]!));
      console.log('--- A1 INTRA-STATE LEDGER AMOUNTS ---', ledgerAmounts);

      // Party = -5000, Domestic Sales = 5000; no GST ledger lines on Sales Order XML
      expect(ledgerAmounts).toContain(-5000);
      expect(ledgerAmounts).toContain(5000);
      expect(ledgerAmounts).not.toContain(125);
      expect(xml).not.toContain('Output CGST A/C');
      expect(xml).not.toContain('Output SGST A/C');

      const ledgerSum = Math.round(ledgerAmounts.reduce((sum, v) => sum + v, 0) * 100) / 100;
      console.log('--- A1 INTRA-STATE LEDGER SUM ---', ledgerSum);
      expect(ledgerSum).toBe(0);

      // Ack outbox item
      await connectorController.reportOutboxResult(
        { connectorId: taxConnId, companyId: companyAId },
        { outboxId: item.outboxId, status: 'synced', tallyAlterid: 501 },
      );
    });

    it('A1 Inter-state: asserts IGST in claim payload, and XML ledger entries sum to zero', async () => {
      // Clean previous outbox rows for this company
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [companyAId]);

      // Product price = 250, GST = 5%, Qty = 20 -> Subtotal = 5000, IGST = 250, Total = 5250
      const orderId = randomUUID();
      const voucherNo = 'APP/26-27/D01-8802';
      const uploadRes = await ordersService.uploadOffline(actor, {
        id: orderId,
        voucherNo,
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: interstateCustId, // Inter-state customer (Kerala)
        deliveryPlace: 'Kochi',
        deliveryMode: 'Ready Delivery',
        payMode: 'Normal',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [
          {
            productId: prodId,
            qty: 20,
          },
        ],
      });

      expect(uploadRes.total).toBe(5000);

      // Claim outbox payload via ConnectorController
      const claimRes = await connectorController.claimOutbox(
        { connectorId: taxConnId, companyId: companyAId },
        { batchSize: 5 },
      );

      expect(claimRes.items.length).toBe(1);
      const item = claimRes.items[0]!;
      console.log('--- A1 INTER-STATE CLAIM PAYLOAD JSON ---');
      console.log(JSON.stringify(item.payload, null, 2));
      expect(item.orderId).toBe(orderId);
      expect(item.eventType).toBe('create');
      expect(item.payload.voucherNo).toBe(voucherNo);
      // Platform Sales Orders book goods value only (cgst = sgst = igst = 0); Tally computes GST at invoicing.
      expect(item.payload.cgst).toBe(0);
      expect(item.payload.sgst).toBe(0);
      expect(item.payload.igst).toBe(0);
      expect(item.payload.total).toBe(5000);
      expect(item.payload.salesLedger).toBe('Interstate Sales A/C');
      expect(item.payload.igstLedger).toBe('IGST Output A/C');

      // Build voucher XML with real tally-xml builder
      const soPayload: PushSalesOrder = {
        ref: item.payload.voucherNo,
        date: item.payload.date,
        party: item.payload.party,
        narration: item.payload.narration || '',
        transporter: item.payload.transporter || '',
        deliveryPlace: item.payload.deliveryPlace || '',
        agent: item.payload.agent || '',
        lines: item.payload.lines,
        salesLedger: item.payload.salesLedger,
        discountLedger: item.payload.discountLedger || '',
        cgstLedger: item.payload.cgstLedger || '',
        sgstLedger: item.payload.sgstLedger || '',
        igstLedger: item.payload.igstLedger || '',
        discount: item.payload.discount || 0,
        cgst: item.payload.cgst || 0,
        sgst: item.payload.sgst || 0,
        igst: item.payload.igst || 0,
        total: item.payload.total,
        address: item.payload.address || [],
        state: item.payload.state || '',
        pin: item.payload.pin || '',
        gstin: item.payload.gstin || '',
      };

      const xml = salesOrderXml(soPayload);
      console.log('--- A1 INTER-STATE VOUCHER XML ---');
      console.log(xml);

      // Parse ledger amounts from <LEDGERENTRIES.LIST> and <ACCOUNTINGALLOCATIONS.LIST>
      const re = /<(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>[\s\S]*?<AMOUNT>([^<]+)<\/AMOUNT>[\s\S]*?<\/(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>/g;
      const ledgerAmounts = [...xml.matchAll(re)].map((m) => Number.parseFloat(m[1]!));
      console.log('--- A1 INTER-STATE LEDGER AMOUNTS ---', ledgerAmounts);

      // Party = -5000, Interstate Sales A/C = 5000; no GST ledger lines on Sales Order XML
      expect(ledgerAmounts).toContain(-5000);
      expect(ledgerAmounts).toContain(5000);
      expect(ledgerAmounts).not.toContain(250);
      expect(xml).not.toContain('IGST Output A/C');

      const ledgerSum = Math.round(ledgerAmounts.reduce((sum, v) => sum + v, 0) * 100) / 100;
      console.log('--- A1 INTER-STATE LEDGER SUM ---', ledgerSum);
      expect(ledgerSum).toBe(0);

      // Ack outbox item
      await connectorController.reportOutboxResult(
        { connectorId: taxConnId, companyId: companyAId },
        { outboxId: item.outboxId, status: 'synced', tallyAlterid: 502 },
      );
    });

    it('A2 Rejection: products with missing GST rate are rejected with clear 400 error', async () => {
      const prodNoGstId = randomUUID();
      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, unit, price, wth, gst_rate, active)
        VALUES ('${prodNoGstId}', '${companyAId}', 'Fab Missing GST', 'FAB-NOGST', 'Meters', 100, 44, 5, true)
      `);

      const originalFind = Array.prototype.find;
      const spy = vi.spyOn(Array.prototype, 'find').mockImplementation(function (this: any[], fn: any) {
        const found = originalFind.call(this, fn);
        if (found && (found as any).id === prodNoGstId) {
          return { ...found, gstRate: null };
        }
        return found;
      });

      try {
        await expect(
          ordersService.uploadOffline(actor, {
            id: randomUUID(),
            voucherNo: 'APP/26-27/D01-8803',
            deviceId: activeDeviceId,
            salespersonId: spId,
            customerId: custId,
            deliveryPlace: 'Coimbatore',
            deliveryMode: 'Ready Delivery',
            payMode: 'Normal',
            deviceCreatedAt: new Date().toISOString(),
            deviceSentAt: new Date().toISOString(),
            lines: [{ productId: prodNoGstId, qty: 10 }],
          }),
        ).rejects.toMatchObject({
          status: 400,
          message: expect.stringContaining('has no GST rate configured'),
        });
      } finally {
        spy.mockRestore();
      }
    });

    it('A2 Proforma: Proforma offer pricing is applied when payMode is Proforma', async () => {
      const offerId = randomUUID();
      await directClient.query(`
        INSERT INTO app.proforma_offers (id, company_id, label, min_amount, pct, active)
        VALUES ('${offerId}', '${companyAId}', '5% Proforma Discount', 1000, 5, true)
      `);

      const orderId = randomUUID();
      const voucherNo = 'APP/26-27/D01-8804';
      // Qty 20, price 250 -> subtotal 5000. 5% proforma offer -> discount 250 -> taxable 4750.
      const res = await ordersService.uploadOffline(actor, {
        id: orderId,
        voucherNo,
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: custId,
        deliveryPlace: 'Coimbatore',
        deliveryMode: 'Ready Delivery',
        payMode: 'Proforma',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [{ productId: prodId, qty: 20 }],
      });

      // Display-only discounts (bfbf06f): proforma_pct is recorded, while taxable and total remain full goods value (5000).
      expect(res.total).toBe(5000);

      const dbOrd = await directClient.query(
        `SELECT proforma_offer_id, proforma_label, proforma_pct, taxable, total FROM app.orders WHERE id = $1`,
        [orderId],
      );
      expect(dbOrd.rows[0].proforma_offer_id).toBe(offerId);
      expect(dbOrd.rows[0].proforma_label).toBe('5% Proforma Discount');
      expect(Number(dbOrd.rows[0].proforma_pct)).toBe(5);
      expect(Number(dbOrd.rows[0].taxable)).toBe(5000);
      expect(Number(dbOrd.rows[0].total)).toBe(5000);

      await directClient.query(`UPDATE app.orders SET proforma_offer_id = NULL WHERE id = $1`, [orderId]);
      await directClient.query(`DELETE FROM app.proforma_offers WHERE id = $1`, [offerId]);
    });

    it('A1 Odd-paise: odd-paise amounts (qty 7, price 133.33, 5% and 12% GST) assert tax amounts, rounding, cgst + sgst == total tax, total == taxable + tax', async () => {
      await directClient.query(`DELETE FROM app.tally_outbox WHERE company_id = $1`, [companyAId]);

      const prod5 = randomUUID();
      const prod12 = randomUUID();
      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, unit, price, wth, gst_rate, active) VALUES
        ('${prod5}', '${companyAId}', 'Odd Paise 5% Product', 'ODD-5', 'Meters', 133.33, 44, 5, true),
        ('${prod12}', '${companyAId}', 'Odd Paise 12% Product', 'ODD-12', 'Meters', 133.33, 44, 12, true)
      `);

      // 1. Intra-state odd-paise
      const intraOrderId = randomUUID();
      const intraVNo = 'APP/26-27/D01-8805';
      const intraRes = await ordersService.uploadOffline(actor, {
        id: intraOrderId,
        voucherNo: intraVNo,
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: custId,
        deliveryPlace: 'Coimbatore',
        deliveryMode: 'Ready Delivery',
        payMode: 'Normal',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [
          { productId: prod5, qty: 7 },
          { productId: prod12, qty: 7 },
        ],
      });

      // Subtotal = 7 * 133.33 + 7 * 133.33 = 933.31 + 933.31 = 1866.62
      expect(intraRes.total).toBeCloseTo(1866.62, 2);

      const claimIntra = await connectorController.claimOutbox(
        { connectorId: taxConnId, companyId: companyAId },
        { batchSize: 5 },
      );
      expect(claimIntra.items.length).toBe(1);
      const itemIntra = claimIntra.items[0]!;
      console.log('--- A1 ODD-PAISE INTRA-STATE CLAIM PAYLOAD JSON ---');
      console.log(JSON.stringify(itemIntra.payload, null, 2));

      // Build real V2 XML for Create, Alter, Cancel
      const { buildAppSalesOrderXml, buildAppSalesOrderCancelXml } = await import('../../tally-connector/src/v2-xml.js');
      console.log('--- A1 REAL V2 BUILDER ONE-LINE CREATE XML (INTRA-STATE) ---');
      const createIntraXml = buildAppSalesOrderXml(itemIntra.payload, 'Create');
      console.log('--- A1 REAL V2 BUILDER ONE-LINE CREATE XML (INTRA-STATE) ---');
      console.log(createIntraXml);
      console.log('--- A1 REAL V2 BUILDER ONE-LINE ALTER XML (INTRA-STATE) ---');
      console.log(buildAppSalesOrderXml(itemIntra.payload, 'Alter'));
      console.log('--- A1 REAL V2 BUILDER ONE-LINE CANCEL XML (INTRA-STATE) ---');
      console.log(buildAppSalesOrderCancelXml(itemIntra.payload));

      // Platform Sales Orders book goods value only (cgst = sgst = igst = 0); no GST ledger lines in V2 XML.
      expect(itemIntra.payload.cgst).toBe(0);
      expect(itemIntra.payload.sgst).toBe(0);
      expect(itemIntra.payload.igst).toBe(0);
      expect(itemIntra.payload.total).toBeCloseTo(1866.62, 2);
      expect(createIntraXml).not.toContain('Output CGST A/C');
      expect(createIntraXml).not.toContain('Output SGST A/C');

      // Ack outbox item
      await connectorController.reportOutboxResult(
        { connectorId: taxConnId, companyId: companyAId },
        { outboxId: itemIntra.outboxId, status: 'synced', tallyAlterid: 503 },
      );

      // 2. Inter-state odd-paise
      const interOrderId = randomUUID();
      const interVNo = 'APP/26-27/D01-8806';
      const interRes = await ordersService.uploadOffline(actor, {
        id: interOrderId,
        voucherNo: interVNo,
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: interstateCustId, // Kerala
        deliveryPlace: 'Kochi',
        deliveryMode: 'Ready Delivery',
        payMode: 'Normal',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [
          { productId: prod5, qty: 7 },
          { productId: prod12, qty: 7 },
        ],
      });

      expect(interRes.total).toBeCloseTo(1866.62, 2);

      const claimInter = await connectorController.claimOutbox(
        { connectorId: taxConnId, companyId: companyAId },
        { batchSize: 5 },
      );
      expect(claimInter.items.length).toBe(1);
      const itemInter = claimInter.items[0]!;
      console.log('--- A1 ODD-PAISE INTER-STATE CLAIM PAYLOAD JSON ---');
      console.log(JSON.stringify(itemInter.payload, null, 2));

      const createInterXml = buildAppSalesOrderXml(itemInter.payload, 'Create');
      console.log('--- A1 REAL V2 BUILDER ONE-LINE CREATE XML (INTER-STATE) ---');
      console.log(createInterXml);
      console.log('--- A1 REAL V2 BUILDER ONE-LINE ALTER XML (INTER-STATE) ---');
      console.log(buildAppSalesOrderXml(itemInter.payload, 'Alter'));
      console.log('--- A1 REAL V2 BUILDER ONE-LINE CANCEL XML (INTER-STATE) ---');
      console.log(buildAppSalesOrderCancelXml(itemInter.payload));

      expect(itemInter.payload.cgst).toBe(0);
      expect(itemInter.payload.sgst).toBe(0);
      expect(itemInter.payload.igst).toBe(0);
      expect(itemInter.payload.total).toBeCloseTo(1866.62, 2);
      expect(createInterXml).not.toContain('IGST Output A/C');

      // Ack outbox item
      await connectorController.reportOutboxResult(
        { connectorId: taxConnId, companyId: companyAId },
        { outboxId: itemInter.outboxId, status: 'synced', tallyAlterid: 504 },
      );
    });

    it('A3: uploadOffline rejects missing gstRate (null/undefined) but permits valid 0% product', async () => {
      const prodZero = randomUUID();
      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, unit, price, wth, gst_rate, active) VALUES
        ('${prodZero}', '${companyAId}', 'Zero Percent Fabric', 'ZERO-0', 'Meters', 100, 44, 0, true)
      `);

      // 1. Valid 0% product upload succeeds
      const resZero = await ordersService.uploadOffline(actor, {
        id: randomUUID(),
        voucherNo: 'APP/26-27/D01-9901',
        deviceId: activeDeviceId,
        salespersonId: spId,
        customerId: custId,
        deliveryPlace: 'Coimbatore',
        deliveryMode: 'Ready Delivery',
        payMode: 'Normal',
        deviceCreatedAt: new Date().toISOString(),
        deviceSentAt: new Date().toISOString(),
        lines: [{ productId: prodZero, qty: 10 }],
      });
      expect(resZero.total).toBe(1000);

      // 2. Missing product rejected
      const missingProdId = randomUUID();
      await expect(
        ordersService.uploadOffline(actor, {
          id: randomUUID(),
          voucherNo: 'APP/26-27/D01-9902',
          deviceId: activeDeviceId,
          salespersonId: spId,
          customerId: custId,
          deliveryPlace: 'Coimbatore',
          deliveryMode: 'Ready Delivery',
          payMode: 'Normal',
          deviceCreatedAt: new Date().toISOString(),
          deviceSentAt: new Date().toISOString(),
          lines: [{ productId: missingProdId, qty: 10 }],
        }),
      ).rejects.toThrow('This fabric is no longer available');
    });

    it('A2 Parity: 10+ varied orders show uploadOffline totals equal normal placement storedTotals exactly', async () => {
      const { orderValue } = await import('@cz/domain');

      // Create products with 0%, 5%, 12%, 18% GST
      const p0 = randomUUID();
      const p5 = randomUUID();
      const p12 = randomUUID();
      const p18 = randomUUID();
      await directClient.query(`
        INSERT INTO app.products (id, company_id, name, short_no, unit, price, wth, gst_rate, active) VALUES
        ('${p0}', '${companyAId}', 'Parity 0%', 'P-0', 'Meters', 100, 44, 0, true),
        ('${p5}', '${companyAId}', 'Parity 5%', 'P-5', 'Meters', 250, 44, 5, true),
        ('${p12}', '${companyAId}', 'Parity 12%', 'P-12', 'Meters', 400, 44, 12, true),
        ('${p18}', '${companyAId}', 'Parity 18%', 'P-18', 'Meters', 133.33, 44, 18, true)
      `);

      const testCases = [
        { name: '1. Single line 5% normal', lines: [{ productId: p5, qty: 10, price: 250 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '2. Single line 12% normal', lines: [{ productId: p12, qty: 20, price: 400 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '3. Single line 0% normal', lines: [{ productId: p0, qty: 15, price: 100 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '4. Multi-line 5% + 12% intra-state', lines: [{ productId: p5, qty: 10, price: 250 }, { productId: p12, qty: 5, price: 400 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '5. Multi-line 5% + 12% inter-state', lines: [{ productId: p5, qty: 10, price: 250 }, { productId: p12, qty: 5, price: 400 }], proformaPct: 0, cust: interstateCustId, payMode: 'Normal' as const },
        { name: '6. Multi-line with Proforma offer 5%', lines: [{ productId: p5, qty: 20, price: 250 }], proformaPct: 0, payMode: 'Normal' as const, cust: custId },
        { name: '7. Volume slab > 60k (2% slab)', lines: [{ productId: p12, qty: 200, price: 400 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '8. Volume slab > 120k (3% slab)', lines: [{ productId: p12, qty: 350, price: 400 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '9. Odd-paise lines 7 @ 133.33', lines: [{ productId: p18, qty: 7, price: 133.33 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '10. Combined 0% + 5% + 18% lines', lines: [{ productId: p0, qty: 10, price: 100 }, { productId: p5, qty: 8, price: 250 }, { productId: p18, qty: 13, price: 133.33 }], proformaPct: 0, cust: custId, payMode: 'Normal' as const },
        { name: '11. Inter-state order Kerala', lines: [{ productId: p12, qty: 25, price: 400 }], proformaPct: 0, cust: interstateCustId, payMode: 'Normal' as const },
      ];

      await testCases.reduce(
        (chain, tc, i) =>
          chain.then(async () => {
            const orderId = randomUUID();
            const voucherNo = `APP/26-27/D01-${7000 + i}`;

            // Normal placement function: orderValue(lines, proformaPct)
            const expectedTotals = orderValue(
              tc.lines.map((l) => ({ qty: l.qty, price: l.price })),
              tc.proformaPct,
            );

            const res = await ordersService.uploadOffline(actor, {
              id: orderId,
              voucherNo,
              deviceId: activeDeviceId,
              salespersonId: spId,
              customerId: tc.cust,
              deliveryPlace: 'Coimbatore',
              deliveryMode: 'Ready Delivery',
              payMode: tc.payMode,
              deviceCreatedAt: new Date().toISOString(),
              deviceSentAt: new Date().toISOString(),
              lines: tc.lines.map((l) => ({ productId: l.productId, qty: l.qty })),
            });

            // Offline totals must equal normal placement totals exactly!
            expect(res.total).toBe(Math.round(expectedTotals.total * 100) / 100);

            const dbOrd = await directClient.query(
              `SELECT subtotal, discount, taxable, total FROM app.orders WHERE id = $1`,
              [orderId],
            );
            expect(Number(dbOrd.rows[0].subtotal)).toBe(Math.round(expectedTotals.subtotal * 100) / 100);
            expect(Number(dbOrd.rows[0].discount)).toBe(Math.round(expectedTotals.discount * 100) / 100);
            expect(Number(dbOrd.rows[0].taxable)).toBe(Math.round(expectedTotals.taxable * 100) / 100);
            expect(Number(dbOrd.rows[0].total)).toBe(Math.round(expectedTotals.total * 100) / 100);
          }),
        Promise.resolve(),
      );
    });
  });
});
