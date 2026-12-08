import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MasterLookupCache, validateVoucherMasters } from './preflight.ts';
import { runV2SyncCycle } from './sync-v2.ts';
import { deliveryNoteXml } from './tally-xml.ts';

function fakeTally(opts: {
  voucherTypes?: string[];
  ledgers?: string[];
  items?: string[];
  godowns?: string[];
  throwError?: Error;
}) {
  const counts = { voucherType: 0, ledger: 0, item: 0, godowns: 0 };
  const tally = {
    async hasVoucherType(name: string) {
      counts.voucherType++;
      if (opts.throwError) throw opts.throwError;
      return (opts.voucherTypes ?? []).some((v) => v.toLowerCase() === name.toLowerCase());
    },
    async master(type: 'Ledger' | 'StockItem', by: { name?: string }) {
      if (type === 'Ledger') counts.ledger++;
      if (type === 'StockItem') counts.item++;
      if (opts.throwError) throw opts.throwError;
      const list = type === 'Ledger' ? (opts.ledgers ?? []) : (opts.items ?? []);
      const hit = list.find((n) => n.toLowerCase() === (by.name ?? '').toLowerCase());
      return hit ? { name: 'MOCK', attrs: { NAME: hit }, text: '', children: [] } : undefined;
    },
    async godowns() {
      counts.godowns++;
      if (opts.throwError) throw opts.throwError;
      return opts.godowns ?? [];
    },
  };
  return { tally: tally as never, counts };
}

