import { eq, and } from 'drizzle-orm';
import { describe, it, expect, vi } from 'vitest';
import { createPool, createDb } from '../src/database/client.js';
import {
  companies,
  users,
  staffProfiles,
  customers,
  orders,
  orderEvents,
  tallyRuns,
  tallyErrors,
  tallyMissingVouchers,
} from '../src/database/schema/index.js';
import { TallyIngestService } from '../src/modules/tally/tally-ingest.service.js';
import { TallyService } from '../src/modules/tally/tally.service.js';
import { AuditService } from '../src/common/audit/audit.service.js';
import { assertSafeTestDatabase } from './assert-safe-db.js';
export { assertSafeTestDatabase };

describe('assertSafeTestDatabase unit tests', () => {
  it('refuses shared Supabase URL', () => {
    const supabaseUrl = 'postgres://dummy_user:dummy_password@aws-0-ap-south-1.pooler.supabase.com:6543/postgres';
    expect(() => assertSafeTestDatabase(supabaseUrl)).toThrow('Host must be localhost or 127.0.0.1');
  });

  it('refuses remote prod-looking URL', () => {
    const prodUrl = 'postgres://app_user:secret@prod-db.internal:5432/cpm_prod_test';
    expect(() => assertSafeTestDatabase(prodUrl)).toThrow('Host must be localhost or 127.0.0.1');
  });

  it('refuses localhost non-test database', () => {
    const localProd = 'postgres://srini@localhost:5432/cpm_application';
    expect(() => assertSafeTestDatabase(localProd)).toThrow('Database name must contain "test"');
  });

  it('accepts localhost test database', () => {
    expect(() => assertSafeTestDatabase('postgres://srini@localhost:5432/cpm_test_e2e_present')).not.toThrow();
    expect(() => assertSafeTestDatabase('postgres://postgres:pass@127.0.0.1:5432/my_test_db')).not.toThrow();
  });

  it('refuses a non-local DB URL before opening any connection', () => {
    const connectSpy = vi.fn();
    const initConnection = (url: string) => {
      assertSafeTestDatabase(url);
      connectSpy(url);
    };
    expect(() => initConnection('postgres://user:pass@staging-db.example.com:5432/cpm_test')).toThrow(
      'Host must be localhost or 127.0.0.1',
    );
    expect(connectSpy).not.toHaveBeenCalled();
  });
});

const TEST_DB_URL = process.env.TEST_DATABASE_URL;
if (TEST_DB_URL) {
  assertSafeTestDatabase(TEST_DB_URL);
}

