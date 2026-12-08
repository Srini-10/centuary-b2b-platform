import { describe, expect, it, vi } from 'vitest';
import { TallyIngestService } from './tally-ingest.service.js';

const getTableName = (t: any) => t?.[Symbol.for('drizzle:Name')] || (t?._ && t._.name) || '';

function chainQuery(data: any) {
  const p = Promise.resolve(data);
  const obj: any = p;
  obj.where = vi.fn().mockImplementation(() => chainQuery(data));
  obj.limit = vi.fn().mockImplementation(() => chainQuery(data));
  obj.orderBy = vi.fn().mockImplementation(() => chainQuery(data));
  return obj;
}

describe('safer present() logic', () => {
  it('skips present() check if pull run status is Partial or Failed', async () => {
    const loggedMessages: any[] = [];
    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tableName = getTableName(table);
          if (tableName === 'tally_errors') {
            return chainQuery([]);
          }
          if (tableName === 'tally_runs') {
            return chainQuery([{ id: 'prev-run', status: 'Partial' }]);
          }
          return chainQuery([]);
        }),
      })),
    };
    const mockAudit: any = {};
    const mockCredentials: any = {};
    const service = new TallyIngestService(mockDb, mockAudit, mockCredentials);
    vi.spyOn(service as any, 'log').mockImplementation((...args) => {
      loggedMessages.push(args);
      return Promise.resolve();
    });

    const result = await service.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['guid-1'],
    });

    expect(result).toEqual({ accepted: 0, failed: 0 });
    expect(loggedMessages).toContainEqual(
      expect.arrayContaining(['run-1', 'comp-1', 'connector', 'run-1', 'Present check skipped: previous pull run status was Partial'])
    );
  });

  it('skips present() check if pull run encountered active errors', async () => {
    const loggedMessages: any[] = [];
    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tableName = getTableName(table);
          if (tableName === 'tally_errors') {
            return chainQuery([{ id: 'err-1' }]);
          }
          if (tableName === 'tally_runs') {
            return chainQuery([{ id: 'prev-run', status: 'Completed' }]);
          }
          return chainQuery([]);
        }),
      })),
    };
    const mockAudit: any = {};
    const mockCredentials: any = {};
    const service = new TallyIngestService(mockDb, mockAudit, mockCredentials);
    vi.spyOn(service as any, 'log').mockImplementation((...args) => {
      loggedMessages.push(args);
      return Promise.resolve();
    });

    const result = await service.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['guid-1'],
    });

    expect(result).toEqual({ accepted: 0, failed: 0 });
    expect(loggedMessages).toContainEqual(
      expect.arrayContaining(['run-1', 'comp-1', 'connector', 'run-1', 'Present check skipped: pull run encountered active errors'])
    );
  });

  it('skips a slice when Tally returns an empty list while the DB holds GUIDs for that slice', async () => {
    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tableName = getTableName(table);
          if (tableName === 'tally_errors') return chainQuery([]);
          if (tableName === 'tally_runs') return chainQuery([{ id: 'run-1', status: 'Completed' }]);
          if (tableName === 'orders') {
            return chainQuery([
              { id: 'order-1', tallySoGuid: 'guid-1', placedAt: new Date('2026-10-10'), orderNumber: 1, status: 'Approved' },
            ]);
          }
          return chainQuery([]);
        }),
      })),
      update: vi.fn().mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }),
    };
    const mockAudit: any = {};
    const mockCredentials: any = {};
    const service = new TallyIngestService(mockDb, mockAudit, mockCredentials);

    // Mock oddList
    vi.spyOn(service as any, 'oddList').mockResolvedValue({ accepted: 0, failed: 1 });

    const result = await service.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: [], // empty list returned by Tally!
    });

    expect(result).toEqual({ accepted: 0, failed: 1 });
    expect((service as any).oddList).toHaveBeenCalledWith('run-1', 'comp-1', expect.anything(), 1);
  });

  it('persists missing observations in app database across separate service instances and cancels only after 6h threshold', async () => {
    // Shared database state simulating PostgreSQL
    const dbState: {
      runs: Array<{ id: string; status: string }>;
      errors: any[];
      orders: Array<{
        id: string;
        companyId: string;
        tallySoGuid: string;
        placedAt: Date;
        orderNumber: number;
        tallySoNumber: string;
        status: string;
        version: number;
        rejectReason?: string;
      }>;
      missingVouchers: any[];
      events: any[];
    } = {
      runs: [{ id: 'prev-run', status: 'Completed' }],
      errors: [] as any[],
      orders: [
        { id: 'order-1', companyId: 'comp-1', tallySoGuid: 'guid-1', placedAt: new Date('2026-10-10'), orderNumber: 1, tallySoNumber: '1/26-27', status: 'Approved', version: 1, rejectReason: undefined },
      ],
      missingVouchers: [] as any[],
      events: [] as any[],
    };

    const createMockDb = () => ({
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tbl = getTableName(table);
          if (tbl === 'tally_errors') {
            return chainQuery(dbState.errors.filter((e) => !e.resolvedAt));
          }
          if (tbl === 'tally_runs') {
            return chainQuery(dbState.runs);
          }
          if (tbl === 'tally_missing_vouchers') {
            return chainQuery(dbState.missingVouchers.filter((m) => !m.resolvedAt));
          }
          if (tbl === 'orders') {
            return chainQuery(dbState.orders);
          }
          return chainQuery([]);
        }),
      })),
      insert: vi.fn().mockImplementation((table: any) => ({
        values: vi.fn().mockImplementation((val: any) => {
          if (val.guid !== undefined) {
            dbState.missingVouchers.push({ id: `mv-${dbState.missingVouchers.length + 1}`, ...val });
          } else if (val.ref === 'MASS_CANCEL_BRAKE') {
            dbState.errors.push({ id: `err-${dbState.errors.length + 1}`, ...val });
          }
          return Promise.resolve();
        }),
      })),
      update: vi.fn().mockImplementation((table: any) => ({
        set: vi.fn().mockImplementation((val: any) => ({
          where: vi.fn().mockImplementation(() => {
            const tbl = getTableName(table);
            if (tbl === 'tally_missing_vouchers') {
              for (const mv of dbState.missingVouchers) {
                if (val.lastSeenAt) mv.lastSeenAt = val.lastSeenAt;
                if (val.syncCount) mv.syncCount = val.syncCount;
                if (val.resolvedAt) mv.resolvedAt = val.resolvedAt;
                if (val.resolution) mv.resolution = val.resolution;
              }
            } else if (tbl === 'tally_errors') {
              for (const err of dbState.errors) {
                if (val.at) err.at = val.at;
                if (val.message) err.message = val.message;
                if (val.resolvedAt) err.resolvedAt = val.resolvedAt;
              }
            }
            return Promise.resolve();
          }),
        })),
      })),
      transaction: vi.fn().mockImplementation(async (callback) => {
        const tx: any = {
          insert: vi.fn().mockImplementation(() => ({
            values: vi.fn().mockImplementation((val) => {
              dbState.events.push(val);
              return Promise.resolve();
            }),
          })),
          update: vi.fn().mockImplementation((table: any) => ({
            set: vi.fn().mockImplementation((val) => ({
              where: vi.fn().mockImplementation(() => {
                const tbl = getTableName(table);
                if (tbl === 'orders') {
                  const targetOrder = dbState.orders[0];
                  if (targetOrder) {
                    if (val.status) targetOrder.status = val.status;
                    if (val.rejectReason) targetOrder.rejectReason = val.rejectReason;
                  }
                } else if (tbl === 'tally_missing_vouchers') {
                  for (const mv of dbState.missingVouchers) {
                    if (val.resolvedAt) mv.resolvedAt = val.resolvedAt;
                    if (val.resolution) mv.resolution = val.resolution;
                  }
                }
                return Promise.resolve();
              }),
            })),
          })),
        };
        return callback(tx);
      }),
    });

    // INSTANCE 1: First sync observation
    const service1 = new TallyIngestService(createMockDb() as any, {} as any, {} as any);
    vi.spyOn(service1 as any, 'log').mockResolvedValue(undefined);
    vi.spyOn(service1 as any, 'actor').mockResolvedValue({ name: 'System', role: 'System' });

    const res1 = await service1.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    expect(res1).toEqual({ accepted: 0, failed: 0 });
    // Persistent row inserted in DB table tally_missing_vouchers
    expect(dbState.missingVouchers).toHaveLength(1);
    expect(dbState.missingVouchers[0]).toMatchObject({
      companyId: 'comp-1',
      guid: 'guid-1',
      syncCount: 1,
    });
    // Order NOT cancelled
    expect(dbState.orders[0]?.status).toBe('Approved');

    // INSTANCE 2 (Separate service instance): 2nd sync 30 mins later (< 6h)
    const service2 = new TallyIngestService(createMockDb() as any, {} as any, {} as any);
    vi.spyOn(service2 as any, 'log').mockResolvedValue(undefined);
    vi.spyOn(service2 as any, 'actor').mockResolvedValue({ name: 'System', role: 'System' });

    const res2 = await service2.present('run-2', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    expect(res2).toEqual({ accepted: 0, failed: 0 });
    // Database record updated to syncCount 2
    expect(dbState.missingVouchers[0].syncCount).toBe(2);
    // Order NOT cancelled because elapsed < 6h
    expect(dbState.orders[0]?.status).toBe('Approved');

    // Simulate 7 hours elapsed in the DB record
    dbState.missingVouchers[0].firstSeenAt = new Date(Date.now() - 7 * 3600 * 1000);

    // INSTANCE 3 (Third separate service instance): 3rd sync >= 6h later
    const service3 = new TallyIngestService(createMockDb() as any, {} as any, {} as any);
    vi.spyOn(service3 as any, 'log').mockResolvedValue(undefined);
    vi.spyOn(service3 as any, 'actor').mockResolvedValue({ name: 'System', role: 'System' });
    vi.spyOn(service3 as any, 'move').mockImplementation(async (_tx: any, _order: any, update: any) => {
      const targetOrder = dbState.orders[0];
      if (targetOrder) {
        targetOrder.status = update.status;
        targetOrder.rejectReason = update.rejectReason;
      }
    });

    const res3 = await service3.present('run-3', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    // Confirmed and cancelled!
    expect(res3).toEqual({ accepted: 1, failed: 0 });
    expect(dbState.orders[0]?.status).toBe('Cancelled');
    expect(dbState.orders[0]?.rejectReason).toBe('Deleted in Tally (confirmed on 2 syncs >= 6h apart)');
    expect(dbState.missingVouchers[0].resolution).toBe('Deleted in Tally (confirmed on 2 syncs >= 6h apart)');
  });

  it('deduplicates mass-cancel brake across runs into ONE needs-attention item', async () => {
    let brakeError: any = null;
    let insertCount = 0;
    let updateCount = 0;
    const sevenHoursAgo = new Date(Date.now() - 7 * 3600 * 1000);

    const missingVouchers = [
      { id: 'mv-1', guid: 'g-1', firstSeenAt: sevenHoursAgo, syncCount: 5 },
      { id: 'mv-2', guid: 'g-2', firstSeenAt: sevenHoursAgo, syncCount: 5 },
      { id: 'mv-3', guid: 'g-3', firstSeenAt: sevenHoursAgo, syncCount: 5 },
    ];

    let tallyErrorsSelectCount = 0;
    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tbl = getTableName(table);
          if (tbl === 'tally_errors') {
            tallyErrorsSelectCount++;
            if (tallyErrorsSelectCount % 3 === 0) {
              return chainQuery(brakeError ? [brakeError] : []);
            }
            return chainQuery([]);
          }
          if (tbl === 'tally_runs') {
            return chainQuery([{ id: 'run-1', status: 'Completed' }]);
          }
          if (tbl === 'tally_missing_vouchers') {
            return chainQuery(missingVouchers);
          }
          if (tbl === 'orders') {
            return chainQuery([
              { id: 'o-1', tallySoGuid: 'g-1', placedAt: new Date(), status: 'Approved', orderNumber: 1, tallySoNumber: '1/26-27' },
              { id: 'o-2', tallySoGuid: 'g-2', placedAt: new Date(), status: 'Approved', orderNumber: 2, tallySoNumber: '2/26-27' },
              { id: 'o-3', tallySoGuid: 'g-3', placedAt: new Date(), status: 'Approved', orderNumber: 3, tallySoNumber: '3/26-27' },
            ]);
          }
          return chainQuery([]);
        }),
      })),
      insert: vi.fn().mockImplementation((table: any) => ({
        values: vi.fn().mockImplementation((val) => {
          insertCount++;
          brakeError = { id: 'err-brake-1', ...val };
          return Promise.resolve();
        }),
      })),
      update: vi.fn().mockImplementation((table: any) => ({
        set: vi.fn().mockImplementation((val) => ({
          where: vi.fn().mockImplementation(() => {
            updateCount++;
            if (brakeError) brakeError = { ...brakeError, ...val };
            return Promise.resolve();
          }),
        })),
      })),
      transaction: vi.fn(),
    };

    const service = new TallyIngestService(mockDb, {} as any, {} as any);
    vi.spyOn(service as any, 'log').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'actor').mockResolvedValue({ name: 'System', role: 'System' });

    // RUN 1: Brake triggers, inserts 1 error
    const res1 = await service.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    expect(res1).toEqual({ accepted: 0, failed: 3 });
    expect(insertCount).toBe(1);
    expect(updateCount).toBe(3); // 3 missing voucher updates

    // RUN 2: Same conditions, brake triggers again
    const res2 = await service.present('run-2', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'],
    });

    expect(res2).toEqual({ accepted: 0, failed: 3 });
    // Deduped: NO new error inserted (insertCount still 1), existing error was updated!
    expect(insertCount).toBe(1);
    expect(updateCount).toBe(7); // 3 mv updates + 1 brake update
  });

  it('restores order status from order_events when a sync-cancelled order reappears in Tally', async () => {
    let ordersUpdate: any = null;
    let outboxUpdate: any = null;
    const insertedEvents: any[] = [];

    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => ({
          where: vi.fn().mockImplementation(() => ({
            for: vi.fn().mockResolvedValue([
              {
                id: 'order-1',
                companyId: 'comp-1',
                orderNumber: 28,
                number: 29,
                status: 'Cancelled',
                rejectReason: 'Deleted in Tally (confirmed on 2 syncs)',
                tallySoGuid: 'guid-28',
                tallySoNumber: '28/26-27',
                tallySoRef: '28/26-27',
                version: 2,
              },
            ]),
            limit: vi.fn().mockResolvedValue([]),
            orderBy: vi.fn().mockResolvedValue([
              { state: 'Cancelled', note: 'Deleted in Tally (confirmed on 2 syncs)', actorId: null, at: new Date('2026-11-17T05:00:00Z') },
              { state: 'Approved', note: 'Initial approval', actorId: 'admin-1', at: new Date('2026-11-13T10:00:00Z') },
            ]),
          })),
        })),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val) => {
          if (val.rejectReason !== undefined || val.tallySoGuid !== undefined) {
            ordersUpdate = { ...ordersUpdate, ...val };
          } else {
            outboxUpdate = { ...outboxUpdate, ...val };
          }
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockImplementation((val) => {
          insertedEvents.push(val);
          return Promise.resolve();
        }),
      }),
    };

    const mockAudit: any = {
      recordAs: vi.fn().mockResolvedValue(undefined),
    };
    const mockCredentials: any = {};
    const service = new TallyIngestService({} as any, mockAudit, mockCredentials);
    vi.spyOn(service as any, 'applySalesOrderEdit').mockResolvedValue(undefined);

    const voucher: any = {
      guid: 'guid-28',
      number: '28/26-27',
      orderNo: '28/26-27',
      orderRef: '28/26-27',
      date: '2026-11-13',
      cancelled: false,
      party: 'Tirupur Knit Fashions',
      lines: [],
      total: 64680,
    };

    const result = await (service as any).salesOrder(mockTx, 'comp-1', voucher, { name: 'System', role: 'System' });

    expect(result).toBe(true);
    expect(ordersUpdate).toMatchObject({
      status: 'Approved',
      rejectReason: '',
      tallySoGuid: 'guid-28',
      tallySoNumber: '28/26-27',
    });
    expect(insertedEvents).toContainEqual(
      expect.objectContaining({
        orderId: 'order-1',
        state: 'Approved',
        note: 'Restored status to Approved — voucher found active in Tally',
        actorId: null,
      })
    );
  });

  it('catches database errors (including missing table) and safely skips without cancelling any order', async () => {
    let loggedMessage = '';
    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const tableName = getTableName(table);
          if (tableName === 'tally_runs') {
            return chainQuery([{ id: 'run-1', status: 'Completed' }]);
          }
          if (tableName === 'tally_errors') {
            return chainQuery([]);
          }
          if (tableName === 'orders') {
            return chainQuery([
              {
                id: 'order-1',
                companyId: 'comp-1',
                tallySoGuid: 'guid-missing',
                tallySoNumber: '50/26-27',
                orderNumber: 50,
                status: 'Approved',
                placedAt: new Date('2026-10-10'),
                version: 1,
              },
            ]);
          }
          if (tableName === 'tally_missing_vouchers') {
            // Simulate missing table error (e.g. migration not run yet)
            throw new Error('relation "app.tally_missing_vouchers" does not exist');
          }
          return chainQuery([]);
        }),
      })),
      update: vi.fn().mockImplementation(() => {
        throw new Error('Should not attempt updates on missing table error');
      }),
    };

    const service = new TallyIngestService(mockDb as any, {} as any, {} as any);
    vi.spyOn(service as any, 'log').mockImplementation(async (_runId, _companyId, _kind, _ref, msg) => {
      loggedMessage = String(msg);
    });

    const res = await service.present('run-1', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-guid'], // not empty, but does not contain guid-missing
    });

    // Skips safely: accepted = 0, failed = 0, never throws
    expect(res).toEqual({ accepted: 0, failed: 0 });
    // Logs the safe skip reason
    expect(loggedMessage).toContain('Deletion check disabled');
    expect(loggedMessage).toContain('relation "app.tally_missing_vouchers" does not exist');
    expect(loggedMessage).toContain('orders preserved');
  });

  it('marks active delivery note packing slips as Cancelled when deleted in Tally and reverts Packed order to Approved', async () => {
    const slipUpdates: Record<string, unknown>[] = [];
    const orderUpdates: Record<string, unknown>[] = [];
    const insertedEvents: Record<string, unknown>[] = [];
    const auditMock = { recordAs: vi.fn().mockResolvedValue(undefined) };

    const activeSlip = {
      id: 'slip-13',
      number: 520,
      orderId: 'order-54',
      serialNo: '13/26-27',
      date: '2026-11-30',
      status: 'Completed',
      cancelReason: '',
      source: 'tally',
      tallyDnGuid: 'dn-guid-13',
      tallyDnNumber: '13/26-27',
      version: 1,
    };

    const mockTx: any = {
      select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
        from: vi.fn().mockImplementation((table: any) => {
          const name = getTableName(table);
          const chain: any = {
            where: vi.fn().mockImplementation(() => chain),
            for: vi.fn().mockImplementation(() => chain),
            limit: vi.fn().mockImplementation(() => {
              if (name === 'packing_slips') return Promise.resolve([]);
              if (name === 'invoices') return Promise.resolve([]);
              return Promise.resolve([]);
            }),
            then: (res: (v: unknown) => unknown) => {
              if (name === 'packing_slips') {
                return Promise.resolve(fields && 'id' in fields ? [] : [activeSlip]).then(res);
              }
              if (name === 'orders') {
                return Promise.resolve([{ id: 'order-54', status: 'Packed', version: 2 }]).then(res);
              }
              return Promise.resolve([]).then(res);
            },
          };
          return chain;
        }),
      })),
      update: vi.fn().mockImplementation((table: any) => ({
        set: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          const name = getTableName(table);
          if (name === 'packing_slips') slipUpdates.push(vals);
          else if (name === 'orders') orderUpdates.push(vals);
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
      insert: vi.fn().mockImplementation((table: any) => ({
        values: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          if (getTableName(table) === 'order_events') insertedEvents.push(vals);
          return Promise.resolve([]);
        }),
      })),
    };

    const mockDb: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: any) => {
          const name = getTableName(table);
          if (name === 'tally_errors') return chainQuery([]);
          if (name === 'tally_runs') return chainQuery([{ id: 'prev-run', status: 'Success' }]);
          if (name === 'tally_settings') return chainQuery([{ syncUser: 'sync_bot' }]);
          if (name === 'packing_slips') {
            const q = chainQuery([{ slip: activeSlip }]);
            q.innerJoin = vi.fn().mockImplementation(() => q);
            return q;
          }
          return chainQuery([]);
        }),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation(() => ({ where: vi.fn().mockResolvedValue([]) })),
      })),
      transaction: vi.fn().mockImplementation((fn: (tx: unknown) => Promise<unknown>) => fn(mockTx)),
    };

    const service = new TallyIngestService(mockDb, auditMock as any, {} as any);
    const res = await service.present('run-1', 'comp-1', {
      kind: 'delivery_note',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['dn-other'],
    });

    expect(res).toEqual({ accepted: 1, failed: 0 });
    expect(slipUpdates[0]).toMatchObject({ status: 'Cancelled', cancelReason: 'Deleted in Tally' });
    expect(orderUpdates[0]).toMatchObject({ status: 'Approved' });
    expect(insertedEvents[0]).toMatchObject({
      orderId: 'order-54',
      state: 'Approved',
      note: 'Delivery Note 13/26-27 (PS-520) deleted in Tally — packing slip cancelled',
    });
  });
});
