import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { TallyIngestService } from './tally-ingest.service.js';

const getTableName = (t: unknown) => {
  const row = t as Record<PropertyKey, unknown> | undefined;
  return (row?.[Symbol.for('drizzle:Name')] as string | undefined) ?? '';
};

interface MockState {
  orders: Record<string, unknown>[];
  orderEvents: Record<string, unknown>[];
  packingSlips: Record<string, unknown>[];
  invoices: Record<string, unknown>[];
  customer: { business: string; gstNo: string | null; tallyGuid: string | null; tallyLedgerName: string | null };
  nextSlip?: number;
}

function makeMockTx(state: MockState) {
  const sqlChecks: { sql: string; params: unknown[] }[] = [];
  const orderUpdates: Record<string, unknown>[] = [];
  const insertedEvents: Record<string, unknown>[] = [];
  const insertedSlips: Record<string, unknown>[] = [];
  const updatedSlips: Record<string, unknown>[] = [];
  const insertedInvoices: Record<string, unknown>[] = [];
  const updatedInvoices: Record<string, unknown>[] = [];
  const dialect = new PgDialect();

  const wrapChain = (rowsFn: () => unknown[]) => {
    const promise = Promise.resolve().then(rowsFn);
    const obj = promise as unknown as Record<string, unknown> & Promise<unknown[]>;
    obj.where = vi.fn().mockImplementation(() => obj);
    obj.for = vi.fn().mockImplementation(() => obj);
    obj.limit = vi.fn().mockImplementation(() => obj);
    obj.orderBy = vi.fn().mockImplementation(() => obj);
    return obj;
  };

  const tx = {
    select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
      from: vi.fn().mockImplementation((table: unknown) => {
        const name = getTableName(table);
        if (!name && fields && 'next' in fields) {
          sqlChecks.push(dialect.sqlToQuery(fields.next as Parameters<PgDialect['sqlToQuery']>[0]));
          return Promise.resolve([{ next: state.nextSlip ?? 510 }]);
        }
        let joinedCustomer = false;
        const baseChain = wrapChain(() => {
          if (joinedCustomer) return [state.customer];
          if (name === 'orders') return state.orders;
          if (name === 'order_events') return state.orderEvents;
          if (name === 'packing_slips') return state.packingSlips;
          if (name === 'invoices') return state.invoices;
          return [];
        });
        baseChain.innerJoin = vi.fn().mockImplementation(() => {
          joinedCustomer = true;
          return baseChain;
        });
        baseChain.leftJoin = vi.fn().mockImplementation(() => baseChain);
        return baseChain;
      }),
    })),
    insert: vi.fn().mockImplementation((table: unknown) => {
      const name = getTableName(table);
      return {
        values: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          if (name === 'order_events') insertedEvents.push(vals);
          else if (name === 'packing_slips') insertedSlips.push(vals);
          else if (name === 'invoices') insertedInvoices.push(vals);
          const p = Promise.resolve([{ id: `${name}-new-1` }]) as unknown as Record<string, unknown> & Promise<unknown[]>;
          p.returning = vi.fn().mockResolvedValue([{ id: `${name}-new-1` }]);
          return p;
        }),
      };
    }),
    update: vi.fn().mockImplementation((table: unknown) => {
      const name = getTableName(table);
      return {
        set: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
          if (name === 'orders') {
            orderUpdates.push(vals);
            if (state.orders[0]) Object.assign(state.orders[0], vals);
          } else if (name === 'packing_slips') {
            updatedSlips.push(vals);
            if (state.packingSlips[0]) Object.assign(state.packingSlips[0], vals);
          } else if (name === 'invoices') {
            updatedInvoices.push(vals);
            if (state.invoices[0]) Object.assign(state.invoices[0], vals);
          }
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      };
    }),
  };

  return { tx, sqlChecks, orderUpdates, insertedEvents, insertedSlips, updatedSlips, insertedInvoices, updatedInvoices };
}

const actor = { name: 'sync_bot', role: 'tally_connector', companyId: 'comp-1' };

function makeService() {
  const mockAudit = { recordAs: vi.fn().mockResolvedValue(undefined) };
  return new TallyIngestService({} as never, mockAudit as never, {} as never);
}