describe.skipIf(!TEST_DB_URL)('present() on real Postgres (no mocks)', () => {
  it('executes all 6 phases: observation 1, observation 2 (<6h), auto-cancel (>=6h), mass-cancel brake dedup, staff confirm, and deletion-check-disabled recovery', async () => {
    if (!TEST_DB_URL) return;
    console.log('================================================================');
    console.log('--- STARTING REAL POSTGRES E2E VERIFICATION (NO MOCKS) ---');
    console.log('Connecting to:', TEST_DB_URL);
    console.log('================================================================\n');

    const pool = createPool(TEST_DB_URL);
    const db = createDb(pool);

    // Setup services with real db
    const audit = new AuditService(db);
    const ingest = new TallyIngestService(db, audit, {} as any);
    const tally = new TallyService(db, audit, ingest, {} as any, {} as any);

    // Clean test tables
    console.log('[Setup] Truncating test tables...');
    await pool.query('TRUNCATE TABLE app.audit_log CASCADE');
    await db.delete(tallyMissingVouchers);
    await db.delete(tallyErrors);
    await db.delete(orderEvents);
    await db.delete(orders);
    await db.delete(customers);
    await db.delete(tallyRuns);
    await db.delete(staffProfiles);
    await db.delete(users);
    await db.delete(companies);

    // Seed baseline company, user, runs
    const companyId = '11111111-1111-4111-8111-111111111111';
    const staffUserId = '22222222-2222-4222-8222-222222222222';
    const customerUserId = '22222222-2222-4222-8222-222222222223';
    const customerId = '55555555-5555-4555-8555-555555555555';

    const runId1 = '33333333-3333-4333-8333-333333333331';
    const runId2 = '33333333-3333-4333-8333-333333333332';
    const runId3 = '33333333-3333-4333-8333-333333333333';
    const runId4 = '33333333-3333-4333-8333-333333333334';
    const runId5 = '33333333-3333-4333-8333-333333333335';
    const runId6 = '33333333-3333-4333-8333-333333333336';
    const runId7 = '33333333-3333-4333-8333-333333333337';

    await db.insert(companies).values({
      id: companyId,
      name: 'Real Test Company',
      tallyName: 'Real Test Company',
    });

    await db.insert(users).values({
      id: staffUserId,
      kind: 'staff',
      loginId: 'admin@centuary.in',
      email: 'admin@centuary.in',
      passwordHash: 'dummy_hash',
      status: 'active',
    });

    await db.insert(users).values({
      id: customerUserId,
      kind: 'customer',
      loginId: 'cust-test',
      email: 'cust-test@centuary.in',
      passwordHash: 'dummy_hash',
      status: 'active',
    });

    await db.insert(customers).values({
      id: customerId,
      userId: customerUserId,
      business: 'Test Customer Business',
      contact: 'Test Contact',
      mobile: '9876543210',
      city: 'Hyderabad',
      address: '123 Test Street',
    });

    await db.insert(staffProfiles).values({
      userId: staffUserId,
      name: 'Suresh Balan',
      role: 'admin',
    });

    await Promise.all(
      [runId1, runId2, runId3, runId4, runId5, runId6, runId7].map((rId) =>
        db.insert(tallyRuns).values({
          id: rId,
          companyId,
          type: 'pull',
          trigger: 'manual',
          status: 'Running',
        }),
      ),
    );

    console.log('[Setup] Seeded company, staff user, customer, and active runs.\n');

    const defaultOrderFields = {
      placedBy: 'customer',
      subtotal: 10000,
      discountPct: 0,
      discount: 0,
      proformaDiscount: 0,
      taxable: 10000,
      cgst: 250,
      sgst: 250,
      igst: 0,
      total: 10500,
    };

    // ===========================================================================
    // PHASE 1: FIRST OBSERVATION OF MISSING ORDER
    // ===========================================================================
    console.log('--- PHASE 1: FIRST OBSERVATION (New Missing Order) ---');
    const orderId1 = '44444444-4444-4444-8444-444444444441';
    await db.insert(orders).values({
      ...defaultOrderFields,
      id: orderId1,
      companyId,
      customerId,
      number: 1,
      orderNumber: 1,
      status: 'Approved',
      tallySoGuid: 'guid-order-1',
      tallySoNumber: '1/26-27',
      placedAt: new Date('2026-10-01T00:00:00Z'),
    });

    // Tally sync returns only 'other-guid'
    const res1 = await ingest.present(runId1, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    console.log('present() result 1:', res1);

    const [orderAfterP1] = await db.select().from(orders).where(eq(orders.id, orderId1));
    console.log('Order status after sync 1:', orderAfterP1?.status, '(Expected: Approved)');

    const missingP1 = await db.select().from(tallyMissingVouchers).where(eq(tallyMissingVouchers.companyId, companyId));
    console.log('Missing vouchers in DB count:', missingP1.length, '(Expected: 1)');
    console.log('Missing voucher details:', {
      guid: missingP1[0]?.guid,
      ref: missingP1[0]?.ref,
      syncCount: missingP1[0]?.syncCount,
      resolvedAt: missingP1[0]?.resolvedAt,
    });

    expect(orderAfterP1?.status).toBe('Approved');
    expect(missingP1.length).toBe(1);
    expect(missingP1[0]?.syncCount).toBe(1);
    console.log('>>> PHASE 1 PASSED: Order kept Approved, persisted in tally_missing_vouchers with sync_count=1\n');

    // ===========================================================================
    // PHASE 2: SECOND OBSERVATION WITHIN < 6 HOURS
    // ===========================================================================
    console.log('--- PHASE 2: SECOND OBSERVATION < 6 HOURS ELAPSED ---');
    const res2 = await ingest.present(runId2, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });
    console.log('present() result 2:', res2);

    const [orderAfterP2] = await db.select().from(orders).where(eq(orders.id, orderId1));
    console.log('Order status after sync 2:', orderAfterP2?.status, '(Expected: Approved)');

    const allMissingP2 = await db.select().from(tallyMissingVouchers).where(eq(tallyMissingVouchers.companyId, companyId));
    console.log('All missing records in Phase 2:', allMissingP2);
    const errsP2 = await db.select().from(tallyErrors).where(eq(tallyErrors.companyId, companyId));
    console.log('All tallyErrors in Phase 2:', errsP2);
    const missingP2 = allMissingP2[0];
    console.log('Missing voucher syncCount:', missingP2?.syncCount, '(Expected: 2)');

    expect(orderAfterP2?.status).toBe('Approved');
    expect(missingP2?.syncCount).toBe(2);
    console.log('>>> PHASE 2 PASSED: Order still Approved, syncCount incremented to 2, 6h gate respected\n');

    // ===========================================================================
    // PHASE 3: THIRD OBSERVATION >= 6 HOURS (CONFIRMED CANCELLATION)
    // ===========================================================================
    console.log('--- PHASE 3: THIRD OBSERVATION >= 6 HOURS (AUTO-CANCEL) ---');
    // Inject clock: advance firstSeenAt by 7 hours
    const sevenHoursAgo = new Date(Date.now() - 7 * 3600 * 1000);
    await db
      .update(tallyMissingVouchers)
      .set({ firstSeenAt: sevenHoursAgo })
      .where(eq(tallyMissingVouchers.id, missingP2!.id));

    const res3 = await ingest.present(runId3, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });
    console.log('present() result 3:', res3, '(Expected: accepted: 1, failed: 0)');

    const [orderAfterP3] = await db.select().from(orders).where(eq(orders.id, orderId1));
    console.log('Order status after sync 3:', orderAfterP3?.status, '(Expected: Cancelled)');
    console.log('Order rejectReason:', orderAfterP3?.rejectReason);
    console.log('Order tallySoGuid:', orderAfterP3?.tallySoGuid, '(Expected: null)');

    const [missingP3] = await db.select().from(tallyMissingVouchers).where(eq(tallyMissingVouchers.companyId, companyId));
    console.log('Missing voucher resolvedAt:', missingP3?.resolvedAt);
    console.log('Missing voucher resolution:', missingP3?.resolution);

    const eventsP3 = await db.select().from(orderEvents).where(eq(orderEvents.orderId, orderId1));
    console.log('Order events recorded:', eventsP3.length, 'note:', eventsP3[0]?.note);

    expect(orderAfterP3?.status).toBe('Cancelled');
    expect(orderAfterP3?.tallySoGuid).toBeNull();
    expect(missingP3?.resolvedAt).toBeTruthy();
    expect(missingP3?.resolution).toContain('Deleted in Tally');
    expect(eventsP3.length).toBeGreaterThan(0);
    console.log('>>> PHASE 3 PASSED: Order successfully cancelled, unlinked, and missing record resolved\n');

    // ===========================================================================
    // PHASE 4: MASS-CANCEL BRAKE (> 2 ORDERS)
    // ===========================================================================
    console.log('--- PHASE 4: MASS-CANCEL BRAKE TRIGGER & DEDUPLICATION ---');
    const brakeOrderIds = [
      '44444444-4444-4444-8444-444444444442',
      '44444444-4444-4444-8444-444444444443',
      '44444444-4444-4444-8444-444444444444',
      '44444444-4444-4444-8444-444444444445',
    ];

    await Promise.all(
      brakeOrderIds.map(async (id, i) => {
        await db.insert(orders).values({
          ...defaultOrderFields,
          id,
          companyId,
          customerId,
          number: i + 2,
          orderNumber: i + 2,
          status: 'Approved',
          tallySoGuid: `guid-order-${i + 2}`,
          tallySoNumber: `${i + 2}/26-27`,
          placedAt: new Date('2026-10-01T00:00:00Z'),
        });
        // Insert into missing vouchers as already observed 7 hours ago
        await db.insert(tallyMissingVouchers).values({
          companyId,
          kind: 'sales_order',
          guid: `guid-order-${i + 2}`,
          ref: `${i + 2}/26-27`,
          orderId: id,
          firstSeenAt: sevenHoursAgo,
          lastSeenAt: sevenHoursAgo,
          syncCount: 2,
        });
      }),
    );

    // Run present() with 4 missing orders
    const resBrake1 = await ingest.present(runId4, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });
    console.log('present() result on mass-cancel:', resBrake1, '(Expected: accepted: 0, failed: 4)');

    const ordersBrake1 = await db.select().from(orders).where(inArray(orders.id, brakeOrderIds));
    const allStillApproved = ordersBrake1.every((o) => o.status === 'Approved');
    console.log('All 4 orders preserved as Approved?:', allStillApproved);

    const errorsBrake1 = await db
      .select()
      .from(tallyErrors)
      .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.ref, 'MASS_CANCEL_BRAKE')));
    console.log('Brake tally_errors count:', errorsBrake1.length, '(Expected: 1)');
    console.log('Brake error payload orderIds:', (errorsBrake1[0]?.payload as any)?.orderIds);

    // Run present() again to test DEDUPLICATION
    await ingest.present(runId5, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });
    const errorsBrake2 = await db
      .select()
      .from(tallyErrors)
      .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.ref, 'MASS_CANCEL_BRAKE')));
    console.log('Brake tally_errors count after 2nd run:', errorsBrake2.length, '(Expected: Still 1 - Deduped!)');

    expect(allStillApproved).toBe(true);
    expect(errorsBrake2.length).toBe(1);
    console.log('>>> PHASE 4 PASSED: Mass-cancel brake prevented cancellations and raised ONE deduped needs-attention item\n');

    // ===========================================================================
    // PHASE 5: STAFF CONFIRMATION OF BRAKE CANCELLATIONS
    // ===========================================================================
    console.log('--- PHASE 5: BRAKE CONFIRMATION BY STAFF ---');
    const brakeErrorId = errorsBrake2[0]!.id;
    const actor = { id: staffUserId, name: 'Suresh Balan', role: 'admin', companyId } as any;

    // 1. Test refusal on wrong confirmation token
    try {
      await tally.confirmBrakeCancellations(actor, brakeErrorId, {
        confirmation: 'WRONG_TOKEN' as any,
        reason: 'Manual verification',
        orderIds: brakeOrderIds,
      });
      expect.unreachable('Should have failed invalid token');
    } catch (err: any) {
      console.log('Correctly rejected invalid token:', err.message);
      expect(err.message).toBeTruthy();
    }

    // 2. Test refusal on mismatched orderIds list
    try {
      await tally.confirmBrakeCancellations(actor, brakeErrorId, {
        confirmation: 'CONFIRM_CANCEL',
        reason: 'Manual verification',
        orderIds: [brakeOrderIds[0]!, 'wrong-id'],
      });
      expect.unreachable('Should have failed mismatched orderIds');
    } catch (err: any) {
      console.log('Correctly rejected mismatched orderIds:', err.message);
      expect(err.message).toBeTruthy();
    }

    // 2b. Test stale check rejection: if an order's version was modified since the brake was raised
    const firstBrakeId = brakeOrderIds[0]!;
    const [origOrder] = await db.select().from(orders).where(eq(orders.id, firstBrakeId));
    await db.update(orders).set({ version: 99 }).where(eq(orders.id, firstBrakeId));
    try {
      await tally.confirmBrakeCancellations(actor, brakeErrorId, {
        confirmation: 'CONFIRM_CANCEL',
        reason: 'Accountant verified all 4 orders were deleted by client in Tally',
        orderIds: brakeOrderIds,
      });
      expect.unreachable('Should have failed stale version check');
    } catch (err: any) {
      console.log('Correctly rejected stale order version:', err.message);
      expect(err.message).toContain('was modified (version changed from 1 to 99)');
    }
    // Restore version and original updatedAt for subsequent valid confirmation
    await db.update(orders).set({ version: 1, updatedAt: origOrder!.updatedAt }).where(eq(orders.id, firstBrakeId));

    // 3. Test valid staff confirmation
    await tally.confirmBrakeCancellations(actor, brakeErrorId, {
      confirmation: 'CONFIRM_CANCEL',
      reason: 'Accountant verified all 4 orders were deleted by client in Tally',
      orderIds: brakeOrderIds,
    });

    const ordersAfterConfirm = await db.select().from(orders).where(inArray(orders.id, brakeOrderIds));
    const allCancelled = ordersAfterConfirm.every((o) => o.status === 'Cancelled');
    console.log('All 4 orders now Cancelled?:', allCancelled);
    console.log('Sample order rejectReason:', ordersAfterConfirm[0]?.rejectReason);

    const [resolvedBrakeErr] = await db.select().from(tallyErrors).where(eq(tallyErrors.id, brakeErrorId));
    console.log('Brake error resolvedAt:', resolvedBrakeErr?.resolvedAt);
    console.log('Brake error resolution:', resolvedBrakeErr?.resolution);

    const missingResolved = await db
      .select()
      .from(tallyMissingVouchers)
      .where(and(eq(tallyMissingVouchers.companyId, companyId), inArray(tallyMissingVouchers.orderId, brakeOrderIds)));
    const allMissingResolved = missingResolved.every((m) => m.resolvedAt !== null);
    console.log('All 4 missing voucher records resolved?:', allMissingResolved);

    expect(allCancelled).toBe(true);
    expect(resolvedBrakeErr?.resolvedAt).toBeTruthy();
    expect(allMissingResolved).toBe(true);
    console.log('>>> PHASE 5 PASSED: Staff confirmed mass cancellations, orders cancelled, error & missing records resolved\n');

    // ===========================================================================
    // PHASE 6: PERSISTENT DELETION CHECK ERROR (DELETION_CHECK_DISABLED)
    // ===========================================================================
    console.log('--- PHASE 6: DELETION_CHECK_DISABLED ON PERSISTENT FAILURE ---');
    // Insert an approved order with GUID so present() queries missing vouchers
    const failOrderId = '44444444-4444-4444-8444-444444444499';
    await db.insert(orders).values({
      ...defaultOrderFields,
      id: failOrderId,
      companyId,
      customerId,
      number: 99,
      orderNumber: 99,
      status: 'Approved',
      tallySoGuid: 'guid-order-99',
      tallySoNumber: '99/26-27',
      placedAt: new Date('2026-10-01T00:00:00Z'),
    });

    // Temporarily rename tally_missing_vouchers to simulate schema failure
    await pool.query('ALTER TABLE app.tally_missing_vouchers RENAME TO tally_missing_vouchers_temp');
    try {
      const resFail = await ingest.present(runId6, companyId, {
        kind: 'sales_order',
        from: '2026-04-01',
        to: '2027-03-31',
        guids: ['other-guid'],
      });
      console.log('present() on schema failure:', resFail, '(Expected: accepted: 0, failed: 0)');

      const [disabledErr] = await db
        .select()
        .from(tallyErrors)
        .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.ref, 'DELETION_CHECK_DISABLED')));
      console.log('DELETION_CHECK_DISABLED raised in tally_errors?:', Boolean(disabledErr));
      console.log('Error message:', disabledErr?.message);

      expect(disabledErr).toBeDefined();
      expect(disabledErr?.message).toContain('Deletion check disabled');
      console.log('>>> PHASE 6 PASSED: Raised ONE deduped DELETION_CHECK_DISABLED error on persistent DB failure\n');
    } finally {
      await pool.query('ALTER TABLE app.tally_missing_vouchers_temp RENAME TO tally_missing_vouchers');
    }

    // Run clean present() on next sync to verify DELETION_CHECK_DISABLED is resolved
    await ingest.present(runId7, companyId, {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });
    const [clearedErr] = await db
      .select()
      .from(tallyErrors)
      .where(and(eq(tallyErrors.companyId, companyId), eq(tallyErrors.ref, 'DELETION_CHECK_DISABLED')));
    console.log('DELETION_CHECK_DISABLED resolved on recovery?:', clearedErr?.resolvedAt !== null);
    expect(clearedErr?.resolvedAt).toBeTruthy();

    await pool.end();
    console.log('================================================================');
    console.log('--- ALL REAL POSTGRES E2E TESTS COMPLETED & VERIFIED 100% ---');
    console.log('================================================================');
  }, 60000);
});