describe('Pre-flight master validation & Godown XML safety', () => {
  it('never hardcodes Fabric godown in deliveryNoteXml', () => {
    const baseDn = {
      ref: 'PS-1',
      serialNo: 'PS-1',
      orderRef: '10/26-27',
      date: '2026-12-07',
      dueDate: '2026-12-07',
      party: 'Sri Lakshmi Textiles',
      salesLedger: 'Sales',
      narration: '',
      lines: [{ item: 'Poplin', qty: 100, unit: 'Mtr', rate: 80, amount: 8000, pieces: [{ metres: 100, pcs: 1 }] }],
    };
    const withoutGodown = deliveryNoteXml(baseDn);
    assert.equal(withoutGodown.includes('<GODOWNNAME>'), false);
    assert.equal(withoutGodown.includes('Fabric'), false);

    const withGodown = deliveryNoteXml({ ...baseDn, godown: 'Main Location' });
    assert.match(withGodown, /<GODOWNNAME>Main Location<\/GODOWNNAME>/);
  });

  it('rejects missing Voucher Type before XML import', async () => {
    const { tally } = fakeTally({ voucherTypes: ['Sales Order'], ledgers: ['Party A'], items: ['Item 1'] });
    const res = await validateVoucherMasters(tally, {
      voucherType: 'Delivery Note',
      ledgers: ['Party A'],
      items: ['Item 1'],
    });
    assert.deepEqual(res, {
      valid: false,
      errorCode: 'VOUCHER_TYPE_MISSING',
      message: 'Voucher Type "Delivery Note" does not exist in Tally',
    });
  });

  it('rejects missing Ledger (party, sales, tax, or bank) before XML import', async () => {
    const { tally } = fakeTally({ voucherTypes: ['Sales Order'], ledgers: ['Party A'], items: ['Item 1'] });
    const res = await validateVoucherMasters(tally, {
      voucherType: 'Sales Order',
      ledgers: ['Party A', 'CGST 2.5%'],
      items: ['Item 1'],
    });
    assert.deepEqual(res, {
      valid: false,
      errorCode: 'LEDGER_MISSING',
      message: 'Ledger "CGST 2.5%" does not exist in Tally',
    });
  });

  it('rejects missing Stock Item before XML import', async () => {
    const { tally } = fakeTally({ voucherTypes: ['Sales Order'], ledgers: ['Party A'], items: ['Item 1'] });
    const res = await validateVoucherMasters(tally, {
      voucherType: 'Sales Order',
      ledgers: ['Party A'],
      items: ['Item 1', 'Missing Fabric'],
    });
    assert.deepEqual(res, {
      valid: false,
      errorCode: 'ITEM_MISSING',
      message: 'Stock Item "Missing Fabric" does not exist in Tally',
    });
  });

  it('resolves Main Location when present, omits when absent, and rejects unknown requested Godown', async () => {
    const mainPresent = fakeTally({
      voucherTypes: ['Delivery Note'],
      ledgers: ['Party A'],
      items: ['Item 1'],
      godowns: ['Main Location', 'Surat Mill'],
    });
    const okMain = await validateVoucherMasters(mainPresent.tally, {
      voucherType: 'Delivery Note',
      ledgers: ['Party A'],
      items: ['Item 1'],
      checkGodown: true,
    });
    assert.deepEqual(okMain, { valid: true, resolvedGodown: 'Main Location' });

    const noGodowns = fakeTally({
      voucherTypes: ['Delivery Note'],
      ledgers: ['Party A'],
      items: ['Item 1'],
      godowns: [],
    });
    const okOmitted = await validateVoucherMasters(noGodowns.tally, {
      voucherType: 'Delivery Note',
      ledgers: ['Party A'],
      items: ['Item 1'],
      checkGodown: true,
    });
    assert.deepEqual(okOmitted, { valid: true });

    const badGodown = await validateVoucherMasters(mainPresent.tally, {
      voucherType: 'Delivery Note',
      ledgers: ['Party A'],
      items: ['Item 1'],
      godown: 'Fabric',
      checkGodown: true,
    });
    assert.deepEqual(badGodown, {
      valid: false,
      errorCode: 'GODOWN_MISSING',
      message: 'Godown "Fabric" does not exist in Tally',
    });
  });

  it('propagates network errors as transient instead of reporting missing masters', async () => {
    const { tally } = fakeTally({ throwError: new Error('ECONNREFUSED 127.0.0.1:9000') });
    await assert.rejects(
      () => validateVoucherMasters(tally, { voucherType: 'Sales Order', ledgers: ['Party A'], items: ['Item 1'] }),
      /ECONNREFUSED/,
    );
  });

  it('caches repeated lookups within a sync cycle via MasterLookupCache', async () => {
    const { tally, counts } = fakeTally({
      voucherTypes: ['Sales Order'],
      ledgers: ['Party A'],
      items: ['Item 1'],
    });
    const cache = new MasterLookupCache();
    await validateVoucherMasters(tally, { voucherType: 'Sales Order', ledgers: ['Party A'], items: ['Item 1'] }, cache);
    await validateVoucherMasters(tally, { voucherType: 'Sales Order', ledgers: ['Party A'], items: ['Item 1'] }, cache);
    assert.equal(counts.voucherType, 1);
    assert.equal(counts.ledger, 1);
    assert.equal(counts.item, 1);
  });

  it('handles master deleted between pre-flight and import as recoverable needs_review, never synced', async () => {
    const reported: Array<{ status: string; errorCode?: string; errorMessage?: string }> = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'ob-race-1',
            orderId: 'ord-race-1',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-race-1',
            voucherNo: '100/26-27',
            retryCount: 0,
            attempts: 1,
            payload: {
              voucherType: 'Sales Order',
              voucherNo: '100/26-27',
              orderRef: '100/26-27',
              date: '2026-12-07',
              party: 'Party A',
              salesLedger: 'Domestic Sales',
              cgst: 0,
              sgst: 0,
              igst: 0,
              lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
            },
          },
        ],
      }),
      reportOutboxResult: async (p: any) => {
        reported.push({ status: p.status, errorCode: p.errorCode, errorMessage: p.errorMessage });
        return { status: p.status };
      },
    };
    const raceTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) => ({ name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] }),
      importXml: async () => ({
        created: 0,
        altered: 0,
        deleted: 0,
        combined: 0,
        ignored: 0,
        cancelled: 0,
        exceptions: 0,
        errorCount: 1,
        errors: ["Ledger 'Party A' does not exist"],
      }),
    };
    const res = await runV2SyncCycle(fakeApi, raceTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(res.syncedCount, 0);
    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported[0]?.status, 'needs_review');
    assert.equal(reported[0]?.errorCode, 'LEDGER_MISSING');
  });

  it('never marks synced when Tally returns EXCEPTIONS > 0 or zero applied counts without LINEERROR', async () => {
    const reported: Array<{ status: string; errorMessage?: string }> = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'ob-exc-1',
            orderId: 'ord-exc-1',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-exc-1',
            voucherNo: '101/26-27',
            retryCount: 0,
            attempts: 1,
            payload: {
              voucherType: 'Sales Order',
              voucherNo: '101/26-27',
              orderRef: '101/26-27',
              date: '2026-12-07',
              party: 'Party A',
              salesLedger: 'Domestic Sales',
              cgst: 0,
              sgst: 0,
              igst: 0,
              lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
            },
          },
        ],
      }),
      reportOutboxResult: async (p: any) => {
        reported.push({ status: p.status, errorMessage: p.errorMessage });
        return { status: p.status };
      },
    };
    const excTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) => ({ name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] }),
      importXml: async () => ({
        created: 0,
        altered: 0,
        deleted: 0,
        combined: 0,
        ignored: 0,
        cancelled: 0,
        exceptions: 1,
        errorCount: 0,
        errors: [],
      }),
    };
    const res = await runV2SyncCycle(fakeApi, excTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(res.syncedCount, 0);
    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported[0]?.status, 'needs_review');
    assert.match(reported[0]?.errorMessage ?? '', /exceptions=1/);
  });

  it('uses fresh master state on a new sync cycle after a master is added in Tally', async () => {
    let partyAdded = false;
    const reported: string[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'ob-cache-1',
            orderId: 'ord-cache-1',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-cache-1',
            voucherNo: '102/26-27',
            retryCount: 0,
            attempts: 1,
            payload: {
              voucherType: 'Sales Order',
              voucherNo: '102/26-27',
              orderRef: '102/26-27',
              date: '2026-12-07',
              party: 'Newly Added Party',
              salesLedger: 'Domestic Sales',
              cgst: 0,
              sgst: 0,
              igst: 0,
              lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
            },
          },
        ],
      }),
      reportOutboxResult: async (p: any) => {
        reported.push(p.status);
        return { status: p.status };
      },
    };
    const dynamicTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) =>
        by.name === 'Newly Added Party' && !partyAdded ? undefined : { name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] },
      importXml: async () => ({ created: 1, altered: 0, deleted: 0, combined: 0, ignored: 0, cancelled: 0, exceptions: 0, errorCount: 0, errors: [] }),
      lookupVoucher: async () => ({ found: true, guid: 'guid-cache-1', voucherNo: '102/26-27', alterId: 101 }),
    };

    const cycle1 = await runV2SyncCycle(fakeApi, dynamicTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(cycle1.needsReviewCount, 1);

    partyAdded = true;
    const cycle2 = await runV2SyncCycle(fakeApi, dynamicTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(cycle2.syncedCount, 1);
    assert.deepEqual(reported, ['needs_review', 'synced']);
  });
});
