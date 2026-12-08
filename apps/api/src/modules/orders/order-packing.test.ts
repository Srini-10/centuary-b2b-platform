import { describe, expect, it, vi } from 'vitest';
import { assessManualOrderClosure, assessOrderClosure, isDirectTallyInvoiceClosable } from './order-packing.js';

function mockTxFor(opts: {
  order: { subtotal: number; total: number };
  lines: { productId: string; name: string; shortNo: string; gstRate: number; color: string | null; size: string | null; gsm: string | null; qty: number; price: number; lineStatus: string }[];
  slips: { id: string; orderId: string; serialNo: string; status: string; qualities: unknown[] }[];
  tallyInvs?: { subtotal: number; total: number }[];
}) {
  let call = 0;
  const responses = [[opts.order], opts.lines, opts.slips, opts.tallyInvs ?? []];
  return {
    select: vi.fn().mockImplementation(() => {
      const idx = call++;
      const rows = responses[idx] ?? [];
      const chain = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
      chain.from = vi.fn().mockImplementation(() => chain);
      chain.innerJoin = vi.fn().mockImplementation(() => chain);
      chain.where = vi.fn().mockImplementation(() => chain);
      return chain;
    }),
  } as never;
}

describe('assessOrderClosure', () => {
  it('allows close only when all ordered qualities are 100% packed and blocks at 83.3%', async () => {
    const partial = await assessOrderClosure(
      mockTxFor({
        order: { subtotal: 30000, total: 31500 },
        lines: [{ productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 300, price: 100, lineStatus: 'approved' }],
        slips: [
          {
            id: 's1',
            orderId: 'o1',
            serialNo: 'PS-954',
            status: 'Completed',
            qualities: [{ sortNos: ['POP'], quality: 'Poplin', rate: 100, pieces: [{ sortNo: 'POP', metres: 250 }] }],
          },
        ],
      }),
      'o1',
    );
    expect(partial.eligible).toBe(false);
    expect(partial.assessment.ratio).toBe(83);
    expect(partial.assessment.fullyPacked).toBe(true);
    expect(partial.assessment.partiallyPacked).toBe(false);

    const full = await assessOrderClosure(
      mockTxFor({
        order: { subtotal: 30000, total: 31500 },
        lines: [{ productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 300, price: 100, lineStatus: 'approved' }],
        slips: [
          {
            id: 's1',
            orderId: 'o1',
            serialNo: 'PS-954',
            status: 'Completed',
            qualities: [{ sortNos: ['POP'], quality: 'Poplin', rate: 100, pieces: [{ sortNo: 'POP', metres: 300 }] }],
          },
        ],
      }),
      'o1',
    );
    expect(full.eligible).toBe(true);
    expect(full.assessment.ratio).toBe(100);
  });

  it('blocks close when < 100% packed (e.g. 100 / 150 m)', async () => {
    const res = await assessOrderClosure(
      mockTxFor({
        order: { subtotal: 15000, total: 15750 },
        lines: [{ productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 150, price: 100, lineStatus: 'approved' }],
        slips: [
          {
            id: 's1',
            orderId: 'o1',
            serialNo: 'PS-1',
            status: 'Completed',
            qualities: [{ sortNos: ['POP'], quality: 'Poplin', rate: 100, pieces: [{ sortNo: 'POP', metres: 100 }] }],
          },
        ],
      }),
      'o1',
    );
    expect(res.eligible).toBe(false);
    expect(res.assessment.partiallyPacked).toBe(true);
  });

  it('blocks close when another requested quality on the order is still unpacked', async () => {
    const res = await assessOrderClosure(
      mockTxFor({
        order: { subtotal: 30000, total: 31500 },
        lines: [
          { productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 250, price: 100, lineStatus: 'approved' },
          { productId: 'p2', name: 'Satin', shortNo: 'SAT', gstRate: 5, color: '', size: '', gsm: '', qty: 50, price: 100, lineStatus: 'approved' },
        ],
        slips: [
          {
            id: 's1',
            orderId: 'o1',
            serialNo: 'PS-2',
            status: 'Completed',
            qualities: [{ sortNos: ['POP'], quality: 'Poplin', rate: 100, pieces: [{ sortNo: 'POP', metres: 250 }] }],
          },
        ],
      }),
      'o1',
    );
    expect(res.eligible).toBe(false);
    expect(res.assessment.allQualitiesCovered).toBe(false);
  });

  it('allows close for direct Tally invoice without slips only when billed 100%', async () => {
    const res = await assessOrderClosure(
      mockTxFor({
        order: { subtotal: 30000, total: 31500 },
        lines: [{ productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 300, price: 100, lineStatus: 'approved' }],
        slips: [],
        tallyInvs: [{ subtotal: 30000, total: 31500 }],
      }),
      'o1',
    );
    expect(res.eligible).toBe(true);
    expect(isDirectTallyInvoiceClosable({ subtotal: 30000, total: 31500 }, [{ subtotal: 25000, total: 26250 }])).toBe(false);
    expect(isDirectTallyInvoiceClosable({ subtotal: 30000, total: 31500 }, [{ subtotal: 23000, total: 24150 }])).toBe(false);
  });

  it('enforces exact 80% manual close threshold only when Dispatched, and excludes Draft/Cancelled slips', async () => {
    const check = (metres: number, status: string, slipStatus: 'Completed' | 'Draft' | 'Cancelled' = 'Completed') =>
      assessManualOrderClosure(
        mockTxFor({
          order: { subtotal: 10000, total: 10500 },
          lines: [{ productId: 'p1', name: 'Poplin', shortNo: 'POP', gstRate: 5, color: '', size: '', gsm: '', qty: 100, price: 100, lineStatus: 'approved' }],
          slips: [
            {
              id: 's1',
              orderId: 'o1',
              serialNo: 'PS-1',
              status: slipStatus,
              qualities: [{ sortNos: ['POP'], quality: 'Poplin', rate: 100, pieces: [{ sortNo: 'POP', metres }] }],
            },
          ],
        }),
        'o1',
        status,
      );

    expect((await check(79, 'Dispatched')).eligible).toBe(false);
    expect((await check(79.99, 'Dispatched')).eligible).toBe(false);
    expect((await check(80, 'Dispatched')).eligible).toBe(true);
    expect((await check(85, 'Dispatched')).eligible).toBe(true);
    expect((await check(99.99, 'Dispatched')).eligible).toBe(true);
    expect((await check(99.99, 'Dispatched')).assessment.fullyPacked).toBe(true);
    expect((await check(99.99, 'Dispatched')).assessment.autoCloseEligible).toBe(false);

    expect((await check(80, 'Invoice Generated')).eligible).toBe(false);
    expect((await check(99, 'Invoice Generated')).eligible).toBe(false);
    expect((await check(85, 'Packed')).eligible).toBe(false);

    // 100% packed must NEVER allow manual closure before Dispatched
    expect((await check(100, 'Packed')).eligible).toBe(false);
    expect((await check(100, 'Payment Confirmed')).eligible).toBe(false);
    expect((await check(100, 'Invoice Generated')).eligible).toBe(false);
    expect((await check(100, 'Dispatched')).eligible).toBe(true);

    expect((await check(100, 'Dispatched', 'Draft')).eligible).toBe(false);
    expect((await check(100, 'Dispatched', 'Cancelled')).eligible).toBe(false);
  });
});
