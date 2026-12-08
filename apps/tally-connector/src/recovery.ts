import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acquireInstanceLock } from './lock.ts';
import { MasterLookupCache, validateVoucherMasters } from './preflight.ts';
import type { TallyClient } from './tally-client.ts';
import { deliveryNoteXml, receiptXml } from './tally-xml.ts';
import { buildAppSalesOrderXml } from './v2-xml.ts';
import { find, parseXml, text } from './xml.ts';

export type RecoveryVoucher =
  | {
      kind?: 'sales_order';
      orderId: string;
      voucherNo: string;
      tallyGuid: string;
      date: string;
      party: string;
      salesLedger: string;
      cgstLedger?: string;
      sgstLedger?: string;
      igstLedger?: string;
      cgst: number;
      sgst: number;
      igst: number;
      total: number;
      lines: Array<{ item: string; qty: number; unit: string; rate: number; amount: number }>;
    }
  | {
      kind: 'delivery_note';
      ref: string;
      orderRef: string;
      tallyGuid: string;
      date: string;
      dueDate?: string;
      party: string;
      salesLedger: string;
      godown?: string;
      narration?: string;
      total: number;
      lines: Array<{
        item: string;
        qty: number;
        unit: string;
        rate: number;
        amount: number;
        pieces: Array<{ slNo?: number; metres: number; pcs?: number }>;
      }>;
    }
  | {
      kind: 'receipt';
      ref: string;
      tallyGuid: string;
      date: string;
      party: string;
      ledger: string;
      invoice: string;
      amount: number;
      total: number;
      narration?: string;
    };

export interface CompanySnapshot {
  companyId: string;
  companyName: string;
  financialYear?: string;
  capturedAt: string;
  vouchers: RecoveryVoucher[];
  counts: {
    vouchers: number;
    totalValue: number;
  };
}

export interface SnapshotManifest {
  companyId: string;
  companyName: string;
  financialYear?: string;
  capturedAt: string;
  snapshotFile: string;
  sha256: string;
  counts: CompanySnapshot['counts'];
}

export interface DryRunReport {
  companyId: string;
  companyName: string;
  financialYear?: string;
  existing: string[];
  missingValid: Array<{ ref: string; kind: string; resolvedGodown?: string }>;
  missingBlocked: Array<{ ref: string; kind: string; reason: string }>;
  conflicting: Array<{ ref: string; kind: string; tallyGuid?: string }>;
}