describe('TallyIngestService deliveryNote & cancelled-order auto-restore', () => {
  it('uses literal app.slip_seq in nextval SQL and restores a Deleted-in-Tally Cancelled order on active Delivery Note', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-29',
          companyId: 'comp-1',
          customerId: 'cust-1',
          number: 29,
          orderNumber: 29,
          status: 'Cancelled',
          rejectReason: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)',
          payMode: 'Credit',
          tallySoNumber: '29/26-27',
          tallySoRef: '29/26-27',
          orderedAt: new Date('2026-11-10T00:00:00Z'),
          placedAt: new Date('2026-11-10T00:00:00Z'),
          withdrawnAt: null,
          advanceAmount: 0,
          advanceMethod: null,
          advanceRef: null,
          advanceAt: null,
          version: 2,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)', actorId: null, at: new Date('2026-11-20T05:00:00Z') },
        { state: 'Approved', note: 'Order approved', actorId: 'admin-1', at: new Date('2026-11-10T10:00:00Z') },
      ],
      packingSlips: [],
      invoices: [],
      customer: { business: 'Sri Balaji Tex', gstNo: '33ABCDE1234F1Z5', tallyGuid: 'g-c1', tallyLedgerName: 'Sri Balaji Tex' },
      nextSlip: 511,
    };

    const { tx, sqlChecks, orderUpdates, insertedEvents, insertedSlips } = makeMockTx(state);
    const service = makeService();

    const accepted = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      {
        guid: 'dn-guid-3',
        number: '3/26-27',
        date: '2026-11-25',
        orderRef: '29/26-27',
        party: 'Sri Balaji Tex',
        gstin: '33ABCDE1234F1Z5',
        packingType: 'Bale',
        baleNo: '101',
        nettWt: null,
        grossWt: null,
        narration: '',
        cancelled: false,
        masterId: 10,
        alterId: 20,
        lines: [{ item: 'Test 7', qty: 240, rate: 500, amount: 120000, pcs: 8, pieces: [{ metres: 30 }] }],
      },
      actor,
    );

    expect(accepted).toBe(true);
    expect(sqlChecks).toHaveLength(1);
    expect(sqlChecks[0]!.sql).toContain("nextval('app.slip_seq')");
    expect(sqlChecks[0]!.params).toEqual([]);
    expect(orderUpdates.map((u) => u.status)).toEqual(['Approved', 'Packed']);
    expect(insertedSlips).toHaveLength(1);
    expect(insertedSlips[0]).toMatchObject({
      number: 511,
      orderId: 'ord-29',
      serialNo: '3/26-27',
      status: 'Completed',
      source: 'tally',
    });
    expect(insertedEvents.map((e) => e.state)).toEqual(['Approved', 'Packed']);
  });

  it('also restores orders cancelled via MASS_CANCEL_BRAKE confirmation (staff actorId + Deleted in Tally note)', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-30',
          companyId: 'comp-1',
          customerId: 'cust-1',
          number: 30,
          orderNumber: 30,
          status: 'Cancelled',
          rejectReason: 'Deleted in Tally (confirmed by Suresh Balan): checked',
          payMode: 'Credit',
          tallySoNumber: '30/26-27',
          tallySoRef: '30/26-27',
          orderedAt: new Date('2026-11-10T00:00:00Z'),
          placedAt: new Date('2026-11-10T00:00:00Z'),
          withdrawnAt: null,
          version: 3,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Deleted in Tally (confirmed by Suresh Balan): checked', actorId: 'staff-1', at: new Date('2026-11-22T05:00:00Z') },
        { state: 'Approved', note: 'Approved', actorId: 'admin-1', at: new Date('2026-11-10T10:00:00Z') },
      ],
      packingSlips: [],
      invoices: [],
      customer: { business: 'Sri Balaji Tex', gstNo: '33ABCDE1234F1Z5', tallyGuid: 'g-c1', tallyLedgerName: 'Sri Balaji Tex' },
      nextSlip: 512,
    };

    const { tx, orderUpdates } = makeMockTx(state);
    const service = makeService();

    const accepted = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      {
        guid: 'dn-guid-4',
        number: '4/26-27',
        date: '2026-11-25',
        orderRef: '30/26-27',
        party: 'Sri Balaji Tex',
        gstin: '33ABCDE1234F1Z5',
        packingType: 'Bale',
        baleNo: '',
        nettWt: null,
        grossWt: null,
        narration: '',
        cancelled: false,
        masterId: 11,
        alterId: 21,
        lines: [{ item: 'Test 7', qty: 60, rate: 500, amount: 30000, pcs: 2, pieces: [{ metres: 30 }, { metres: 30 }] }],
      },
      actor,
    );

    expect(accepted).toBe(true);
    expect(orderUpdates.map((u) => u.status)).toEqual(['Approved', 'Packed']);
  });

  it('restores a Deleted-in-Tally Cancelled order and advances it to Invoice Generated when an already-attached Tally invoice syncs (15/26-27 case)', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-15',
          companyId: 'comp-1',
          customerId: 'cust-1',
          number: 15,
          orderNumber: 15,
          status: 'Cancelled',
          rejectReason: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)',
          payMode: 'Credit',
          placedBy: 'Agent (Suresh)',
          tallySoNumber: '15/26-27',
          tallySoRef: '15/26-27',
          orderedAt: new Date('2026-10-10T00:00:00Z'),
          placedAt: new Date('2026-10-10T00:00:00Z'),
          withdrawnAt: null,
          advanceAmount: 0,
          advanceMethod: null,
          advanceRef: null,
          advanceAt: null,
          version: 4,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)', actorId: null, at: new Date('2026-11-20T05:00:00Z') },
        { state: 'Approved', note: 'Approved', actorId: 'admin-1', at: new Date('2026-10-10T10:00:00Z') },
      ],
      packingSlips: [],
      invoices: [
        {
          id: 'inv-25',
          companyId: 'comp-1',
          orderId: 'ord-15',
          customerId: 'cust-1',
          number: '25/26-27',
          source: 'tally',
          tallyVoucherGuid: 'inv-guid-25',
          paid: 0,
          total: 126000,
          payStatus: 'Unpaid',
          transport: '',
          bookedTo: '',
          lr: '',
          pdfPath: null,
          version: 1,
        },
      ],
      customer: { business: 'PANNA TEX CORP', gstNo: '33PANNA1234F1Z5', tallyGuid: 'g-panna', tallyLedgerName: 'PANNA TEX CORP' },
    };

    const { tx, orderUpdates } = makeMockTx(state);
    const service = makeService();

    await (service as never as { invoice: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).invoice(
      tx,
      'comp-1',
      {
        guid: 'inv-guid-25',
        number: '25/26-27',
        date: '2026-11-24',
        orderNo: '15/26-27',
        orderRef: '15/26-27',
        party: 'PANNA TEX CORP',
        gstin: '33PANNA1234F1Z5',
        subtotal: 120000,
        discount: 0,
        taxable: 120000,
        cgst: 0,
        sgst: 0,
        igst: 6000,
        total: 126000,
        transport: '',
        bookedTo: '',
        lr: '',
        cancelled: false,
        lines: [],
      },
      actor,
    );

    expect(orderUpdates.map((u) => u.status)).toEqual(['Approved', 'Invoice Generated']);
  });

  it('restores a Deleted-in-Tally Cancelled order and attaches a new direct Tally invoice (18/26-27 case)', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-18',
          companyId: 'comp-1',
          customerId: 'cust-1',
          number: 18,
          orderNumber: 18,
          status: 'Cancelled',
          rejectReason: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)',
          payMode: 'Credit',
          placedBy: 'Customer',
          tallySoNumber: '18/26-27',
          tallySoRef: '18/26-27',
          orderedAt: new Date('2026-10-12T00:00:00Z'),
          placedAt: new Date('2026-10-12T00:00:00Z'),
          withdrawnAt: null,
          advanceAmount: 0,
          advanceMethod: null,
          advanceRef: null,
          advanceAt: null,
          version: 2,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Deleted in Tally (confirmed on 2 syncs >= 6h apart)', actorId: null, at: new Date('2026-11-20T05:00:00Z') },
        { state: 'Approved', note: 'Approved', actorId: 'admin-1', at: new Date('2026-10-12T10:00:00Z') },
      ],
      packingSlips: [],
      invoices: [],
      customer: { business: 'PANNA TEX CORP', gstNo: '33PANNA1234F1Z5', tallyGuid: 'g-panna', tallyLedgerName: 'PANNA TEX CORP' },
    };

    const { tx, orderUpdates, insertedInvoices } = makeMockTx(state);
    const service = makeService();

    const createdInv = await (service as never as { invoice: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).invoice(
      tx,
      'comp-1',
      {
        guid: 'inv-guid-26',
        number: '26/26-27',
        date: '2026-11-24',
        orderNo: '18/26-27',
        orderRef: '18/26-27',
        party: 'PANNA TEX CORP',
        gstin: '33PANNA1234F1Z5',
        subtotal: 50000,
        discount: 0,
        taxable: 50000,
        cgst: 0,
        sgst: 0,
        igst: 2500,
        total: 52500,
        transport: '',
        bookedTo: '',
        lr: '',
        cancelled: false,
        lines: [],
      },
      actor,
    );

    expect(createdInv).toBe(true);
    expect(insertedInvoices).toHaveLength(1);
    expect(insertedInvoices[0]).toMatchObject({ number: '26/26-27', orderId: 'ord-18' });
    expect(orderUpdates.map((u) => u.status)).toEqual(['Approved', 'Invoice Generated']);
  });

  it('refuses to restore orders cancelled by a customer and rejects Delivery Note / Invoice', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-99',
          companyId: 'comp-1',
          customerId: 'cust-1',
          number: 99,
          orderNumber: 99,
          status: 'Cancelled',
          rejectReason: 'Cancelled by customer',
          payMode: 'Credit',
          placedBy: 'Customer',
          tallySoNumber: '99/26-27',
          tallySoRef: '99/26-27',
          orderedAt: new Date('2026-11-10T00:00:00Z'),
          placedAt: new Date('2026-11-10T00:00:00Z'),
          withdrawnAt: null,
          version: 2,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Cancelled by customer', actorId: 'cust-1', at: new Date('2026-11-20T05:00:00Z') },
        { state: 'Approved', note: 'Approved', actorId: 'admin-1', at: new Date('2026-11-10T10:00:00Z') },
      ],
      packingSlips: [],
      invoices: [],
      customer: { business: 'Sri Balaji Tex', gstNo: '33ABCDE1234F1Z5', tallyGuid: 'g-c1', tallyLedgerName: 'Sri Balaji Tex' },
    };

    const { tx, orderUpdates } = makeMockTx(state);
    const service = makeService();

    await expect(
      (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
        tx,
        'comp-1',
        {
          guid: 'dn-guid-99',
          number: '9/26-27',
          date: '2026-11-25',
          orderRef: '99/26-27',
          party: 'Sri Balaji Tex',
          gstin: '33ABCDE1234F1Z5',
          packingType: 'Bale',
          baleNo: '',
          nettWt: null,
          grossWt: null,
          narration: '',
          cancelled: false,
          lines: [{ item: 'Test 7', qty: 30, rate: 500, amount: 15000, pcs: 1, pieces: [{ metres: 30 }] }],
        },
        actor,
      ),
    ).rejects.toThrow('is Cancelled');
    expect(orderUpdates).toEqual([]);
  });

  it('present() skips Packed orders with completed packing slips and Approved orders with invoices', async () => {
    const chain = (data: unknown[]) => {
      const p = Promise.resolve(data) as unknown as Record<string, unknown> & Promise<unknown[]>;
      p.where = vi.fn().mockImplementation(() => chain(data));
      p.limit = vi.fn().mockImplementation(() => chain(data));
      p.orderBy = vi.fn().mockImplementation(() => chain(data));
      return p;
    };
    const missingUpdates: unknown[] = [];
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: unknown) => {
          const name = getTableName(table);
          if (name === 'tally_runs') return chain([{ id: 'prev-run', status: 'Completed' }]);
          if (name === 'orders') {
            return chain([
              { id: 'ord-29', companyId: 'comp-1', tallySoGuid: 'g-29', placedAt: new Date('2026-11-10'), status: 'Packed', version: 2 },
              { id: 'ord-15', companyId: 'comp-1', tallySoGuid: 'g-15', placedAt: new Date('2026-11-10'), status: 'Approved', version: 2 },
              { id: 'ord-done', companyId: 'comp-1', tallySoGuid: 'g-done', placedAt: new Date('2026-11-10'), status: 'Invoice Generated', version: 2 },
            ]);
          }
          if (name === 'packing_slips') return chain([{ orderId: 'ord-29' }]);
          if (name === 'invoices') return chain([{ orderId: 'ord-15' }]);
          return chain([]);
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({ values: vi.fn().mockResolvedValue([]) })),
      update: vi.fn().mockImplementation((table: unknown) => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          if (getTableName(table) === 'tally_missing_vouchers') missingUpdates.push(val);
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
    };

    const service = new TallyIngestService(mockDb as never, { recordAs: vi.fn() } as never, {} as never);
    vi.spyOn(service as never as { log: (...a: unknown[]) => Promise<void> }, 'log').mockResolvedValue(undefined);
    vi.spyOn(service as never as { actor: (c: string) => Promise<unknown> }, 'actor').mockResolvedValue(actor);

    const res = await service.present('run-2', 'comp-1', {
      kind: 'sales_order',
      from: '2026-04-01',
      to: '2027-03-31',
      guids: ['other-so-guid'],
    });

    expect(res).toEqual({ accepted: 0, failed: 0 });
    expect(missingUpdates.some((u) => (u as { resolution?: string }).resolution?.includes('active packing slip or invoice'))).toBe(true);
  });

  it('orderForInvoice() skips a Cancelled tallySoRef hit when an active order of the same party and orderNumber exists', async () => {
    const cancelledRow = {
      id: 'ord-stale',
      companyId: 'comp-1',
      customerId: 'cust-other',
      number: 90,
      orderNumber: 15,
      status: 'Cancelled',
      tallySoRef: '15/26-27',
      tallySoNumber: null,
      withdrawnAt: null,
      version: 2,
    };
    const activeRow = {
      id: 'ord-15-real',
      companyId: 'comp-1',
      customerId: 'cust-panna',
      number: 15,
      orderNumber: 15,
      status: 'Approved',
      tallySoRef: null,
      tallySoNumber: '15/26-27',
      withdrawnAt: null,
      version: 3,
    };

    let orderSelectCalls = 0;
    const makeChain = (rowsFn: () => unknown[]) => {
      const p = Promise.resolve().then(rowsFn) as unknown as Record<string, unknown> & Promise<unknown[]>;
      p.where = vi.fn().mockImplementation(() => p);
      p.for = vi.fn().mockImplementation(() => p);
      p.limit = vi.fn().mockImplementation(() => p);
      return p;
    };
    const mockTx = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: unknown) => {
          const name = getTableName(table);
          let joined = false;
          const c = makeChain(() => {
            if (joined) return [{ business: 'PANNA TEX CORP', gstNo: '33PANNA1234F1Z5', tallyGuid: 'g', tallyLedgerName: 'PANNA TEX CORP' }];
            if (name === 'orders') {
              orderSelectCalls++;
              return orderSelectCalls === 1 ? [cancelledRow] : [cancelledRow, activeRow];
            }
            return [];
          });
          c.innerJoin = vi.fn().mockImplementation(() => {
            joined = true;
            return c;
          });
          c.leftJoin = vi.fn().mockImplementation(() => c);
          return c;
        }),
      })),
    };

    const service = makeService();
    const [picked, disputed] = await (
      service as never as {
        orderForInvoice: (t: unknown, c: string, r: string, n: number | null, p?: string, g?: string) => Promise<[Record<string, unknown> | undefined, boolean]>;
      }
    ).orderForInvoice(mockTx, 'comp-1', '15/26-27', 15, 'PANNA TEX CORP', '33PANNA1234F1Z5');

    expect(disputed).toBe(false);
    expect(picked?.id).toBe('ord-15-real');
  });

  it('normalizes Cartoon packing type, preserves narration beside Bale No., and expands multi-piece rows', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-51',
          companyId: 'comp-1',
          customerId: 'cust-holy',
          number: 51,
          orderNumber: 51,
          status: 'Approved',
          rejectReason: null,
          payMode: 'Credit',
          tallySoNumber: '51/26-27',
          tallySoRef: '51/26-27',
          orderedAt: new Date('2026-11-28T00:00:00Z'),
          placedAt: new Date('2026-11-28T00:00:00Z'),
          withdrawnAt: null,
          version: 1,
        },
      ],
      orderEvents: [],
      packingSlips: [],
      invoices: [],
      customer: { business: 'Holy Traders', gstNo: '37CSWPP5767M1ZD', tallyGuid: 'g-holy', tallyLedgerName: 'Holy Traders' },
      nextSlip: 206,
    };

    const { tx, insertedSlips } = makeMockTx(state);
    const service = makeService();

    const accepted = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      {
        guid: 'dn-guid-206',
        number: '206/26-27',
        date: '2026-11-28',
        orderRef: '51/26-27',
        party: 'Holy Traders',
        gstin: '37CSWPP5767M1ZD',
        packingType: 'Cartoon',
        baleNo: '1029',
        nettWt: null,
        grossWt: null,
        narration: 'PERFORMA',
        cancelled: false,
        masterId: 50,
        alterId: 60,
        lines: [
          {
            item: 'Lakes Beauty (119)',
            qty: 150,
            rate: 120,
            amount: 18000,
            pcs: 5,
            pieces: [{ metres: 30, pcs: 5 }],
          },
        ],
      },
      actor,
    );

    expect(accepted).toBe(true);
    expect(insertedSlips).toHaveLength(1);
    expect(insertedSlips[0]).toMatchObject({
      packingType: 'Carton',
      description: 'Bale 1029 · PERFORMA',
    });
    const qualities = insertedSlips[0]!.qualities as { pieces: { metres: number | null }[] }[];
    expect(qualities[0]!.pieces).toHaveLength(5);
    expect(qualities[0]!.pieces.every((p) => p.metres === 30)).toBe(true);
  });

  it('also restores orders cancelled with legacy "Deleted from Tally" note (order 29 case)', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-29-legacy',
          companyId: 'comp-1',
          customerId: 'cust-panna',
          number: 31,
          orderNumber: 29,
          status: 'Cancelled',
          rejectReason: 'Deleted from Tally',
          payMode: 'Normal',
          tallySoNumber: null,
          tallySoRef: null,
          orderedAt: new Date('2026-11-13T00:00:00Z'),
          placedAt: new Date('2026-11-13T00:00:00Z'),
          withdrawnAt: null,
          version: 3,
        },
      ],
      orderEvents: [
        { state: 'Cancelled', note: 'Deleted from Tally', actorId: null, at: new Date('2026-11-16T15:19:03Z') },
        { state: 'Approved', note: 'Sales Order 29/26-27 raised in Tally', actorId: null, at: new Date('2026-11-13T12:07:04Z') },
      ],
      packingSlips: [],
      invoices: [],
      customer: { business: 'PANNA TEX CORP', gstNo: '33AFJPA3004N1ZU', tallyGuid: 'g-panna', tallyLedgerName: 'PANNA TEX CORP' },
      nextSlip: 513,
    };

    const { tx, orderUpdates, insertedSlips } = makeMockTx(state);
    const service = makeService();

    const accepted = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      {
        guid: 'dn-guid-3',
        number: '3/26-27',
        date: '2026-11-13',
        orderRef: '29/26-27',
        party: 'PANNA TEX CORP',
        gstin: '33AFJPA3004N1ZU',
        packingType: 'Bale',
        baleNo: '',
        nettWt: null,
        grossWt: null,
        narration: '',
        cancelled: false,
        masterId: 10,
        alterId: 20,
        lines: [{ item: 'Test 11 in Tally Qr', qty: 300, rate: 111, amount: 33300, pcs: 10, pieces: Array.from({ length: 10 }, () => ({ metres: 30, pcs: 1 })) }],
      },
      actor,
    );

    expect(accepted).toBe(true);
    expect(orderUpdates.map((u) => u.status)).toEqual(['Approved', 'Packed']);
    expect(insertedSlips).toHaveLength(1);
  });

  it('preserves free-text Tally Type Of Packing like Delivery Location and cancels slip + reverts order when DN is cancelled in Tally', async () => {
    const state: MockState = {
      orders: [
        {
          id: 'ord-54',
          companyId: 'comp-1',
          customerId: 'cust-panna',
          number: 54,
          orderNumber: 54,
          status: 'Approved',
          rejectReason: null,
          payMode: 'Credit',
          tallySoNumber: '54/26-27',
          tallySoRef: '54/26-27',
          orderedAt: new Date('2026-11-28T00:00:00Z'),
          placedAt: new Date('2026-11-28T00:00:00Z'),
          withdrawnAt: null,
          version: 1,
        },
      ],
      orderEvents: [],
      packingSlips: [],
      invoices: [],
      customer: { business: 'PANNA TEX CORP', gstNo: '33AFJPA3004N1ZU', tallyGuid: 'g-panna', tallyLedgerName: 'PANNA TEX CORP' },
      nextSlip: 520,
    };

    const { tx, insertedSlips, updatedSlips, orderUpdates, insertedEvents } = makeMockTx(state);
    const service = makeService();

    const dn = {
      guid: 'dn-guid-13',
      number: '13/26-27',
      date: '2026-11-30',
      orderRef: '54/26-27',
      party: 'PANNA TEX CORP',
      gstin: '33AFJPA3004N1ZU',
      packingType: 'Delivery Location',
      baleNo: '1251',
      nettWt: null,
      grossWt: null,
      narration: 'SAMPLE',
      cancelled: false,
      masterId: 60,
      alterId: 70,
      lines: [{ item: 'Test 10 in Tally QR', qty: 150, rate: 110, amount: 16500, pcs: 5, pieces: [{ metres: 30, pcs: 5 }] }],
    };

    const createdOk = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      dn,
      actor,
    );
    expect(createdOk).toBe(true);
    expect(insertedSlips[0]).toMatchObject({
      packingType: 'Delivery Location',
      description: 'Bale 1251 · SAMPLE',
    });

    state.packingSlips.push({
      id: 'slip-13',
      number: 520,
      orderId: 'ord-54',
      serialNo: '13/26-27',
      status: 'Completed',
      cancelReason: '',
      tallyDnGuid: 'dn-guid-13',
      tallyDnNumber: '13/26-27',
      tallyDnAlterId: 70,
      version: 1,
    });
    // No other completed slips should remain once slip-13 is being excluded during cancel; empty array mocks no *other* completed slips.
    const origSelect = tx.select;
    tx.select = vi.fn().mockImplementation((fields?: Record<string, unknown>) => {
      const base = origSelect(fields);
      return {
        from: (table: unknown) => {
          const chain = base.from(table);
          if (getTableName(table) === 'packing_slips' && fields && 'id' in fields && !('number' in fields)) {
            return {
              where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }),
            };
          }
          return chain;
        },
      };
    });

    const cancelledOk = await (service as never as { deliveryNote: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean> }).deliveryNote(
      tx,
      'comp-1',
      { ...dn, cancelled: true, alterId: 71 },
      actor,
    );
    expect(cancelledOk).toBe(true);
    expect(updatedSlips[0]).toMatchObject({
      status: 'Cancelled',
      cancelReason: 'Cancelled in Tally',
    });
    expect(orderUpdates.at(-1)).toMatchObject({ status: 'Approved' });
    expect(insertedEvents.at(-1)).toMatchObject({
      state: 'Approved',
      note: 'Delivery Note 13/26-27 (PS-520) cancelled in Tally',
    });
  });

  it('findOrderForSalesVoucher skips unnumbered invoice placeholders with colliding number and matches real orderNumber', async () => {
    const candidateRows = [
      { id: 'ord-placeholder-58', companyId: 'comp-1', customerId: 'cust-mill', number: 58, orderNumber: null, tallySoGuid: null, tallySoRef: null },
      { id: 'ord-real-58', companyId: 'comp-1', customerId: 'cust-kvr', number: 83, orderNumber: 58, tallySoGuid: 'ord-real-58', tallySoRef: null },
    ];
    let selectCall = 0;
    const tx = {
      select: vi.fn().mockImplementation(() => {
        selectCall += 1;
        const rows = selectCall <= 2 ? [] : candidateRows;
        const chain = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
        chain.from = vi.fn().mockImplementation(() => chain);
        chain.where = vi.fn().mockImplementation(() => chain);
        chain.orderBy = vi.fn().mockImplementation(() => chain);
        chain.limit = vi.fn().mockImplementation(() => chain);
        chain.for = vi.fn().mockImplementation(() => chain);
        return chain;
      }),
    };
    const service = makeService();
    (service as never as { orderParty: (_t: unknown, o: { id: string }) => Promise<string> }).orderParty = async (_t, o) =>
      o.id === 'ord-real-58' ? 'KVR Garments' : 'Centuary Processiing Mill';

    const matched = await (
      service as never as {
        findOrderForSalesVoucher: (t: unknown, c: string, v: unknown, ref: string) => Promise<{ id: string } | undefined>;
      }
    ).findOrderForSalesVoucher(
      tx,
      'comp-1',
      { guid: 'tally-guid-23d', number: '57/26-27', orderNo: '58/26-27', orderRef: '58/26-27', party: 'KVR Garments' },
      '58/26-27',
    );
    expect(matched?.id).toBe('ord-real-58');
    expect(selectCall).toBe(3);
  });
});
