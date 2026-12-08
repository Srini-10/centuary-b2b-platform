import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../../app.module.js';
import { assertLocalDatabase } from '../../config/local-db-guard.mjs';
import { DEFAULT_COMPANY_ID } from '../../database/schema/index.js';
import { TallyIngestService } from './tally-ingest.service.js';

assertLocalDatabase(process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL);

describe('TallyIngestService unlinked receipt visibility', () => {
  let db: pg.Client;
  let ingest: TallyIngestService;
  let mod: { close: () => Promise<void> };

  const ordId = randomUUID();
  const ordNo = 985001;
  const ordRef = '985001/26-27';
  const invNo = `INV-VIS-${Date.now()}`;
  const party = 'Sri Lakshmi Textiles';

  const onAccNo = `RCPT-VIS-ONACC-${Date.now()}`;
  const noRefNo = `RCPT-VIS-NOREF-${Date.now()}`;
  const mismatchNo = `RCPT-VIS-MISMATCH-${Date.now()}`;

  beforeAll(async () => {
    db = new pg.Client({ connectionString: process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL });
    await db.connect();
    const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    mod = testingModule;
    ingest = testingModule.get(TallyIngestService);

    const cust = (await db.query(`select id from app.customers where business = $1 limit 1`, [party])).rows[0];
    const sp = (await db.query(`select id from app.salespersons limit 1`)).rows[0];
    await db.query(
      `insert into app.orders (id, number, company_id, customer_id, salesperson_id, placed_by, pay_mode, delivery_mode, status, subtotal, discount_pct, discount, proforma_discount, taxable, cgst, sgst, total, order_number, placed_at, ordered_at)
       values ($1, $2, $3, $4, $5, 'Test', 'Normal', 'Ready Delivery', 'Approved', 10000, 0, 0, 0, 10000, 0, 0, 10000, $2, now(), now())`,
      [ordId, ordNo, DEFAULT_COMPANY_ID, cust.id, sp.id],
    );
    await ingest.invoices(null, DEFAULT_COMPANY_ID, [
      {
        guid: `guid-${invNo}`,
        number: invNo,
        date: '2026-12-06',
        orderRef: ordRef,
        party,
        gstin: '',
        subtotal: 10000,
        discount: 0,
        taxable: 10000,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 10000,
        transport: '',
        bookedTo: '',
        lr: '',
        cancelled: false,
      },
    ]);
  });

  afterAll(async () => {
    await db.query(`delete from app.tally_errors where company_id = $1 and kind = 'receipt' and ref = any($2)`, [
      DEFAULT_COMPANY_ID,
      [onAccNo, noRefNo, mismatchNo],
    ]);
    await db.query(`delete from app.payments where invoice_id in (select id from app.invoices where number = $1)`, [invNo]);
    await db.query(`delete from app.invoices where number = $1`, [invNo]);
    await db.query('alter table app.orders disable trigger trg_prevent_order_delete');
    await db.query(`delete from app.orders where id = $1`, [ordId]);
    await db.query('alter table app.orders enable trigger trg_prevent_order_delete');
    await db.end();
    await mod.close();
  });

  it('records open tally_errors for on_account, no_bill_reference, and bill_not_found without changing accepted/failed or paid', async () => {
    const res = await ingest.receipts(null, DEFAULT_COMPANY_ID, [
      {
        guid: `guid-${onAccNo}`,
        number: onAccNo,
        date: '2026-12-06',
        party,
        amount: 12500,
        method: 'NEFT',
        ref: 'UTR-ONACC-1',
        narration: 'On Account payment',
        bills: [],
        cancelled: false,
      },
      {
        guid: `guid-${noRefNo}`,
        number: noRefNo,
        date: '2026-12-06',
        party,
        method: 'UPI',
        ref: 'UTR-NOREF-1',
        narration: 'UPI transfer',
        bills: [],
        cancelled: false,
      },
      {
        guid: `guid-${mismatchNo}`,
        number: mismatchNo,
        date: '2026-12-06',
        party,
        method: 'NEFT',
        ref: 'UTR-MIS-1',
        narration: 'Wrong ref',
        bills: [
          { number: 'MISSING-BILL-1', amount: 2500 },
          { number: 'MISSING-BILL-2', amount: 1500 },
        ],
        cancelled: false,
      },
    ]);
    expect(res).toEqual({ accepted: 3, failed: 0 });

    const rows = (
      await db.query(
        `select ref, message, payload, resolved_at from app.tally_errors where company_id = $1 and kind = 'receipt' and ref = any($2) order by ref`,
        [DEFAULT_COMPANY_ID, [onAccNo, noRefNo, mismatchNo]],
      )
    ).rows;
    expect(rows).toHaveLength(3);
    const byRef = new Map(rows.map((r) => [r.ref, r]));

    expect(byRef.get(onAccNo)!.resolved_at).toBeNull();
    expect(byRef.get(onAccNo)!.payload).toEqual({
      guid: `guid-${onAccNo}`,
      number: onAccNo,
      date: '2026-12-06',
      party,
      narration: 'On Account payment',
      bills: [],
      reason: 'on_account',
      amount: 12500,
      unmatchedBills: [],
    });
    expect(byRef.get(onAccNo)!.payload).not.toHaveProperty('method');
    expect(byRef.get(onAccNo)!.payload).not.toHaveProperty('cancelled');

    expect(byRef.get(noRefNo)!.resolved_at).toBeNull();
    expect(byRef.get(noRefNo)!.payload).toMatchObject({ reason: 'no_bill_reference', party, amount: 0, guid: `guid-${noRefNo}` });

    expect(byRef.get(mismatchNo)!.resolved_at).toBeNull();
    expect(byRef.get(mismatchNo)!.message).toContain('MISSING-BILL-1, MISSING-BILL-2');
    expect(byRef.get(mismatchNo)!.payload).toMatchObject({
      reason: 'bill_not_found',
      amount: 4000,
      bills: [
        { name: 'MISSING-BILL-1', amount: 2500 },
        { name: 'MISSING-BILL-2', amount: 1500 },
      ],
      unmatchedBills: ['MISSING-BILL-1', 'MISSING-BILL-2'],
    });

    const inv = (await db.query(`select paid, pay_status from app.invoices where number = $1`, [invNo])).rows[0];
    expect(Number(inv.paid)).toBe(0);
    expect(inv.pay_status).toBe('Pending Payment');
  });

  it('skips unlinked receipt rows in replay() and retryOpen() so they do not flood retries', async () => {
    const open = (
      await db.query(`select id from app.tally_errors where company_id = $1 and kind = 'receipt' and ref = $2 and resolved_at is null`, [
        DEFAULT_COMPANY_ID,
        onAccNo,
      ])
    ).rows[0];
    expect(open).toBeDefined();

    expect(await ingest.replay(open.id, null, 'Retried')).toBe(false);
    await ingest.retryOpen(null, DEFAULT_COMPANY_ID);

    const after = (
      await db.query(`select resolved_at from app.tally_errors where id = $1`, [open.id])
    ).rows[0];
    expect(after.resolved_at).toBeNull();
  });

  it('is idempotent when re-posting the same unlinked receipt and resolves it when later linked to an invoice', async () => {
    // Re-post the same unlinked receipt
    const retry = await ingest.receipts(null, DEFAULT_COMPANY_ID, [
      {
        guid: `guid-${mismatchNo}`,
        number: mismatchNo,
        date: '2026-12-06',
        party,
        method: 'NEFT',
        ref: 'UTR-MIS-1',
        narration: 'Wrong ref',
        bills: [{ number: 'MISSING-BILL-1', amount: 4000 }],
        cancelled: false,
      },
    ]);
    expect(retry).toEqual({ accepted: 1, failed: 0 });
    const openRows = (
      await db.query(
        `select id, resolved_at from app.tally_errors where company_id = $1 and kind = 'receipt' and ref = $2`,
        [DEFAULT_COMPANY_ID, mismatchNo],
      )
    ).rows;
    expect(openRows).toHaveLength(1);
    expect(openRows[0]!.resolved_at).toBeNull();

    // Now re-post with the matching invoice bill reference
    const linked = await ingest.receipts(null, DEFAULT_COMPANY_ID, [
      {
        guid: `guid-${mismatchNo}`,
        number: mismatchNo,
        date: '2026-12-06',
        party,
        method: 'NEFT',
        ref: 'UTR-MIS-1',
        narration: 'Linked to real invoice',
        bills: [{ number: invNo, amount: 4000 }],
        cancelled: false,
      },
    ]);
    expect(linked).toEqual({ accepted: 1, failed: 0 });

    const afterLink = (
      await db.query(
        `select resolved_at, resolution from app.tally_errors where company_id = $1 and kind = 'receipt' and ref = $2`,
        [DEFAULT_COMPANY_ID, mismatchNo],
      )
    ).rows;
    expect(afterLink).toHaveLength(1);
    expect(afterLink[0]!.resolved_at).not.toBeNull();
    expect(afterLink[0]!.resolution).toBe('Synced');

    const inv = (await db.query(`select paid, pay_status from app.invoices where number = $1`, [invNo])).rows[0];
    expect(Number(inv.paid)).toBe(4000);
    expect(inv.pay_status).toBe('Partially Paid');
  });
});
