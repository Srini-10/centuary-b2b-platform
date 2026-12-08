import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { OrdersRepository } from '../orders/orders.repository.js';
import { TallyIngestService } from './tally-ingest.service.js';
import { TallyPushService } from './tally-push.service.js';
import { TallyService } from './tally.service.js';

const getTableName = (t: unknown) => {
  const row = t as Record<PropertyKey, unknown> | undefined;
  return (row?.[Symbol.for('drizzle:Name')] as string | undefined) ?? '';
};

describe('Voucher placeholder cleanup and permanent Sales Order linking fixes', () => {
  it('hides LEGACY/ and WEB- placeholders in OrdersRepository.tally() until Tally supplies a real number', () => {
    const repo = new OrdersRepository({} as never);
    const baseOrder = {
      id: 'ord-20',
      orderNumber: 20,
      number: 20,
      placedAt: new Date('2026-11-05T10:00:00Z'),
      orderedAt: new Date('2026-11-05T10:00:00Z'),
      tallySoGuid: null,
      tallySoNumber: null,
      voucherNo: 'LEGACY/20',
      transport: 'Deepak Cargo',
      deliveryPlace: 'Bangalore',
      tallySoNarration: '',
      tallySoSyncedAt: null,
    };

    const unlinkedLegacy = (repo as never as {
      tally: (o: unknown, q: unknown, addr: string, agent: string | null) => { state: string; voucherNo: string };
    }).tally(baseOrder, { status: 'pending', result: null, errorMessage: null }, 'Bangalore', 'shreyash');
    expect(unlinkedLegacy.state).toBe('queued');
    expect(unlinkedLegacy.voucherNo).toBe('');

    const unlinkedWeb = (repo as never as {
      tally: (o: unknown, q: unknown, addr: string, agent: string | null) => { state: string; voucherNo: string };
    }).tally({ ...baseOrder, voucherNo: 'APP/26-27/WEB-20' }, { status: 'pending', result: null, errorMessage: null }, 'Bangalore', 'shreyash');
    expect(unlinkedWeb.voucherNo).toBe('');

    const linkedTally = (repo as never as {
      tally: (o: unknown, q: unknown, addr: string, agent: string | null, inv?: string) => { state: string; voucherNo: string; invoiceNo?: string };
    }).tally({ ...baseOrder, tallySoGuid: 'tally-guid-20', tallySoNumber: '20/26-27' }, undefined, 'Bangalore', 'shreyash', '32/26-27');
    expect(linkedTally.state).toBe('in_tally');
    expect(linkedTally.voucherNo).toBe('20/26-27');
    expect(linkedTally.invoiceNo).toBe('32/26-27');
  });

  it('TallyPushService strips and heals LEGACY/ placeholders the same way as WEB- placeholders', () => {
    const push = new TallyPushService({} as never, {} as never, {} as never, {} as never);
    const meta = (push as never as {
      resolveOrderVoucherMeta: (o: unknown, existing: Record<string, unknown> | null, ref: string) => { voucherNo: string; cleanTallyVoucherNo?: string };
    }).resolveOrderVoucherMeta(
      { deviceId: null, voucherNo: 'LEGACY/20', tallySoNumber: 'LEGACY/20', tallySoGuid: null, id: 'ord-20' },
      { voucherNo: 'LEGACY/20' },
      '20/26-27',
    );
    expect(meta.voucherNo).toBe('20/26-27');
    expect(meta.cleanTallyVoucherNo).toBeUndefined();

    const ids = (push as never as {
      resolveSyncedOrderIdentifiers: (
        ord: unknown,
        row: unknown,
        tallyGuid?: string,
        tallyVoucherNo?: string,
      ) => { resolvedSoNumber: string | null; shouldUpdateVoucher: boolean };
    }).resolveSyncedOrderIdentifiers(
      {
        tallySoGuid: null,
        tallySoNumber: null,
        tallySoRef: null,
        voucherNo: 'LEGACY/20',
        orderNumber: 20,
        orderedAt: new Date('2026-11-05'),
        placedAt: new Date('2026-11-05'),
      },
      { orderId: 'ord-20', tallyGuid: null },
      'guid-20',
      '20/26-27',
    );
    expect(ids.resolvedSoNumber).toBe('20/26-27');
    expect(ids.shouldUpdateVoucher).toBe(true);
  });

  it('links unlinked Invoice Generated orders via business/ledger name match, heals LEGACY/ voucherNo safely, and avoids overwriting invoiced edits', async () => {
    const dialect = new PgDialect();
    const orderUpdates: Record<string, unknown>[] = [];
    const outboxUpdates: Record<string, unknown>[] = [];

    const existingOrder = {
      id: 'ord-20',
      companyId: 'comp-1',
      customerId: 'cust-agent-party',
      number: 20,
      orderNumber: 20,
      placedAt: new Date('2026-11-05T10:00:00Z'),
      orderedAt: new Date('2026-11-05T10:00:00Z'),
      placedBy: 'Karthik Subramani (Admin)',
      status: 'Invoice Generated',
      partial: false,
      voucherNo: 'LEGACY/20',
      tallySoGuid: null,
      tallySoNumber: null,
      tallySoRef: null,
      tallySoMasterId: null,
      tallySoAlterId: null,
      tallySoNarration: '',
      version: 4,
    };

    const makeChain = (rows: unknown[]) => {
      const p = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
      p.where = vi.fn().mockImplementation((cond) => {
        // Return [] for isVoucherNoFree check (`voucher_no = ...`) and rows otherwise
        const compiled = dialect.sqlToQuery(cond);
        if (compiled.sql.includes('"voucher_no" =')) return makeChain([]);
        return p;
      });
      p.orderBy = vi.fn().mockImplementation(() => p);
      p.limit = vi.fn().mockImplementation(() => p);
      p.for = vi.fn().mockImplementation(() => p);
      p.innerJoin = vi.fn().mockImplementation(() => p);
      p.leftJoin = vi.fn().mockImplementation(() => p);
      return p;
    };

    let orderSelectIdx = 0;
    const tx = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: unknown) => {
          const name = getTableName(table);
          if (name === 'orders') {
            orderSelectIdx += 1;
            // 1: by tallySoGuid in company -> [], 2: elsewhere -> [], 3: candidate list -> [existingOrder], 4+: free check -> []
            return makeChain(orderSelectIdx === 3 ? [existingOrder] : []);
          }
          if (name === 'customers') return makeChain([{ business: 'Agent party', gstNo: null }]);
          if (name === 'customer_companies') return makeChain([{ tallyGuid: 'led-1', tallyLedgerName: 'Agent Party Tally' }]);
          return makeChain([]);
        }),
      })),
      update: vi.fn().mockImplementation((table: unknown) => {
        const name = getTableName(table);
        return {
          set: vi.fn().mockImplementation((vals: Record<string, unknown>) => {
            if (name === 'orders') orderUpdates.push(vals);
            if (name === 'tally_outbox') outboxUpdates.push(vals);
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        };
      }),
    };

    const service = new TallyIngestService({} as never, { recordAs: vi.fn() } as never, {} as never);
    const editSpy = vi.spyOn(service as never, 'applySalesOrderEdit').mockResolvedValue(undefined);
    vi.spyOn(service as never, 'orderCustomer').mockResolvedValue({
      business: 'Agent party',
      ledgerName: 'Agent Party Tally',
      name: 'Agent Party Tally',
      gstNo: null,
    });

    await (service as never as {
      salesOrder: (t: unknown, c: string, v: unknown, a: unknown) => Promise<boolean>;
    }).salesOrder(
      tx,
      'comp-1',
      {
        guid: 'tally-so-guid-20',
        masterId: 120,
        alterId: 520,
        number: '20/26-27',
        orderNo: '20/26-27',
        orderRef: '20/26-27',
        date: '2026-11-05',
        party: 'Agent party', // matches `customers.business`, even though `tallyLedgerName` was renamed
        cancelled: false,
        narration: 'Deepak Cargo',
        transporter: 'Deepak Cargo',
        deliveryPlace: 'Bangalore',
        agent: 'shreyash',
        lines: [],
        discount: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 70560,
      },
      { name: 'System', role: 'System' },
    );

    expect(editSpy).not.toHaveBeenCalled();
    expect(orderUpdates).toContainEqual(
      expect.objectContaining({
        tallySoGuid: 'tally-so-guid-20',
        tallySoNumber: '20/26-27',
        voucherNo: '20/26-27',
        tallySoRef: '20/26-27',
      }),
    );
    expect(outboxUpdates.length).toBeGreaterThan(0);
  });

  it('TallyService.sweepCursors zeros sales_order@4 when soread cursor is below target and skips once set', () => {
    const svc = new TallyService({} as never, {} as never, {} as never, {} as never, {} as never);
    const unswept = (svc as never as { sweepCursors: (c: unknown) => Record<string, number> }).sweepCursors({
      tallyName: 'Century Clothing Demo',
      historySyncedAt: new Date('2026-11-01'),
      cursors: {
        'Century Clothing Demo:sales_order@4': 900,
        itemread: 7,
        voucherread: 1,
        partyread: 7,
      },
    });
    expect(unswept['Century Clothing Demo:sales_order@4']).toBe(0);

    const swept = (svc as never as { sweepCursors: (c: unknown) => Record<string, number> }).sweepCursors({
      tallyName: 'Century Clothing Demo',
      historySyncedAt: new Date('2026-11-01'),
      cursors: {
        'Century Clothing Demo:sales_order@4': 900,
        itemread: 7,
        voucherread: 1,
        partyread: 7,
        soread: 1,
      },
    });
    expect(swept['Century Clothing Demo:sales_order@4']).toBe(900);
  });
});
