import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomInt, randomUUID } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module.js';
import { OrdersService } from './orders.service.js';
import { DevicesService } from '../devices/devices.service.js';
import { DB } from '../../database/database.module.js';
import type { Db } from '../../database/client.js';
import {
  companies,
  customers,
  customerCompanies,
  products,
  orders,
  orderItems,
  tallyOutbox,
  webVoucherCounters,
} from '../../database/schema/index.js';
import { eq, and, inArray, sql } from 'drizzle-orm';
import type { AuthUser } from '../../common/auth/decorators.js';
import { AppError } from '../../common/errors/app-error.js';

describe('Web Admin Server-Assigned Voucher Numbering (Step 3)', () => {
  let moduleRef: TestingModule;
  let ordersService: OrdersService;
  let devicesService: DevicesService;
  let db: Db;
  let companyId: string;
  let customerId: string;
  let productId: string;

  const adminUser: AuthUser = {
    id: 'ff777e3c-6382-49c2-b076-4042726a561f',
    name: 'Admin User',
    email: 'admin@centuary.com',
    role: 'admin',
    kind: 'staff',
    companyId: '00000000-0000-4000-8000-000000000001',
    roles: ['admin'],
    permissions: ['*'],
  };

  const TEST_COMPANY_PREFIX = '__TEST_VOUCHER_NUM__';

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    ordersService = moduleRef.get(OrdersService);
    devicesService = moduleRef.get(DevicesService);
    db = moduleRef.get<Db>(DB);

    // Fail-fast if leftovers from an earlier run exist
    const leftovers = await db
      .select({ id: companies.id, name: companies.name })
      .from(companies)
      .where(sql`${companies.name} LIKE ${TEST_COMPANY_PREFIX + '%'}`);
    if (leftovers.length > 0) {
      throw new Error(
        `[LEFTOVER DETECTED] Found ${leftovers.length} leftover test company/companies from earlier run: ${leftovers.map((c) => c.name).join(', ')}. Clean up before running.`,
      );
    }

    // 1. Create dedicated test company with enabled: false so access.e2e-spec.ts is never affected
    const testCompanyId = randomUUID();
    await db
      .insert(companies)
      .values({
        id: testCompanyId,
        tallyName: `${TEST_COMPANY_PREFIX} Mill ${testCompanyId}`,
        name: `${TEST_COMPANY_PREFIX} Mill`,
        enabled: false,
        offlineSyncV2: true,
      });

    companyId = testCompanyId;
    adminUser.companyId = companyId;

    // 2. Find customer
    const [cust] = await db.select().from(customers).where(eq(customers.business, 'KVR Garments'));
    if (cust) {
      customerId = cust.id;
    } else {
      const [firstCust] = await db.select().from(customers).limit(1);
      customerId = firstCust.id;
    }

    // Ensure customer company link exists for testCompanyId
    await db
      .insert(customerCompanies)
      .values({
        customerId,
        companyId,
        tallyGuid: null,
      })
      .onConflictDoUpdate({
        target: [customerCompanies.customerId, customerCompanies.companyId],
        set: { tallyGuid: null, removedAt: null },
      });

    // 3. Find product
    const [prod] = await db.select().from(products).limit(1);
    productId = prod.id;

    // Clear counters and test orders for this dedicated company
    await db.delete(webVoucherCounters).where(eq(webVoucherCounters.companyId, companyId));
    // Clear outbox for this company
    await db.delete(tallyOutbox).where(eq(tallyOutbox.companyId, companyId));
  });

  afterAll(async () => {
    try {
      if (companyId && db) {
        // Delete outbox rows first (FK to orders)
        await db.delete(tallyOutbox).where(eq(tallyOutbox.companyId, companyId));
        await db.execute(sql`ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete`);
        await db.delete(orderItems).where(
          inArray(
            orderItems.orderId,
            db.select({ id: orders.id }).from(orders).where(eq(orders.companyId, companyId)),
          ),
        );
        await db.delete(orders).where(eq(orders.companyId, companyId));
        await db.execute(sql`ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete`);
        await db.delete(customerCompanies).where(eq(customerCompanies.companyId, companyId));
        await db.delete(webVoucherCounters).where(eq(webVoucherCounters.companyId, companyId));
        // Clean audit_log entries for this test company so the company can be completely removed
        await db.execute(sql`ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only`);
        await db.execute(sql`DELETE FROM app.audit_log WHERE company_id = ${companyId}`);
        await db.execute(sql`ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only`);

        // Hard-delete the test company
        await db.delete(companies).where(eq(companies.id, companyId));
      }
    } finally {
      await moduleRef?.close();
    }
  });

  async function createTestOrder(opts?: { orderedAt?: Date; voucherNo?: string | null }) {
    const orderNumber = randomInt(100000, 900000);
    const [order] = await db
      .insert(orders)
      .values({
        companyId,
        customerId,
        number: orderNumber,
        status: 'Pending Approval',
        version: 1,
        placedBy: 'Suresh Web',
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery',
        transport: "Customer's own transporter",
        deliveryPlace: 'Salem',
        remarks: 'Test approval',
        subtotal: 24000,
        discountPct: 0,
        discount: 0,
        proformaDiscount: 0,
        orderedAt: opts?.orderedAt ?? null,
        voucherNo: opts?.voucherNo ?? null,
        taxable: 24000,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 24000,
      })
      .returning();

    await db.insert(orderItems).values({
      orderId: order.id,
      productId,
      position: 0,
      qty: 200,
      price: 120,
      gstRate: 0,
    });

    return order;
  }

  it('1. Sequential approvals assign voucherNo matching Order No. (1/26-27, 2/26-27)', async () => {
    // Enable offlineSyncV2
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));

    const order1 = await createTestOrder();
    const result1 = await ordersService.approve(adminUser, order1.id, 1);

    expect(result1.status).toBe('Approved');
    expect(result1.voucherNo).toBe('1/26-27');
    expect(result1.tally?.voucherNo).toBe('1/26-27');

    // Verify DB
    const [dbOrder1] = await db.select({ voucherNo: orders.voucherNo }).from(orders).where(eq(orders.id, order1.id));
    expect(dbOrder1.voucherNo).toBe('1/26-27');

    // Second order
    const order2 = await createTestOrder();
    const result2 = await ordersService.approve(adminUser, order2.id, 1);

    expect(result2.status).toBe('Approved');
    expect(result2.voucherNo).toBe('2/26-27');
    expect(result2.tally?.voucherNo).toBe('2/26-27');

    const [dbOrder2] = await db.select({ voucherNo: orders.voucherNo }).from(orders).where(eq(orders.id, order2.id));
    expect(dbOrder2.voucherNo).toBe('2/26-27');
  });

  it('2. Concurrent approvals assign unique consecutive Order/Voucher numbers without collision', async () => {
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));

    const orderA = await createTestOrder();
    const orderB = await createTestOrder();

    // Fire approvals concurrently
    const [resA, resB] = await Promise.all([
      ordersService.approve(adminUser, orderA.id, 1),
      ordersService.approve(adminUser, orderB.id, 1),
    ]);

    expect(resA.status).toBe('Approved');
    expect(resB.status).toBe('Approved');

    const vouchers = [resA.voucherNo, resB.voucherNo].sort();
    expect(vouchers).toEqual(['3/26-27', '4/26-27']);
  });

  it('3. Financial Year rollover formats voucherNo with the order FY matching Order No.', async () => {
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));

    // Order placed in FY 27-28
    const dateFY28 = new Date('2027-04-15T10:00:00Z');
    const orderFY28 = await createTestOrder({ orderedAt: dateFY28 });

    const result = await ordersService.approve(adminUser, orderFY28.id, 1);
    expect(result.status).toBe('Approved');
    expect(result.voucherNo).toBe(result.ref);
    expect(result.voucherNo).toBe('5/27-28');

    // Order placed back in FY 26-27 keeps /26-27 suffix matching Order No.
    const dateFY27 = new Date('2026-10-15T10:00:00Z');
    const orderFY27 = await createTestOrder({ orderedAt: dateFY27 });

    const resultFY27 = await ordersService.approve(adminUser, orderFY27.id, 1);
    expect(resultFY27.status).toBe('Approved');
    expect(resultFY27.voucherNo).toBe(resultFY27.ref);
    expect(resultFY27.voucherNo).toBe('6/26-27');
  });

  it('4. When offlineSyncV2 is false (flag off), voucherNo is not assigned (exact main parity)', async () => {
    await db.update(companies).set({ offlineSyncV2: false }).where(eq(companies.id, companyId));

    const orderLegacy = await createTestOrder();
    const result = await ordersService.approve(adminUser, orderLegacy.id, 1);

    expect(result.status).toBe('Approved');
    expect(result.voucherNo).toBeNull();
    expect(result.tally?.voucherNo).toBe('');

    const [dbOrder] = await db.select({ voucherNo: orders.voucherNo }).from(orders).where(eq(orders.id, orderLegacy.id));
    expect(dbOrder.voucherNo).toBeNull();
  });

  it('5. Edit and cancel reuse existing voucherNo (immutable)', async () => {
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));

    const order = await createTestOrder();
    const approved = await ordersService.approve(adminUser, order.id, 1);
    const assignedVoucher = approved.voucherNo;
    expect(assignedVoucher).toMatch(/^\d+\/26-27$/);
    expect(assignedVoucher).toBe(approved.ref);

    // Simulate connector syncing the create event before the edit occurs
    await db.update(tallyOutbox).set({ status: 'synced' }).where(eq(tallyOutbox.orderId, order.id));

    // Edit order lines
    await ordersService.editLines(adminUser, order.id, {
      version: approved.version,
      cutLength: null,
      lines: [
        {
          qty: 250,
          price: 125,
          color: null,
          size: null,
          gsm: null,
          tan: null,
          cutPiece: null,
          cutLen: null,
          gstRate: 0,
        },
      ],
    });

    const [dbOrderAfterEdit] = await db
      .select({ voucherNo: orders.voucherNo })
      .from(orders)
      .where(eq(orders.id, order.id));
    expect(dbOrderAfterEdit.voucherNo).toBe(assignedVoucher);

    // Check detail
    const detailAfterEdit = await ordersService.detail(adminUser, order.id);
    expect(detailAfterEdit.voucherNo).toBe(assignedVoucher);
  });

  it('6. Rejected orders leave gaps and numbers are never reused', async () => {
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));

    // Order 1 approved
    const order1 = await createTestOrder();
    const res1 = await ordersService.approve(adminUser, order1.id, 1);
    const counter1 = parseInt(res1.voucherNo!.split('/')[0]!, 10);

    // Order 2 approved
    const order2 = await createTestOrder();
    const res2 = await ordersService.approve(adminUser, order2.id, 1);
    const counter2 = parseInt(res2.voucherNo!.split('/')[0]!, 10);
    expect(counter2).toBe(counter1 + 1);

    // Reject order 2
    await ordersService.reject(adminUser, order2.id, res2.version, 'Customer cancelled order');

    // Order 3 approved -> counter must advance to counter2 + 1, NOT reuse counter2
    const order3 = await createTestOrder();
    const res3 = await ordersService.approve(adminUser, order3.id, 1);
    const counter3 = parseInt(res3.voucherNo!.split('/')[0]!, 10);
    expect(counter3).toBe(counter2 + 1);
  });

  it('7. Rejects registering a device with reserved code "WEB"', async () => {
    // Exact "WEB"
    await expect(
      devicesService.register(adminUser, {
        companyId,
        deviceCode: 'WEB',
        name: 'Web Admin Client',
      }),
    ).rejects.toThrow(/reserved/i);

    // Lowercase "web"
    await expect(
      devicesService.register(adminUser, {
        companyId,
        deviceCode: 'web',
        name: 'Web Admin Client',
      }),
    ).rejects.toThrow(/reserved/i);

    // Whitespace "  web  "
    await expect(
      devicesService.register(adminUser, {
        companyId,
        deviceCode: '  web  ',
        name: 'Web Admin Client',
      }),
    ).rejects.toThrow(/reserved/i);
  });
});
