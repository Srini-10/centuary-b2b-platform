import { describe, expect, it, vi } from 'vitest';
import { OrdersService } from './orders.service.js';

const getTableName = (t: unknown) => {
  const row = t as Record<PropertyKey, unknown> | undefined;
  return (row?.[Symbol.for('drizzle:Name')] as string | undefined) ?? '';
};

const actor = {
  kind: 'staff',
  id: 'admin-1',
  role: 'admin',
  name: 'Suresh',
  companyId: 'comp-1',
  companyIds: ['comp-1'],
  sessionId: 'sess-1',
  mustChangePassword: false,
  partyId: null,
} as never;

describe('OrdersService.editLines add/remove/update', () => {
  function setup(orderStatus: 'Pending Approval' | 'Approved' = 'Pending Approval', tallySoGuid: string | null = null) {
    const order = {
      id: 'ord-40',
      companyId: 'comp-1',
      customerId: 'cust-1',
      number: 40,
      orderNumber: null,
      status: orderStatus,
      withdrawnAt: null,
      proformaPct: 0,
      cutLength: 10,
      cgst: 0,
      sgst: 0,
      igst: 0,
      subtotal: 60000,
      discount: 0,
      proformaDiscount: 0,
      taxable: 60000,
      total: 60000,
      version: 1,
      tallySoGuid,
      tallySoNumber: null,
      orderedAt: null,
      placedAt: new Date('2026-11-18T10:00:00Z'),
    };
    const items = [
      { id: 'item-1', orderId: 'ord-40', position: 0, productId: 'prod-1', qty: 300, price: 120, gstRate: 5, lineStatus: 'approved', tan: 10, cutPiece: 30, cutLen: null },
      { id: 'item-2', orderId: 'ord-40', position: 1, productId: 'prod-2', qty: 200, price: 120, gstRate: 5, lineStatus: 'approved', tan: null, cutPiece: null, cutLen: 30 },
    ];
    const catalog = [
      { id: 'prod-3', companyId: 'comp-1', active: true, deletedAt: null, price: 150, gstRate: 5, name: 'Test 15' },
    ];
    const deleted: unknown[] = [];
    const updatedItems: Record<string, unknown>[] = [];
    const insertedItems: Record<string, unknown>[] = [];
    const outboxInserts: Record<string, unknown>[] = [];

    const makeChain = (rowsFn: () => unknown[]) => {
      const p = Promise.resolve().then(rowsFn) as unknown as Record<string, unknown> & Promise<unknown[]>;
      p.where = vi.fn().mockImplementation(() => p);
      p.for = vi.fn().mockImplementation(() => p);
      p.orderBy = vi.fn().mockImplementation(() => p);
      p.limit = vi.fn().mockImplementation(() => p);
      p.innerJoin = vi.fn().mockImplementation(() => p);
      return p;
    };

    const tx = {
      select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
        from: vi.fn().mockImplementation((table: unknown) => {
          const name = getTableName(table);
          if (name === 'orders') return makeChain(() => [order]);
          if (name === 'order_items') {
            if (fields && 'qty' in fields) {
              // Simulate updated order_items rows for restate()
              return makeChain(() => [{ qty: 360, price: 125, gstRate: 5, lineStatus: 'approved' }, { qty: 150, price: 150, gstRate: 5, lineStatus: 'approved' }]);
            }
            return makeChain(() => items);
          }
          if (name === 'products') return makeChain(() => catalog);
          if (name === 'invoices') return makeChain(() => []);
          if (name === 'tally_outbox') return makeChain(() => []);
          return makeChain(() => []);
        }),
      })),
      update: vi.fn().mockImplementation((table: unknown) => ({
        set: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          const name = getTableName(table);
          if (name === 'order_items') updatedItems.push(vals);
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
      delete: vi.fn().mockImplementation((table: unknown) => ({
        where: vi.fn().mockImplementation((cond: unknown) => {
          deleted.push({ table: getTableName(table), cond });
          return Promise.resolve([]);
        }),
      })),
      insert: vi.fn().mockImplementation((table: unknown) => ({
        values: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          const name = getTableName(table);
          if (name === 'order_items') insertedItems.push(vals);
          if (name === 'tally_outbox') outboxInserts.push(vals);
          const p = Promise.resolve([]) as unknown as Promise<unknown[]> & { onConflictDoUpdate: () => Promise<unknown[]> };
          p.onConflictDoUpdate = vi.fn().mockResolvedValue([]);
          return p;
        }),
      })),
      execute: vi.fn().mockResolvedValue({ rows: [] }),
    };

    const db = { transaction: vi.fn().mockImplementation((fn: (t: unknown) => Promise<unknown>) => fn(tx)) };
    const repo = { detail: vi.fn().mockResolvedValue({ id: 'ord-40' }) };
    const audit = { record: vi.fn().mockResolvedValue(undefined) };
    const service = new OrdersService(db as never, repo as never, {} as never, audit as never, {} as never);
    return { service, deleted, updatedItems, insertedItems, outboxInserts, repo };
  }

  it('removes item-1, keeps/updates item-2 at position 0 via temp negative slot, adds prod-3 at position 1, and queues outbox upsert if synced', async () => {
    const { service, deleted, updatedItems, insertedItems, outboxInserts } = setup('Approved', 'so-guid-1');

    await service.editLines(actor, 'ord-40', {
      version: 1,
      cutLength: null,
      lines: [
        { id: 'item-2', qty: 360, price: 125, tan: 12, cutPiece: 30, cutLen: null },
        { productId: 'prod-3', qty: 150, price: 150, tan: 5, cutPiece: 30, cutLen: null },
      ],
    });

    expect(deleted).toHaveLength(1);
    expect(updatedItems).toEqual([
      { position: -1 },
      { position: 0, qty: 360, price: 125, tan: 12, cutPiece: 30, cutLen: null },
    ]);
    expect(insertedItems[0]).toMatchObject({
      orderId: 'ord-40',
      position: 1,
      productId: 'prod-3',
      qty: 150,
      price: 150,
      gstRate: 5,
      tan: 5,
      cutPiece: 30,
      lineStatus: 'approved',
    });
    expect(outboxInserts).toHaveLength(1);
  });

  it('keeps legacy positional edits working without id or productId', async () => {
    const { service, deleted, updatedItems, insertedItems } = setup('Pending Approval', null);

    await service.editLines(actor, 'ord-40', {
      version: 1,
      cutLength: 10,
      lines: [
        { qty: 310, price: 120 },
        { qty: 210, price: 120 },
      ],
    });

    expect(deleted).toHaveLength(0);
    expect(insertedItems).toHaveLength(0);
    expect(updatedItems).toEqual([
      { qty: 310, price: 120 },
      { qty: 210, price: 120 },
    ]);
  });

  it('rejects unknown item id as stale version conflict', async () => {
    const { service } = setup('Pending Approval', null);

    await expect(
      service.editLines(actor, 'ord-40', {
        version: 1,
        cutLength: null,
        lines: [{ id: '99999999-9999-4999-8999-999999999999', qty: 100, price: 100 }],
      }),
    ).rejects.toThrow('This order changed since you opened it.');
  });
});
