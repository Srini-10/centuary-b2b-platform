import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { acquireInstanceLock } from './lock.ts';
import { createMockTallyServer } from './mock-tally.ts';
import {
  createCompanySnapshot,
  diffMissingVouchers,
  dryRunRecovery,
  executeManualRecovery,
  fetchTallyRecoveryVouchers,
  verifySnapshotManifest,
} from './recovery.ts';
import { TallyClient } from './tally-client.ts';

describe('Phase 5 & 6: Isolated Backup Snapshot & Recovery Validation', () => {
  it('supports Sales Orders, Delivery Notes, and Receipts with dry-run, wrong-company refusal, approval gate, and zero duplicates', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cz-recovery-'));
    const mockTally = await createMockTallyServer('ready');
    try {
      const tally = new TallyClient(mockTally.url, 'Centuary Processing Mills');
      const v1 = {
        kind: 'sales_order' as const,
        orderId: 'ord-1',
        voucherNo: '101/26-27',
        tallyGuid: 'guid-101',
        date: '2026-12-07',
        party: 'Acme Fabrics',
        salesLedger: 'Domestic Sales',
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 1000,
        lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
      };
      const v2 = {
        kind: 'sales_order' as const,
        orderId: 'ord-2',
        voucherNo: '102/26-27',
        tallyGuid: 'guid-102',
        date: '2026-12-07',
        party: 'Acme Fabrics',
        salesLedger: 'Domestic Sales',
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 2500,
        lines: [{ item: 'Poplin', qty: 25, unit: 'Mtr', rate: 100, amount: 2500 }],
      };
      const dn1 = {
        kind: 'delivery_note' as const,
        ref: 'DN-101',
        orderRef: '101/26-27',
        tallyGuid: 'guid-dn-101',
        date: '2026-12-07',
        party: 'Acme Fabrics',
        salesLedger: 'Domestic Sales',
        total: 1000,
        lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000, pieces: [{ metres: 10, pcs: 1 }] }],
      };
      const rec1 = {
        kind: 'receipt' as const,
        ref: 'RCPT-101',
        tallyGuid: 'guid-rcpt-101',
        date: '2026-12-07',
        party: 'Acme Fabrics',
        ledger: 'HDFC Bank',
        invoice: 'INV-101',
        amount: 1000,
        total: 1000,
      };
      const blockedOrder = {
        kind: 'sales_order' as const,
        orderId: 'ord-3',
        voucherNo: '103/26-27',
        tallyGuid: 'guid-103',
        date: '2026-12-07',
        party: 'Missing Party Ledger',
        salesLedger: 'Domestic Sales',
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 500,
        lines: [{ item: 'Poplin', qty: 5, unit: 'Mtr', rate: 100, amount: 500 }],
      };

      const manifest = createCompanySnapshot(dir, 'comp-1', 'Centuary Processing Mills', [v1, v2, dn1, rec1, blockedOrder], '2026-27');
      assert.equal(manifest.counts.vouchers, 5);
      assert.equal(manifest.financialYear, '2026-27');
      assert.equal(verifySnapshotManifest(dir).ok, true);

      // Wrong-company safety: refuses if Tally does not have the snapshot's company open
      const wrongDir = join(dir, 'wrong-co');
      createCompanySnapshot(wrongDir, 'comp-wrong', 'Wrong Company', [v1], '2026-27');
      await assert.rejects(() => dryRunRecovery(tally, wrongDir), /Company readiness check failed/);

      // Simulate older Tally backup restore that only has v1
      mockTally.storeVoucher({ voucherNo: v1.voucherNo, guid: v1.tallyGuid, voucherType: 'Sales Order', amount: v1.total });

      const dry = await dryRunRecovery(tally, dir, { voucherType: 'Sales Order' });
      assert.deepEqual(dry.existing, ['101/26-27']);
      assert.equal(dry.missingValid.length, 3); // v2, dn1, rec1
      assert.equal(dry.missingBlocked.length, 1); // blockedOrder (Missing Party Ledger)

      const auditPath = join(dir, 'recovery-audit.json');
      await assert.rejects(() => executeManualRecovery(tally, dir, { approved: false, auditPath, lockDir: dir }), /explicit approval/);

      const res1 = await executeManualRecovery(tally, dir, { approved: true, voucherType: 'Sales Order', auditPath, lockDir: dir });
      assert.deepEqual(res1, { imported: 3, skippedExisting: 1, missingDetected: 4, blocked: 1 });

      // Re-run recovery: Sales Order v2 is skipped as existing (no duplicate)
      const afterVouchers = await fetchTallyRecoveryVouchers(tally);
      assert.ok(afterVouchers.some((v) => v.voucherNo === '102/26-27'));
      assert.equal(diffMissingVouchers(verifySnapshotManifest(dir).snapshot, afterVouchers).some((v) => v.tallyGuid === 'guid-102'), false);

      const audit = JSON.parse(readFileSync(auditPath, 'utf8'));
      assert.equal(audit.financialYear, '2026-27');
      assert.equal(audit.blocked, 1);

      // Tamper check
      writeFileSync(join(dir, 'snapshot.json'), '{"tampered":true}', 'utf8');
      assert.throws(() => verifySnapshotManifest(dir), /checksum mismatch/);
    } finally {
      await mockTally.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses concurrent recovery while lock is held and flags conflicting voucher numbers in dry-run', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cz-recovery-conc-'));
    const mockTally = await createMockTallyServer('ready');
    try {
      const tally = new TallyClient(mockTally.url, 'Centuary Processing Mills');
      const vConflict = {
        kind: 'sales_order' as const,
        orderId: 'ord-c1',
        voucherNo: '201/26-27',
        tallyGuid: 'guid-expected',
        date: '2026-12-07',
        party: 'Acme Fabrics',
        salesLedger: 'Domestic Sales',
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 1000,
        lines: [{ item: 'Poplin', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
      };
      createCompanySnapshot(dir, 'comp-conc', 'Centuary Processing Mills', [vConflict], '2026-27');

      // Different GUID in Tally with same voucherNo -> classified as conflicting, not imported
      mockTally.storeVoucher({ voucherNo: '201/26-27', guid: 'guid-different', voucherType: 'Sales Order', amount: 1000 });
      const dry = await dryRunRecovery(tally, dir, { voucherType: 'Sales Order' });
      assert.equal(dry.conflicting.length, 1);
      assert.equal(dry.missingValid.length, 0);

      // Concurrent lock held -> refuses second recovery
      const heldLock = acquireInstanceLock('recovery-comp-conc', dir);
      try {
        await assert.rejects(
          () => executeManualRecovery(tally, dir, { approved: true, auditPath: join(dir, 'audit.json'), lockDir: dir }),
          /Refusing to start: Another connector process/,
        );
      } finally {
        heldLock.release();
      }
    } finally {
      await mockTally.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
