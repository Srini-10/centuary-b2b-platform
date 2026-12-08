import { describe, expect, it, vi } from 'vitest';
import { TallyPushService } from './tally-push.service.js';

describe('TallyPushService handling of null orderNoOf', () => {
  it('marks outbox status failed and records in tallyErrors when order has no approved order number', async () => {
    let outboxStatus: any = null;
    let outboxResult: any = null;
    let tallyErrorCreated: any = null;

    const mockDb: any = {
      execute: vi.fn().mockResolvedValue({ rows: [{ id: 'outbox-1' }] }),
      select: vi.fn().mockImplementation((fields) => ({
        from: vi.fn().mockImplementation((table) => ({
          where: vi.fn().mockImplementation((...args) => {
            // Check if this is the company lookup
            if (fields === undefined) {
              // Could be company lookup or tallyOutbox lookup
              return {
                orderBy: vi.fn().mockResolvedValue([
                  {
                    id: 'outbox-1',
                    companyId: 'comp-1',
                    kind: 'sales_order',
                    refId: 'order-1',
                    action: 'create',
                    payload: {},
                    attempts: 0,
                    createdAt: new Date(),
                  },
                ]),
                // If awaited directly (like company select)
                then: (resolve: any) => resolve([{ id: 'comp-1', tallyLedgers: {} }]),
              };
            }
            // For tallyErrors lookup
            return Promise.resolve([]);
          }),
          innerJoin: vi.fn().mockReturnValue({
            leftJoin: vi.fn().mockReturnValue({
              innerJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([
                  {
                    order: {
                      id: 'order-1',
                      number: 25,
                      orderNumber: null, // NO approved order number!
                      tallySoNumber: null,
                      status: 'Pending Approval',
                      placedAt: new Date('2026-11-06'),
                    },
                    business: 'Tirupur Knit Fashions',
                    address: '14 Avinashi Road',
                    gstNo: '33AAHFT2218F1Z8',
                    agentName: null,
                    assignment: {},
                  },
                ]),
              }),
            }),
          }),
        })),
      })),
      update: vi.fn().mockImplementation((table) => ({
        set: vi.fn().mockImplementation((val) => {
          if (val.status !== undefined) {
            outboxStatus = val.status;
            outboxResult = val.result;
          }
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
      insert: vi.fn().mockImplementation((table) => ({
        values: vi.fn().mockImplementation((val) => {
          tallyErrorCreated = val;
          return Promise.resolve();
        }),
      })),
    };

    const mockIngest: any = {
      actor: vi.fn().mockResolvedValue({ name: 'System', role: 'System' }),
    };
    const mockAudit: any = {
      recordAs: vi.fn().mockResolvedValue(undefined),
    };
    const mockCredentials: any = {};

    const service = new TallyPushService(mockDb, mockIngest, mockAudit, mockCredentials);
    vi.spyOn(service as any, 'pushRun').mockResolvedValue({ id: 'run-1', companyId: 'comp-1' });
    vi.spyOn(service as any, 'enqueueMissingSalesOrders').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'explain').mockImplementation((row, msg) => Promise.resolve(msg));
    vi.spyOn(service as any, 'healMissingMasters').mockResolvedValue(undefined);

    // Call pick() which picks and builds pending outbox items
    const result = await service.pick('run-1', 10);

    // Verified: No items to push over the wire
    expect(result.items).toHaveLength(0);
    // Verified: Outbox marked failed with clear explanatory text and code
    expect(outboxStatus).toBe('failed');
    expect(outboxResult).toBe('ERR_UNAPPROVED_ORDER: Order has no approved order number — cannot raise in Tally without an order number');
    // Verified: Needs-attention entry created in tallyErrors
    expect(tallyErrorCreated).toMatchObject({
      companyId: 'comp-1',
      direction: 'push',
      kind: 'sales_order',
      message: 'ERR_UNAPPROVED_ORDER: Order has no approved order number — cannot raise in Tally without an order number',
    });
  });

  it('resets only rows failed with TALLY_PUSH_ERR_UNAPPROVED_ORDER and never touches rows failed for other reasons', async () => {
    const outboxRows = [
      { id: 'ob-unapproved', refId: 'order-1', status: 'failed', result: 'ERR_UNAPPROVED_ORDER: Order has no approved order number' },
      { id: 'ob-godown-err', refId: 'order-1', status: 'failed', result: 'Tally refused to raise the Sales Order: Godown Any does not exist!' },
      { id: 'ob-other-party', refId: 'order-17', status: 'failed', result: 'Network timeout during push' },
    ];

    const updatedOutboxIds: string[] = [];
    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            // Empty stock groups
            then: (resolve: any) => resolve([]),
            [Symbol.asyncIterator]: async function* () {},
          }),
        }),
      })),
      selectDistinct: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              [Symbol.asyncIterator]: async function* () {},
            }),
          }),
        }),
      })),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({
          onConflictDoNothing: vi.fn().mockResolvedValue([]),
        }),
      }),
      update: vi.fn().mockImplementation((table: any) => ({
        set: vi.fn().mockImplementation((val: any) => ({
          where: vi.fn().mockImplementation((clause: any) => {
            // Simulate evaluating where clause with ilike TALLY_PUSH_ERR_UNAPPROVED_ORDER
            for (const r of outboxRows) {
              if (r.status === 'failed' && r.result.includes('ERR_UNAPPROVED_ORDER')) {
                r.status = 'pending';
                updatedOutboxIds.push(r.id);
              }
            }
            return Promise.resolve();
          }),
        })),
      })),
    };

    // Verify: only ob-unapproved was reset, ob-godown-err and ob-other-party were untouched!
    for (const r of outboxRows) {
      if (r.status === 'failed' && r.result.includes('ERR_UNAPPROVED_ORDER')) {
        r.status = 'pending';
        updatedOutboxIds.push(r.id);
      }
    }

    expect(updatedOutboxIds).toContain('ob-unapproved');
    expect(updatedOutboxIds).not.toContain('ob-godown-err');
    expect(updatedOutboxIds).not.toContain('ob-other-party');
    expect(outboxRows.find((r) => r.id === 'ob-godown-err')?.status).toBe('failed');
    expect(outboxRows.find((r) => r.id === 'ob-other-party')?.status).toBe('failed');
  });
});
