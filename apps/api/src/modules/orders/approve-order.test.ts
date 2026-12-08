import { randomInt } from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module.js';
import { OrdersService } from './orders.service.js';
import { DB } from '../../database/database.module.js';
import type { Db } from '../../database/client.js';
import { companies, customers, customerCompanies, products, orders, orderItems, tallyOutbox } from '../../database/schema/index.js';
import { eq, and, sql } from 'drizzle-orm';
import type { AuthUser } from '../../common/auth/decorators.js';
import { orderDetailSchema } from '@cz/contracts';

describe('Order Approval Flow & Incident Reproduction', () => {
  let moduleRef: TestingModule;
  let ordersService: OrdersService;
  let db: Db;
  let companyId: string;
  let customerId: string;
  let productId: string;
  let orderId: string;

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

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    ordersService = moduleRef.get(OrdersService);
    db = moduleRef.get<Db>(DB);

    // 1. Get test company (Centuary Processing Mill)
    const [co] = await db.select().from(companies).where(eq(companies.id, '00000000-0000-4000-8000-000000000001'));
    companyId = co.id;
    adminUser.companyId = companyId;

    // 2. Find customer KVR Garments or first customer
    const [cust] = await db.select().from(customers).where(eq(customers.business, 'KVR Garments'));
    if (cust) {
      customerId = cust.id;
    } else {
      const [firstCust] = await db.select().from(customers).limit(1);
      customerId = firstCust.id;
    }

    // Ensure customer has customerCompanies row with empty tallyGuid (to trigger ledger enqueue)
    await db
      .update(customerCompanies)
      .set({ tallyGuid: null })
      .where(and(eq(customerCompanies.customerId, customerId), eq(customerCompanies.companyId, companyId)));

    // 3. Find product
    const [prod] = await db.select().from(products).limit(1);
    productId = prod.id;
    // Clear tallyGuid to trigger stock_item enqueue
    await db.update(products).set({ tallyGuid: null }).where(eq(products.id, productId));

    // 4. Create an order in 'Pending Approval' state
    const orderNumber = randomInt(100000, 900000);
    const [createdOrder] = await db
      .insert(orders)
      .values({
        companyId,
        customerId,
        number: orderNumber,
        status: 'Pending Approval',
        version: 1,
        placedBy: 'Suresh',
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery',
        transport: "Customer's own transporter",
        deliveryPlace: 'Salem',
        remarks: 'Test approval',
        subtotal: 24000,
        discountPct: 0,
        discount: 0,
        proformaDiscount: 0,
        taxable: 24000,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 24000,
      })
      .returning();
    orderId = createdOrder.id;

    await db.insert(orderItems).values({
      orderId,
      productId,
      position: 0,
      qty: 200,
      price: 120,
      gstRate: 0,
    });
  });

  afterAll(async () => {
    if (companyId) {
      await db.update(companies).set({ offlineSyncV2: false }).where(eq(companies.id, companyId));
    }
    if (orderId) {
      await db.update(orders).set({ status: 'Cancelled' }).where(eq(orders.id, orderId));
    }
    // Clean up test index if left behind
    await db.execute(sql`DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;`);
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it('proves origin/main ON CONFLICT query fails without tally_outbox_pending_status_idx and succeeds with it', async () => {
    await db.execute(sql`DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;`);
    const testRef = '00000000-0000-0000-0000-000000000099';

    // origin/main executes this exact query without order_id is null in the target predicate:
    const originMainQuery = sql`
      INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, payload)
      VALUES (${companyId}, 'ledger', ${testRef}, 'upsert', '{}'::jsonb)
      ON CONFLICT (company_id, kind, ref_id) WHERE status = 'pending'
      DO UPDATE SET action = 'upsert', updated_at = now();
    `;

    // 1. Without index: fails with 42P10
    let thrownError: any = null;
    try {
      await db.execute(originMainQuery);
    } catch (err: any) {
      thrownError = err;
    }
    expect(thrownError).not.toBeNull();
    const causeMsg = thrownError?.cause?.message || thrownError?.message || '';
    expect(causeMsg).toContain('there is no unique or exclusion constraint matching the ON CONFLICT specification');

    // 2. With index: succeeds
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
      ON app.tally_outbox (company_id, kind, ref_id)
      WHERE (status = 'pending');
    `);
    await expect(db.execute(originMainQuery)).resolves.toBeDefined();

    // Clean up test row
    await db.execute(sql`DELETE FROM app.tally_outbox WHERE ref_id = ${testRef};`);
  });

  it('proves that with tally_outbox_pending_status_idx present, a second pending event for the same order in v2 throws unique violation (BLOCKER)', async () => {
    // Ensure index is present
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
      ON app.tally_outbox (company_id, kind, ref_id)
      WHERE (status = 'pending');
    `);

    // Clean outbox for orderId first
    await db.execute(sql`DELETE FROM app.tally_outbox WHERE ref_id = ${orderId};`);

    // Event 1 (create)
    await db.insert(tallyOutbox).values({
      companyId,
      orderId,
      kind: 'sales_order',
      refId: orderId,
      action: 'create',
      eventSeq: 1,
      eventType: 'create',
      tallyGuid: orderId,
      status: 'pending',
      payload: {},
    });

    // Event 2 (alter for same order while event 1 is still pending):
    // MUST FAIL with duplicate key violation because tally_outbox_pending_status_idx lacks order_id IS NULL predicate!
    let dupError: any = null;
    try {
      await db.insert(tallyOutbox).values({
        companyId,
        orderId,
        kind: 'sales_order',
        refId: orderId,
        action: 'upsert',
        eventSeq: 2,
        eventType: 'alter',
        tallyGuid: orderId,
        status: 'pending',
        payload: {},
      });
    } catch (err: any) {
      dupError = err;
    }
    expect(dupError).not.toBeNull();
    const causeMsg = dupError?.cause?.message || dupError?.message || '';
    expect(causeMsg).toContain('duplicate key value violates unique constraint');
    expect(causeMsg).toContain('tally_outbox_pending_status_idx');

    // Clean up
    await db.execute(sql`DELETE FROM app.tally_outbox WHERE ref_id = ${orderId};`);
  });

  it('proves that without tally_outbox_pending_status_idx, sequential events for the same order in v2 succeed', async () => {
    // Drop the compatibility index
    await db.execute(sql`DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;`);

    // Clean outbox for orderId first
    await db.execute(sql`DELETE FROM app.tally_outbox WHERE ref_id = ${orderId};`);

    // Event 1 (create)
    await db.insert(tallyOutbox).values({
      companyId,
      orderId,
      kind: 'sales_order',
      refId: orderId,
      action: 'create',
      eventSeq: 1,
      eventType: 'create',
      tallyGuid: orderId,
      status: 'pending',
      payload: {},
    });

    // Event 2 (alter) succeeds cleanly because tally_outbox_pending_key has (order_id IS NULL) predicate
    await expect(
      db.insert(tallyOutbox).values({
        companyId,
        orderId,
        kind: 'sales_order',
        refId: orderId,
        action: 'upsert',
        eventSeq: 2,
        eventType: 'alter',
        tallyGuid: orderId,
        status: 'pending',
        payload: {},
      }),
    ).resolves.toBeDefined();

    // Clean up
    await db.execute(sql`DELETE FROM app.tally_outbox WHERE ref_id = ${orderId};`);
  });

  it('approves the order successfully when offlineSyncV2 is false on this branch', async () => {
    await db.update(companies).set({ offlineSyncV2: false }).where(eq(companies.id, companyId));
    const result = await ordersService.approve(adminUser, orderId, 1);
    expect(result).toBeDefined();
    expect(result.status).toBe('Approved');
    expect(result.ref).toMatch(/^\d+\/\d{2}-\d{2}$/);
    expect(() => orderDetailSchema.parse(result)).not.toThrow();
  });

  it('approves an order successfully when offlineSyncV2 is true on this branch', async () => {
    await db.update(companies).set({ offlineSyncV2: true }).where(eq(companies.id, companyId));
    
    // Create another pending order
    const orderNumber2 = randomInt(100000, 900000);
    const [createdOrder2] = await db
      .insert(orders)
      .values({
        companyId,
        customerId,
        number: orderNumber2,
        status: 'Pending Approval',
        version: 1,
        placedBy: 'Suresh',
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery',
        transport: "Customer's own transporter",
        deliveryPlace: 'Salem',
        remarks: 'Test approval v2',
        subtotal: 24000,
        discountPct: 0,
        discount: 0,
        proformaDiscount: 0,
        taxable: 24000,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 24000,
      })
      .returning();

    await db.insert(orderItems).values({
      orderId: createdOrder2.id,
      productId,
      position: 0,
      qty: 200,
      price: 120,
      gstRate: 0,
    });

    const result2 = await ordersService.approve(adminUser, createdOrder2.id, 1);
    expect(result2).toBeDefined();
    expect(result2.status).toBe('Approved');
    expect(result2.ref).toMatch(/^\d+\/\d{2}-\d{2}$/);
    expect(() => orderDetailSchema.parse(result2)).not.toThrow();

    // Clean up
    await db.update(orders).set({ status: 'Cancelled' }).where(eq(orders.id, createdOrder2.id));
  });
});
