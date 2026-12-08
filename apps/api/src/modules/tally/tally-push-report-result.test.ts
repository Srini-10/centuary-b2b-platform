import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { orders, tallyOutbox } from '../../database/schema/index.js';
import type { TallyIngestService } from './tally-ingest.service.js';
import { TallyPushService } from './tally-push.service.js';

interface OutboxState {
  id: string;
  companyId: string;
  orderId: string | null;
  kind: string;
  refId: string;
  eventSeq: number;
  eventType: string;
  tallyGuid: string;
  status: string;
  retryCount: number;
  claimedBy: string | null;
  claimedUntil: Date | null;
  syncedAt: Date | null;
  tallyAlterid: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  nextRetryAt: Date | null;
  updatedAt: Date;
}

interface OrderState {
  id: string;
  syncStatus: string;
  tallySoGuid: string | null;
  tallySoNumber: string | null;
  tallySoRef: string | null;
  voucherNo: string | null;
  orderNumber: number | null;
  orderedAt: Date | null;
  placedAt: Date;
  tallySoAlterId: number | null;
  tallySoSyncedAt: Date | null;
}

const dialect = new PgDialect();

function queryParams(cond: SQL): unknown[] {
  return dialect.sqlToQuery(cond).params;
}

/**
 * In-memory PostgreSQL-like transactional harness supporting:
 * - snapshot/rollback on thrown error inside `db.transaction`
 * - per-row `.for('update')` mutex queuing to test concurrent settlement calls
 * - injectable failure hook on `orders` update
 */
function createTransactionalDb(initial: {
  outbox: OutboxState[];
  orders: OrderState[];
  failOrderUpdate?: () => Error | null;
}) {
  let state = {
    outbox: initial.outbox.map((r) => ({ ...r })),
    orders: initial.orders.map((o) => ({ ...o })),
  };
  let orderUpdateCount = 0;
  let txChain = Promise.resolve();
  const events: string[] = [];

  function buildHandle(current: typeof state, lockOrder: () => Promise<void>) {
    return {
      select: (fields?: Record<string, unknown>) => ({
        from: (table: unknown) => ({
          where: (cond: SQL) => {
            const run = async (withLock: boolean) => {
              if (withLock) await lockOrder();
              const params = queryParams(cond);
              if (table === tallyOutbox) {
                if (fields && Object.keys(fields).length === 1 && 'id' in fields) {
                  const orderId = params[0] as string;
                  const ignored = params.slice(1).filter((v): v is string => typeof v === 'string');
                  return current.outbox
                    .filter((r) => r.orderId === orderId && !ignored.includes(r.status))
                    .map((r) => ({ id: r.id }));
                }
                const targetId = params[0] as string;
                const found = current.outbox.find((r) => r.id === targetId);
                return found ? [found] : [];
              }
              if (table === orders) {
                const orderId = params[0] as string;
                const found = current.orders.find((o) => o.id === orderId);
                return found ? [found] : [];
              }
              return [];
            };
            return {
              then: <T>(onFulfilled?: (rows: unknown[]) => T | PromiseLike<T>, onRejected?: (err: unknown) => T | PromiseLike<T>) =>
                run(false).then(onFulfilled, onRejected),
              for: (_mode: string) => run(true),
            };
          },
        }),
      }),
      update: (table: unknown) => ({
        set: (patch: Record<string, unknown>) => ({
          where: async (cond: SQL) => {
            const params = queryParams(cond);
            const id = params[0] as string;
            if (table === tallyOutbox) {
              const row = current.outbox.find((r) => r.id === id);
              if (row) Object.assign(row, patch);
              events.push(`update:outbox:${String(patch.status ?? '')}`);
            } else if (table === orders) {
              orderUpdateCount += 1;
              const injected = initial.failOrderUpdate?.();
              if (injected) throw injected;
              const ord = current.orders.find((o) => o.id === id);
              if (ord) Object.assign(ord, patch);
              events.push(`update:orders:${String(patch.syncStatus ?? '')}`);
            }
          },
        }),
      }),
    };
  }

  const db = {
    ...buildHandle(state, async () => undefined),
    transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      // Simulate PostgreSQL row-level serialization for transactions updating the locked row.
      const prev = txChain;
      let release!: () => void;
      txChain = new Promise<void>((resolve) => {
        release = resolve;
      });
      await prev;

      const working = {
        outbox: state.outbox.map((r) => ({ ...r })),
        orders: state.orders.map((o) => ({ ...o })),
      };
      let released = false;
      const unlockOnce = () => {
        if (!released) {
          released = true;
          release();
        }
      };
      const tx = buildHandle(working, async () => {
        await Promise.resolve();
      });
      try {
        const result = await fn(tx);
        state = working;
        events.push('tx:commit');
        return result;
      } catch (err) {
        events.push('tx:rollback');
        throw err;
      } finally {
        unlockOnce();
      }
    },
    snapshot: () => state,
    orderUpdateCount: () => orderUpdateCount,
    events,
  };

  return db;
}

