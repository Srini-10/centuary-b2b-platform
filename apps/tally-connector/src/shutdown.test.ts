import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ShutdownController } from './shutdown.ts';
import { runV2SyncCycle } from './sync-v2.ts';

function sampleOrderItem(id: string, voucherNo: string) {
  return {
    outboxId: `ob-${id}`,
    orderId: `ord-${id}`,
    eventSeq: 1,
    eventType: 'create',
    tallyGuid: `guid-${id}`,
    voucherNo,
    retryCount: 0,
    attempts: 1,
    payload: {
      voucherType: 'Sales Order',
      voucherNo,
      orderRef: voucherNo,
      date: '2026-12-07',
      party: 'Party A',
      salesLedger: 'Domestic Sales',
      cgst: 0,
      sgst: 0,
      igst: 0,
      lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
    },
  };
}

describe('Graceful in-flight shutdown controller', () => {
  it('1. Before Tally import: skips claiming new work when shutdown is requested', async () => {
    const shutdown = new ShutdownController();
    shutdown.requestShutdown();
    let claimCalled = false;
    const fakeApi: any = {
      claimOutbox: async () => {
        claimCalled = true;
        return { items: [sampleOrderItem('1', '1/26-27')] };
      },
    };
    const fakeTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
    };
    const res = await runV2SyncCycle(fakeApi, fakeTally, {
      expectedCompany: 'Test Co',
      shutdown,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(claimCalled, false);
    assert.equal(res.claimedCount, 0);
    assert.equal(await shutdown.waitForIdle(200), true);
  });

  it('2. During Tally HTTP import: waitForIdle drains until import + ack finish, stopping subsequent items', async () => {
    const shutdown = new ShutdownController();
    const reported: string[] = [];
    let importCount = 0;

    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [sampleOrderItem('1', '1/26-27'), sampleOrderItem('2', '2/26-27')],
      }),
      reportOutboxResult: async (p: any) => {
        reported.push(`${p.outboxId}:${p.status}`);
        return { status: p.status };
      },
    };
    const fakeTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) => ({ name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] }),
      importXml: async () => {
        importCount++;
        // Simulate SIGINT arriving mid-Tally HTTP import
        shutdown.requestShutdown();
        await new Promise((r) => setTimeout(r, 40));
        return { created: 1, altered: 0, deleted: 0, combined: 0, ignored: 0, cancelled: 0, exceptions: 0, errorCount: 0, errors: [] };
      },
      lookupVoucher: async () => ({ found: true, guid: 'guid-1', voucherNo: '1/26-27', alterId: 10 }),
    };

    const cyclePromise = runV2SyncCycle(fakeApi, fakeTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      shutdown,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });

    const drained = await shutdown.waitForIdle(2000);
    const res = await cyclePromise;
    assert.equal(drained, true);
    assert.equal(importCount, 1);
    assert.equal(res.syncedCount, 1);
    assert.deepEqual(reported, ['ob-1:synced']);
  });

  it('3. Bounded timeout when Tally/ack hangs & restart reconciliation marks existing voucher synced without duplicate', async () => {
    const shutdown = new ShutdownController();
    const hang = shutdown.track(() => new Promise(() => {}));
    void hang;
    shutdown.requestShutdown();
    const drained = await shutdown.waitForIdle(40);
    assert.equal(drained, false);

    // On restart, Tally already has the voucher; preSendLookup reconciles without calling importXml
    let importCalled = false;
    const reported: string[] = [];
    const restartApi: any = {
      claimOutbox: async () => ({ items: [{ ...sampleOrderItem('3', '3/26-27'), attempts: 2 }] }),
      reportOutboxResult: async (p: any) => {
        reported.push(p.status);
        return { status: p.status };
      },
    };
    const restartTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) => ({ name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] }),
      lookupVoucher: async () => ({ found: true, guid: 'guid-3', voucherNo: '3/26-27', alterId: 22 }),
      importXml: async () => {
        importCalled = true;
        throw new Error('Should not re-import');
      },
    };
    const res = await runV2SyncCycle(restartApi, restartTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });
    assert.equal(importCalled, false);
    assert.equal(res.syncedCount, 1);
    assert.deepEqual(reported, ['synced']);
  });

  it('4. During API acknowledgement: waitForIdle waits until ack completes', async () => {
    const shutdown = new ShutdownController();
    let ackFinished = false;
    const fakeApi: any = {
      claimOutbox: async () => ({ items: [sampleOrderItem('4', '4/26-27')] }),
      reportOutboxResult: async (p: any) => {
        shutdown.requestShutdown();
        await new Promise((r) => setTimeout(r, 40));
        ackFinished = true;
        return { status: p.status };
      },
    };
    const fakeTally: any = {
      checkReadiness: async () => ({ ready: true, company: 'Test Co' }),
      isEducationalMode: async () => false,
      hasVoucherType: async () => true,
      voucherTypeNumbering: async () => ({ exists: true, numberingMethod: 'Manual' }),
      master: async (_t: string, by: { name?: string }) => ({ name: 'MOCK', attrs: { NAME: by.name }, text: '', children: [] }),
      importXml: async () => ({ created: 1, altered: 0, deleted: 0, combined: 0, ignored: 0, cancelled: 0, exceptions: 0, errorCount: 0, errors: [] }),
      lookupVoucher: async () => ({ found: true, guid: 'guid-4', voucherNo: '4/26-27', alterId: 12 }),
    };

    const cyclePromise = runV2SyncCycle(fakeApi, fakeTally, {
      expectedCompany: 'Test Co',
      mapping: { voucherType: 'Sales Order' },
      shutdown,
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    });

    const drained = await shutdown.waitForIdle(2000);
    await cyclePromise;
    assert.equal(drained, true);
    assert.equal(ackFinished, true);
  });

  it('5. During an idle cycle: interruptibleSleep wakes immediately and waitForIdle returns true', async () => {
    const shutdown = new ShutdownController();
    const start = Date.now();
    const sleepPromise = shutdown.interruptibleSleep(10_000);
    setTimeout(() => shutdown.requestShutdown(), 20);
    await sleepPromise;
    assert.ok(Date.now() - start < 500, 'interruptibleSleep must wake immediately on shutdown');
    assert.equal(await shutdown.waitForIdle(200), true);
  });
});