export function sha256Of(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export function voucherKey(v: RecoveryVoucher): { kind: 'sales_order' | 'delivery_note' | 'receipt'; ref: string; guid: string } {
  const kind = v.kind ?? 'sales_order';
  const ref = kind === 'sales_order' ? (v as Extract<RecoveryVoucher, { kind?: 'sales_order' }>).voucherNo : (v as Extract<RecoveryVoucher, { kind: 'delivery_note' | 'receipt' }>).ref;
  return { kind, ref, guid: v.tallyGuid };
}

export function createCompanySnapshot(
  outDir: string,
  companyId: string,
  companyName: string,
  vouchers: RecoveryVoucher[],
  financialYear?: string,
): SnapshotManifest {
  mkdirSync(outDir, { recursive: true });
  const capturedAt = new Date().toISOString();
  const totalValue = vouchers.reduce((sum, v) => sum + Number(v.total || 0), 0);
  const snapshot: CompanySnapshot = {
    companyId,
    companyName,
    ...(financialYear ? { financialYear } : {}),
    capturedAt,
    vouchers,
    counts: { vouchers: vouchers.length, totalValue },
  };
  const snapshotJson = `${JSON.stringify(snapshot, null, 2)}\n`;
  const snapshotFile = 'snapshot.json';
  writeFileSync(join(outDir, snapshotFile), snapshotJson, { encoding: 'utf8', flag: 'wx' });

  const manifest: SnapshotManifest = {
    companyId,
    companyName,
    ...(financialYear ? { financialYear } : {}),
    capturedAt,
    snapshotFile,
    sha256: sha256Of(snapshotJson),
    counts: snapshot.counts,
  };
  writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
  return manifest;
}

export function verifySnapshotManifest(snapshotDir: string): { ok: true; snapshot: CompanySnapshot; manifest: SnapshotManifest } {
  const manifest = JSON.parse(readFileSync(join(snapshotDir, 'manifest.json'), 'utf8')) as SnapshotManifest;
  const rawSnapshot = readFileSync(join(snapshotDir, manifest.snapshotFile), 'utf8');
  const actualHash = sha256Of(rawSnapshot);
  if (actualHash !== manifest.sha256) {
    throw new Error(`Snapshot checksum mismatch: expected ${manifest.sha256}, got ${actualHash}`);
  }
  return { ok: true, snapshot: JSON.parse(rawSnapshot) as CompanySnapshot, manifest };
}

export function diffMissingVouchers(
  snapshot: CompanySnapshot,
  tallyVouchers: ReadonlyArray<{ guid?: string; voucherNo?: string }>,
): RecoveryVoucher[] {
  const guids = new Set(tallyVouchers.map((v) => v.guid?.trim()).filter(Boolean));
  const numbers = new Set(tallyVouchers.map((v) => v.voucherNo?.trim().toLowerCase()).filter(Boolean));
  return snapshot.vouchers.filter((v) => {
    const { ref, guid } = voucherKey(v);
    return !guids.has(guid.trim()) && !numbers.has(ref.trim().toLowerCase());
  });
}

export async function fetchTallyRecoveryVouchers(tally: TallyClient): Promise<Array<{ guid: string; voucherNo: string }>> {
  const tdl = '<COLLECTION NAME="CzReconciliation"><TYPE>Voucher</TYPE><FETCH>VOUCHERNUMBER, VOUCHERTYPENAME, GUID, ALTERID, AMOUNT</FETCH></COLLECTION>';
  const xml = await tally.post(
    `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzReconciliation</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
  );
  return find(parseXml(xml), 'VOUCHER')
    .filter((v) => v.children.length > 0)
    .map((v) => ({ guid: text(v, 'GUID'), voucherNo: text(v, 'VOUCHERNUMBER') }));
}

async function preflightForVoucher(tally: TallyClient, v: RecoveryVoucher, salesOrderType: string, cache: MasterLookupCache) {
  const kind = v.kind ?? 'sales_order';
  if (kind === 'receipt') {
    const r = v as Extract<RecoveryVoucher, { kind: 'receipt' }>;
    return validateVoucherMasters(tally, { voucherType: 'Receipt', ledgers: [r.party, r.ledger] }, cache);
  }
  if (kind === 'delivery_note') {
    const dn = v as Extract<RecoveryVoucher, { kind: 'delivery_note' }>;
    return validateVoucherMasters(
      tally,
      {
        voucherType: 'Delivery Note',
        ledgers: [dn.party, dn.salesLedger],
        items: dn.lines.map((l) => l.item),
        godown: dn.godown,
        checkGodown: true,
      },
      cache,
    );
  }
  const so = v as Extract<RecoveryVoucher, { kind?: 'sales_order' }>;
  return validateVoucherMasters(
    tally,
    {
      voucherType: salesOrderType,
      ledgers: [so.party, so.salesLedger, so.cgst > 0 ? so.cgstLedger : '', so.sgst > 0 ? so.sgstLedger : '', so.igst > 0 ? so.igstLedger : ''],
      items: so.lines.map((l) => l.item),
    },
    cache,
  );
}

export async function dryRunRecovery(
  tally: TallyClient,
  snapshotDir: string,
  options: { voucherType?: string } = {},
): Promise<DryRunReport> {
  const { snapshot } = verifySnapshotManifest(snapshotDir);
  const readiness = await tally.checkReadiness(snapshot.companyName);
  if (!readiness.ready) {
    throw new Error(`Company readiness check failed for "${snapshot.companyName}": ${readiness.message}`);
  }
  const tallyVouchers = await fetchTallyRecoveryVouchers(tally);
  const byGuid = new Map(tallyVouchers.map((t) => [t.guid.trim(), t]));
  const byNo = new Map(tallyVouchers.map((t) => [t.voucherNo.trim().toLowerCase(), t]));
  const cache = new MasterLookupCache();
  const salesOrderType = options.voucherType || 'Sales Order';

  const report: DryRunReport = {
    companyId: snapshot.companyId,
    companyName: snapshot.companyName,
    ...(snapshot.financialYear ? { financialYear: snapshot.financialYear } : {}),
    existing: [],
    missingValid: [],
    missingBlocked: [],
    conflicting: [],
  };

  for (const v of snapshot.vouchers) {
    const { kind, ref, guid } = voucherKey(v);
    if (byGuid.has(guid.trim())) {
      report.existing.push(ref);
      continue;
    }
    const noMatch = byNo.get(ref.trim().toLowerCase());
    if (noMatch) {
      report.conflicting.push({ ref, kind, tallyGuid: noMatch.guid });
      continue;
    }
    const pre = await preflightForVoucher(tally, v, salesOrderType, cache);
    if (!pre.valid) {
      report.missingBlocked.push({ ref, kind, reason: pre.message });
    } else {
      report.missingValid.push({ ref, kind, ...(pre.resolvedGodown ? { resolvedGodown: pre.resolvedGodown } : {}) });
    }
  }
  return report;
}

export async function executeManualRecovery(
  tally: TallyClient,
  snapshotDir: string,
  options: { approved: boolean; voucherType?: string; auditPath: string; lockDir?: string },
): Promise<{ imported: number; skippedExisting: number; missingDetected: number; blocked: number }> {
  if (!options.approved) {
    throw new Error('Manual recovery refused: explicit approval (--approve) is required.');
  }
  const { snapshot } = verifySnapshotManifest(snapshotDir);
  const lock = acquireInstanceLock(`recovery-${snapshot.companyId}`, options.lockDir);
  try {
    const dryRun = await dryRunRecovery(tally, snapshotDir, options);
    const salesOrderType = options.voucherType || 'Sales Order';
    const validMap = new Map(dryRun.missingValid.map((m) => [m.ref, m]));

    let imported = 0;
    let skippedExisting = dryRun.existing.length;
    const entries: Array<{ ref: string; kind: string; guid: string; outcome: string; reason?: string }> = [];

    for (const m of dryRun.missingBlocked) {
      entries.push({ ref: m.ref, kind: m.kind, guid: '', outcome: 'blocked', reason: m.reason });
    }

    for (const v of snapshot.vouchers) {
      const { kind, ref, guid } = voucherKey(v);
      const valid = validMap.get(ref);
      if (!valid) continue;

      if (kind === 'receipt') {
        const r = v as Extract<RecoveryVoucher, { kind: 'receipt' }>;
        const existing = await tally.receiptFor(r.ref, r.date, r.amount);
        if (existing) {
          skippedExisting++;
          entries.push({ ref, kind, guid, outcome: 'already_present' });
          continue;
        }
        const res = await tally.import('Vouchers', [
          receiptXml({ ref: r.ref, date: r.date, party: r.party, ledger: r.ledger, invoice: r.invoice, amount: r.amount, narration: r.narration ?? 'Recovery import' }),
        ]);
        if (res.errors || res.lineErrors.length || res.exceptions) {
          throw new Error(`Recovery import failed for receipt ${ref}: ${res.lineErrors.join('; ') || 'exception'}`);
        }
      } else if (kind === 'delivery_note') {
        const dn = v as Extract<RecoveryVoucher, { kind: 'delivery_note' }>;
        const existing = await tally.deliveryNote(dn.ref, dn.date, dn.party);
        if (existing) {
          skippedExisting++;
          entries.push({ ref, kind, guid, outcome: 'already_present' });
          continue;
        }
        const xml = deliveryNoteXml(
          {
            ref: dn.ref,
            serialNo: dn.ref,
            orderRef: dn.orderRef,
            date: dn.date,
            dueDate: dn.dueDate || dn.date,
            party: dn.party,
            salesLedger: dn.salesLedger,
            baleNo: '',
            packingType: '',
            transporter: '',
            deliveryPlace: '',
            address: [],
            state: '',
            pin: '',
            gstin: '',
            narration: dn.narration ?? 'Recovery import',
            lines: dn.lines.map((l) => ({
              ...l,
              pcs: l.pieces.reduce((s, p) => s + (p.pcs ?? 1), 0),
              pieces: l.pieces.map((p) => ({ ...p, pcs: p.pcs ?? 1 })),
            })),
            godown: valid.resolvedGodown,
          },
          'Create',
        );
        const res = await tally.import('Vouchers', [xml]);
        if (res.errors || res.lineErrors.length || res.exceptions) {
          throw new Error(`Recovery import failed for delivery note ${ref}: ${res.lineErrors.join('; ') || 'exception'}`);
        }
      } else {
        const so = v as Extract<RecoveryVoucher, { kind?: 'sales_order' }>;
        const check = await tally.lookupVoucher(salesOrderType, so.voucherNo, so.tallyGuid);
        if (check.found) {
          skippedExisting++;
          entries.push({ ref, kind, guid, outcome: 'already_present' });
          continue;
        }
        const xml = buildAppSalesOrderXml(
          {
            voucherType: salesOrderType,
            voucherNo: so.voucherNo,
            orderRef: so.voucherNo,
            tallyGuid: so.tallyGuid,
            date: so.date,
            party: so.party,
            salesLedger: so.salesLedger,
            cgstLedger: so.cgstLedger,
            sgstLedger: so.sgstLedger,
            igstLedger: so.igstLedger,
            cgst: so.cgst,
            sgst: so.sgst,
            igst: so.igst,
            total: so.total,
            lines: so.lines,
          },
          'Create',
          { voucherType: salesOrderType },
          snapshot.companyName,
        );
        const res = await tally.importXml(xml);
        if (res.errors.length || res.exceptions > 0 || res.created === 0) {
          throw new Error(`Recovery import failed for sales order ${ref}: ${res.errors.join('; ') || 'not created'}`);
        }
      }

      imported++;
      entries.push({ ref, kind, guid, outcome: 'imported' });
    }

    writeFileSync(
      options.auditPath,
      `${JSON.stringify(
        {
          recoveredAt: new Date().toISOString(),
          companyId: snapshot.companyId,
          companyName: snapshot.companyName,
          financialYear: snapshot.financialYear,
          imported,
          skippedExisting,
          blocked: dryRun.missingBlocked.length,
          entries,
        },
        null,
        2,
      )}\n`,
      'utf8',
    );
    return {
      imported,
      skippedExisting,
      missingDetected: dryRun.missingValid.length + dryRun.missingBlocked.length,
      blocked: dryRun.missingBlocked.length,
    };
  } finally {
    lock.release();
  }
}