const COMPANY_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ORDER_1 = '33333333-3333-4333-8333-333333333333';
const OUTBOX_1 = '44444444-4444-4444-8444-444444444444';

function baseOutbox(overrides: Partial<OutboxState> = {}): OutboxState {
  return {
    id: OUTBOX_1,
    companyId: COMPANY_A,
    orderId: ORDER_1,
    kind: 'sales_order',
    refId: ORDER_1,
    eventSeq: 1,
    eventType: 'create',
    tallyGuid: ORDER_1,
    status: 'syncing',
    retryCount: 0,
    claimedBy: 'conn-1',
    claimedUntil: new Date(Date.now() + 300_000),
    syncedAt: null,
    tallyAlterid: null,
    errorCode: null,
    errorMessage: null,
    nextRetryAt: null,
    updatedAt: new Date(),
    ...overrides,
  };
}

function baseOrder(overrides: Partial<OrderState> = {}): OrderState {
  return {
    id: ORDER_1,
    syncStatus: 'pending',
    tallySoGuid: null,
    tallySoNumber: null,
    tallySoRef: null,
    voucherNo: null,
    orderNumber: 42,
    orderedAt: new Date('2026-11-20T10:00:00Z'),
    placedAt: new Date('2026-11-20T10:00:00Z'),
    tallySoAlterId: null,
    tallySoSyncedAt: null,
    ...overrides,
  };
}

