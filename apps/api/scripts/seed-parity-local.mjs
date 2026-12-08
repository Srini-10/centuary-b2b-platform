#!/usr/bin/env node
/**
 * Idempotent local seed script for Customer/Agent parity verification.
 * Strictly refuses to run against non-local databases.
 *
 * Usage:
 *   node apps/api/scripts/seed-parity-local.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.resolve(__dirname, '..');
const require = createRequire(path.join(apiDir, 'package.json'));
const pg = require('pg');
const { hash } = require('@node-rs/argon2');

function loadLocalEnv() {
  const envPath = path.join(apiDir, '.env');
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 0) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

const idFor = (key) => {
  const h = createHash('sha256').update(`parity-seed:${key}`).digest('hex');
  const variant = ((Number.parseInt(h[16], 16) & 3) | 8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

loadLocalEnv();
const dbUrl = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
assertLocalDatabase(dbUrl);

const DEFAULT_COMPANY_ID = '00000000-0000-4000-8000-000000000001';
const PASSWORD_PLAIN = 'Parity@123';
const passwordHash = await hash(PASSWORD_PLAIN);

const IDS = {
  agentUser: idFor('user:agent'),
  agent: idFor('agent'),
  cust1User: idFor('user:cust1'),
  cust1: idFor('cust1'),
  cust2User: idFor('user:cust2'),
  cust2: idFor('cust2'),
  product: idFor('product'),
  order1: idFor('order1'),
  order2: idFor('order2'),
  slip1: idFor('slip1'),
  slip2: idFor('slip2'),
  invoice1: idFor('invoice1'),
  invoice2: idFor('invoice2'),
  payment1: idFor('payment1'),
  proforma1: idFor('proforma1'),
  proforma2: idFor('proforma2'),
  outbox1: idFor('outbox1'),
};

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();

try {
  await client.query('BEGIN');

  // Ensure users exist with active status & mustChangePassword = false
  for (const [id, kind, loginId, email] of [
    [IDS.agentUser, 'agent', 'PARITY-AGT', null],
    [IDS.cust1User, 'customer', 'PARITY-CUST1', null],
    [IDS.cust2User, 'customer', 'PARITY-CUST2', null],
  ]) {
    await client.query(
      `insert into app.users (id, kind, login_id, email, password_hash, must_change_password, status)
       values ($1, $2, $3, $4, $5, false, 'active')
       on conflict (id) do update set password_hash = excluded.password_hash, must_change_password = false, status = 'active'`,
      [id, kind, loginId, email, passwordHash],
    );
  }

  await client.query(
    `insert into app.agents (id, user_id, name, agency, gst_pan, mobile, territory, address, commission_pct)
     values ($1, $2, 'Parity Agent', 'Parity Agency', '33AAAPA1234A1Z1', '9800000001', 'South', 'Erode TN', 2)
     on conflict (id) do update set name = excluded.name`,
    [IDS.agent, IDS.agentUser],
  );

  await client.query(
    `insert into app.agent_companies (agent_id, company_id)
     values ($1, $2) on conflict do nothing`,
    [IDS.agent, DEFAULT_COMPANY_ID],
  );

  await client.query(
    `insert into app.customers (id, user_id, business, contact, mobile, gst_no, city, address)
     values
       ($1, $2, 'Parity Assigned Mills', 'Arun', '9800000002', '33AABCP1111A1Z1', 'Erode', '10 Mill Road, Erode'),
       ($3, $4, 'Parity Unassigned Fabrics', 'Bala', '9800000003', '33AABCP2222A1Z2', 'Salem', '20 Dye St, Salem')
     on conflict (id) do update set business = excluded.business`,
    [IDS.cust1, IDS.cust1User, IDS.cust2, IDS.cust2User],
  );

  await client.query(
    `insert into app.customer_companies (customer_id, company_id, agent_id, removed_at)
     values ($1, $3, $2, null)
     on conflict (customer_id, company_id) do update set agent_id = excluded.agent_id, removed_at = null`,
    [IDS.cust1, IDS.agent, DEFAULT_COMPANY_ID],
  );
  await client.query(
    `insert into app.customer_companies (customer_id, company_id, agent_id, removed_at)
     values ($1, $2, null, null)
     on conflict (customer_id, company_id) do update set agent_id = null, removed_at = null`,
    [IDS.cust2, DEFAULT_COMPANY_ID],
  );

  const { rows: prodRows } = await client.query(
    `select id from app.products where company_id = $1 and deleted_at is null and active = true limit 1`,
    [DEFAULT_COMPANY_ID],
  );
  const productId = prodRows[0]?.id ?? IDS.product;
  if (!prodRows[0]) {
    await client.query(
      `insert into app.products (id, company_id, short_no, name, wth, unit, price, gst_rate, benchmark, active)
       values ($1, $2, 'PAR-100', 'Parity Poplin', 2.4, 'Meters', 100, 5, 100, true)
       on conflict (id) do nothing`,
      [IDS.product, DEFAULT_COMPANY_ID],
    );
  }

  // Orders: Order 1 (assigned to PARITY-CUST1 & PARITY-AGT), Order 2 (unassigned PARITY-CUST2)
  const placed = new Date('2026-10-10T10:00:00Z');
  const ordered = new Date('2026-10-11T10:00:00Z');
  await client.query(
    `insert into app.orders (
       id, number, order_number, company_id, customer_id, agent_id,
       booked_gst_no, booked_mobile, status, placed_at, ordered_at, placed_by, pay_mode,
       discount_pct, discount, proforma_discount, taxable, cgst, sgst, igst, total, subtotal,
       discount_label, delivery_mode, transport, delivery_place, remarks,
       tally_so_guid, tally_so_number, tally_so_synced_at, tally_so_narration, lr
     ) values
       ($1, 9101, 9101, $2, $3, $4, '33AABCP1111A1Z1', '9800000002', 'Invoice Generated', $5, $6, 'Customer', 'Proforma',
        2, 0, 0, 30000, 750, 750, 0, 31500, 30000,
        'Volume discount', 'Ready Delivery', 'KPN Travels', 'Erode', 'PRIVATE-REMARK-MUST-NOT-APPEAR-IN-TALLY',
        'parity-so-guid-1', '9101/26-27', $6, 'RAW-STAFF-TALLY-MARGIN-30PCT-INTERNAL', 'LR-PAR-101'),
       ($7, 9102, 9102, $2, $8, null, '33AABCP2222A1Z2', '9800000003', 'Invoice Generated', $5, $6, 'Customer', 'Normal',
        0, 0, 0, 10000, 250, 250, 0, 10500, 10000,
        null, 'Ready Delivery', 'ABC Carrier', 'Salem', 'SECRET-OTHER-PARTY-REMARK',
        'parity-so-guid-2', '9102/26-27', $6, 'RAW-UNASSIGNED-NARRATION', 'LR-PAR-102')
     on conflict (id) do update set
       status = excluded.status,
       tally_so_guid = excluded.tally_so_guid,
       tally_so_number = excluded.tally_so_number,
       tally_so_narration = excluded.tally_so_narration,
       remarks = excluded.remarks`,
    [IDS.order1, DEFAULT_COMPANY_ID, IDS.cust1, IDS.agent, placed, ordered, IDS.order2, IDS.cust2],
  );

  for (const [oid, qty] of [
    [IDS.order1, 300],
    [IDS.order2, 100],
  ]) {
    await client.query(
      `insert into app.order_items (order_id, position, product_id, qty, price, gst_rate, line_status, reject_reason)
       values ($1, 0, $2, $3, 100, 5, 'approved', '')
       on conflict (order_id, position) do nothing`,
      [oid, productId, qty],
    );
  }

  // Completed packing slips with Tally DN numbers (slip1 packs 150/300m -> partially packed)
  const makeQuals = (metres) =>
    JSON.stringify([{ sortNos: ['S-1'], quality: 'Parity Poplin', rate: 100, pieces: Array.from({ length: 6 }, () => ({ sortNo: 'S-1', metres: metres / 6 })) }]);
  await client.query(
    `insert into app.packing_slips (id, number, order_id, serial_no, date, shift, bale_type, packing_type, qualities, status, completed_at, source, tally_dn_guid, tally_dn_number)
     values
       ($1, 9101, $2, '9101', '2026-10-12', 'Shift A', 'Full Bale', 'Bale', $3::jsonb, 'Completed', $4, 'tally', 'parity-dn-guid-1', 'DN-PARITY-77'),
       ($5, 9102, $6, '9102', '2026-10-12', 'Shift A', 'Full Bale', 'Bale', $7::jsonb, 'Completed', $4, 'tally', 'parity-dn-guid-2', 'DN-UNASSIGNED-88')
     on conflict (id) do update set tally_dn_number = excluded.tally_dn_number, qualities = excluded.qualities`,
    [IDS.slip1, IDS.order1, makeQuals(150), ordered, IDS.slip2, IDS.order2, makeQuals(100)],
  );

  // Numbered Tally GST Invoices + Payments
  await client.query(
    `insert into app.invoices (id, source, company_id, number, order_id, customer_id, slip_id, date, subtotal, discount_pct, discount, taxable, cgst, sgst, igst, total, paid, pay_status, pay_mode, transport, booked_to, lr)
     values
       ($1, 'tally', $2, 'INV-PARITY-901', $3, $4, $5, $6, 15000, 0, 0, 15000, 375, 375, 0, 15750, 5000, 'Partially Paid', 'Proforma', 'KPN Travels', 'Erode', 'LR-PAR-101'),
       ($7, 'tally', $2, 'INV-PARITY-902', $8, $9, $10, $6, 10000, 0, 0, 10000, 250, 250, 0, 10500, 0, 'Pending Payment', 'Normal', 'ABC Carrier', 'Salem', 'LR-PAR-102')
     on conflict (id) do update set paid = excluded.paid, pay_status = excluded.pay_status`,
    [IDS.invoice1, DEFAULT_COMPANY_ID, IDS.order1, IDS.cust1, IDS.slip1, ordered, IDS.invoice2, IDS.order2, IDS.cust2, IDS.slip2],
  );

  await client.query(
    `insert into app.payments (id, invoice_id, method, ref, amount, received_at, notes)
     values ($1, $2, 'Bank Transfer', 'UTR-PARITY-998877', 5000, $3, 'NEFT part payment narration from Tally')
     on conflict (id) do update set ref = excluded.ref, notes = excluded.notes`,
    [IDS.payment1, IDS.invoice1, ordered],
  );

  // Tally Proforma vouchers for both customers
  const pfSnap = JSON.stringify({
    lines: [{ item: 'Parity Poplin', bale: 'B-1', pieces: '6', qty: 150, rate: 100, amount: 15000 }],
    narration: 'RAW-PROFORMA-SNAPSHOT-INTERNAL-CHECK',
  });
  await client.query(
    `insert into app.tally_proformas (id, company_id, order_id, customer_id, tally_voucher_guid, number, date, order_ref, party, gstin, subtotal, discount, taxable, cgst, sgst, igst, total, transport, booked_to, lr, cancelled, snapshot)
     values
       ($1, $2, $3, $4, 'parity-pf-guid-1', 'PF-PARITY-301', $5, '9101/26-27', 'Parity Assigned Mills', '33AABCP1111A1Z1', 15000, 0, 15000, 375, 375, 0, 15750, 'KPN Travels', 'Erode', '', false, $6::jsonb),
       ($7, $2, $8, $9, 'parity-pf-guid-2', 'PF-PARITY-302', $5, '9102/26-27', 'Parity Unassigned Fabrics', '33AABCP2222A1Z2', 10000, 0, 10000, 250, 250, 0, 10500, 'ABC Carrier', 'Salem', '', false, $6::jsonb)
     on conflict (id) do update set cancelled = false, number = excluded.number`,
    [IDS.proforma1, DEFAULT_COMPANY_ID, IDS.order1, IDS.cust1, ordered, pfSnap, IDS.proforma2, IDS.order2, IDS.cust2],
  );

  // Outbox row with internal failure text to confirm zero outbox/sync-error leaks
  await client.query(
    `insert into app.tally_outbox (id, company_id, kind, ref_id, action, payload, status, error_message, result)
     values ($1, $2, 'sales_order', $3, 'create', '{"secretOutbox":"true"}'::jsonb, 'failed', 'INTERNAL-OUTBOX-ERROR-DO-NOT-LEAK', 'INTERNAL-OUTBOX-RESULT')
     on conflict (id) do update set error_message = excluded.error_message`,
    [IDS.outbox1, DEFAULT_COMPANY_ID, IDS.order1],
  );

  await client.query('COMMIT');
  console.log(JSON.stringify({
    seeded: true,
    companyId: DEFAULT_COMPANY_ID,
    password: PASSWORD_PLAIN,
    agent: 'PARITY-AGT',
    assignedCustomer: 'PARITY-CUST1',
    unassignedCustomer: 'PARITY-CUST2',
    ids: IDS,
  }, null, 2));
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  await client.end();
}