describe('CPM-004: TallyPushService.reportResult transaction atomicity & concurrency', () => {
  it('rolls back tally_outbox if orders update fails, allowing retry to recover both tables atomically', async () => {
    let failOnce = true;
    const db = createTransactionalDb({
      outbox: [baseOutbox()],
      orders: [baseOrder()],
      failOrderUpdate: () => {
        if (failOnce) {
          failOnce = false;
          return new Error('Simulated connection drop before updating app.orders');
        }
        return null;
      },
    });
    const ingestLog = vi.fn().mockResolvedValue(undefined);
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: ingestLog } as unknown as TallyIngestService,
      {} as never,
    );

    await expect(
      service.reportResult(
        {
          connectorId: 'conn-1',
          outboxId: OUTBOX_1,
          status: 'synced',
          tallyAlterid: 777,
          tallyGuid: 'TALLY-GUID-42',
          tallyVoucherNo: '42/26-27',
          numberingWarning: 'Check numbering method',
        },
        'conn-1',
        COMPANY_A,
      ),
    ).rejects.toThrow('Simulated connection drop');

    // Outbox must NOT be stranded as synced; lease remains valid for retry
    expect(db.events).toContain('tx:rollback');
    expect(db.snapshot().outbox[0]?.status).toBe('syncing');
    expect(db.snapshot().outbox[0]?.claimedBy).toBe('conn-1');
    expect(db.snapshot().orders[0]?.syncStatus).toBe('pending');
    expect(db.snapshot().orders[0]?.tallySoGuid).toBeNull();
    // numberingWarning runs after orders update so it was never committed on rollback
    expect(ingestLog).not.toHaveBeenCalled();

    // Retry settles both tally_outbox and orders atomically and forwards tx to ingest.log
    const retryRes = await service.reportResult(
      {
        connectorId: 'conn-1',
        outboxId: OUTBOX_1,
        status: 'synced',
        tallyAlterid: 777,
        tallyGuid: 'TALLY-GUID-42',
        tallyVoucherNo: '42/26-27',
        numberingWarning: 'Check numbering method',
      },
      'conn-1',
      COMPANY_A,
    );
    expect(retryRes).toEqual({ status: 'synced', retryCount: 0, alreadySettled: false });
    expect(db.snapshot().outbox[0]?.status).toBe('synced');
    expect(db.snapshot().outbox[0]?.claimedBy).toBeNull();
    expect(db.snapshot().orders[0]?.syncStatus).toBe('synced');
    expect(db.snapshot().orders[0]?.tallySoGuid).toBe('TALLY-GUID-42');
    expect(db.snapshot().orders[0]?.tallySoNumber).toBe('42/26-27');
    expect(db.snapshot().orders[0]?.tallySoAlterId).toBe(777);
    expect(ingestLog).toHaveBeenCalledWith(
      null,
      COMPANY_A,
      'sales_order',
      '42/26-27',
      'Check numbering method',
      null,
      expect.objectContaining({ select: expect.any(Function), update: expect.any(Function) }),
    );
  });

  it('rolls back needs_review and terminal failed transitions if orders.syncStatus update throws', async () => {
    let failOnOrder = true;
    const db = createTransactionalDb({
      outbox: [baseOutbox({ retryCount: 4 })],
      orders: [baseOrder()],
      failOrderUpdate: () => (failOnOrder ? new Error('DB timeout') : null),
    });
    const ingestLog = vi.fn().mockResolvedValue(undefined);
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: ingestLog } as unknown as TallyIngestService,
      {} as never,
    );

    await expect(
      service.reportResult(
        { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'needs_review', errorCode: 'LEDGER_MISSING', errorMessage: 'Missing ledger' },
        'conn-1',
        COMPANY_A,
      ),
    ).rejects.toThrow('DB timeout');
    expect(db.snapshot().outbox[0]?.status).toBe('syncing');
    expect(db.snapshot().orders[0]?.syncStatus).toBe('pending');
    expect(ingestLog).not.toHaveBeenCalled();

    failOnOrder = false;
    const failedRes = await service.reportResult(
      { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'failed', errorCode: 'UNKNOWN', errorMessage: '5th fail' },
      'conn-1',
      COMPANY_A,
    );
    expect(failedRes).toEqual({ status: 'failed', retryCount: 5, alreadySettled: false });
    expect(db.snapshot().outbox[0]?.status).toBe('failed');
    expect(db.snapshot().outbox[0]?.retryCount).toBe(5);
    expect(db.snapshot().orders[0]?.syncStatus).toBe('failed');
    expect(ingestLog).toHaveBeenCalledTimes(1);
  });

  it('serializes concurrent duplicate synced reports and handles already-settled idempotently', async () => {
    const db = createTransactionalDb({
      outbox: [baseOutbox()],
      orders: [baseOrder()],
    });
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: vi.fn() } as unknown as TallyIngestService,
      {} as never,
    );

    const [first, second] = await Promise.all([
      service.reportResult(
        { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced', tallyAlterid: 100, tallyGuid: 'G-1', tallyVoucherNo: '42/26-27' },
        'conn-1',
        COMPANY_A,
      ),
      service.reportResult(
        { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced', tallyAlterid: 100, tallyGuid: 'G-1', tallyVoucherNo: '42/26-27' },
        'conn-1',
        COMPANY_A,
      ),
    ]);

    expect([first.alreadySettled, second.alreadySettled].sort()).toEqual([false, true]);
    expect(first.status).toBe('synced');
    expect(second.status).toBe('synced');
    expect(db.snapshot().orders[0]?.syncStatus).toBe('synced');
    expect(db.orderUpdateCount()).toBe(1);

    const replay = await service.reportResult(
      { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced' },
      'conn-1',
      COMPANY_A,
    );
    expect(replay).toEqual({ status: 'synced', retryCount: 0, alreadySettled: true });
    expect(db.orderUpdateCount()).toBe(1);
  });

  it('treats legacy done sibling outbox rows as settled when setting orders.syncStatus', async () => {
    const db = createTransactionalDb({
      outbox: [
        baseOutbox({ id: 'legacy-done-row', eventSeq: 1, status: 'done', claimedBy: null, claimedUntil: null }),
        baseOutbox({ id: OUTBOX_1, eventSeq: 2, eventType: 'alter', status: 'syncing' }),
      ],
      orders: [baseOrder({ syncStatus: 'syncing' })],
    });
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: vi.fn() } as unknown as TallyIngestService,
      {} as never,
    );

    await service.reportResult(
      { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced', tallyAlterid: 202 },
      'conn-1',
      COMPANY_A,
    );
    expect(db.snapshot().orders[0]?.syncStatus).toBe('synced');
  });

  it('keeps orders.syncStatus unchanged while another sibling outbox event remains pending', async () => {
    const db = createTransactionalDb({
      outbox: [
        baseOutbox({ id: OUTBOX_1, eventSeq: 1, eventType: 'create', status: 'syncing' }),
        baseOutbox({ id: 'pending-alter-row', eventSeq: 2, eventType: 'alter', status: 'pending', claimedBy: null, claimedUntil: null }),
      ],
      orders: [baseOrder({ syncStatus: 'syncing' })],
    });
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: vi.fn() } as unknown as TallyIngestService,
      {} as never,
    );

    await service.reportResult(
      { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced', tallyAlterid: 303, tallyGuid: 'TALLY-G-1', tallyVoucherNo: '42/26-27' },
      'conn-1',
      COMPANY_A,
    );
    expect(db.snapshot().orders[0]?.syncStatus).toBe('syncing');
    expect(db.snapshot().orders[0]?.tallySoGuid).toBe('TALLY-G-1');
  });

  it('rejects cross-tenant reportResult and handles not_ready lease release transactionally', async () => {
    const db = createTransactionalDb({
      outbox: [baseOutbox()],
      orders: [baseOrder()],
    });
    const service = new TallyPushService(
      db as unknown as ConstructorParameters<typeof TallyPushService>[0],
      {} as never,
      { log: vi.fn() } as unknown as TallyIngestService,
      {} as never,
    );

    await expect(
      service.reportResult(
        { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'synced' },
        'conn-1',
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      ),
    ).rejects.toMatchObject({ status: 403 });

    const notReady = await service.reportResult(
      { connectorId: 'conn-1', outboxId: OUTBOX_1, status: 'not_ready' },
      'conn-1',
      COMPANY_A,
    );
    expect(notReady).toEqual({ status: 'pending', retryCount: 0, alreadySettled: false, notReady: true });
    expect(db.snapshot().outbox[0]?.claimedBy).toBeNull();
    expect(db.snapshot().outbox[0]?.claimedUntil).toBeNull();
  });
});
