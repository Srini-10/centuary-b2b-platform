import { randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ConnectorConfig } from './config.ts';
import { TallyClient } from './tally-client.ts';
import { buildAppSalesOrderCancelXml, buildAppSalesOrderXml, type V2OrderPayload } from './v2-xml.ts';
import { loadMapping } from '../config/tally-mapping.ts';

export interface VerifyTallyOptions {
  write?: boolean;
  configPath?: string;
  reportPath?: string;
  logger?: {
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string) => void;
  };
}

export interface VerifyItemResult {
  name: string;
  passed: boolean;
  details: string;
  durationMs: number;
  rawResponse?: string;
  rawError?: string;
}

export interface VerifyReport {
  timestamp: string;
  companyName: string;
  tallyUrl: string;
  writeMode: boolean;
  passed: boolean;
  items: VerifyItemResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
  };
}

async function runWriteImportStep(
  tally: TallyClient,
  items: VerifyItemResult[],
  step: {
    name: string;
    xml: string;
    isSuccess: (res: any, threw: boolean) => boolean;
    details: (res: any, ok: boolean) => string;
  },
) {
  const start = Date.now();
  let res: any = {};
  let threw = false;
  try {
    res = await tally.importXml(step.xml);
  } catch (err: any) {
    threw = true;
    res = { errors: [err.message] };
  }
  const ok = step.isSuccess(res, threw);
  items.push({
    name: step.name,
    passed: ok,
    details: step.details(res, ok),
    durationMs: Date.now() - start,
    rawResponse: JSON.stringify(res),
    rawError: res.errors?.join('; '),
  });
}

async function runWriteVerificationSuite(
  tally: TallyClient,
  config: ConnectorConfig,
  target: { mapping: TallyV2Mapping; voucherType: string; testParty: string; testItem: string },
  items: VerifyItemResult[],
  log: Pick<Console, 'info'>,
) {
  const { mapping, voucherType, testParty, testItem } = target;
  log.info('--- Running Write Verification Tests against Test Company ---');

  const testVoucherNo = `APP/26-27/VERIFY-${randomInt(1000, 10000)}`;
  const testGuid = `verify-${Date.now()}-0000-0000-000000000000`;
  const today = new Date().toISOString().slice(0, 10);

  const testPayload: V2OrderPayload = {
    voucherType,
    voucherNo: testVoucherNo,
    tallyGuid: testGuid,
    date: today,
    party: testParty,
    address: ['Test Address Line 1', 'Test City'],
    state: 'Tamil Nadu',
    salesLedger: (config.ledgers as { sales?: string } | undefined)?.sales || 'Domestic Sales',
    cgstLedger: config.ledgers?.cgst || 'Output CGST A/C',
    sgstLedger: config.ledgers?.sgst || 'Output SGST A/C',
    cgst: 25,
    sgst: 25,
    total: 1050,
    lines: [{ item: testItem, qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
    narration: 'verify-tally test write order',
  };

  const createXml = buildAppSalesOrderXml(testPayload, 'Create', mapping);
  await runWriteImportStep(tally, items, {
    name: 'Write Test 1: Create Test Order',
    xml: createXml,
    isSuccess: (res, threw) => !threw && res.created === 1 && res.errors.length === 0,
    details: (res, ok) =>
      ok
        ? `Successfully created test order ${testVoucherNo} (ALTERID: ${res.alterId || 'N/A'})`
        : `Failed to create test order: ${res.errors?.join('; ') || 'Unknown error'}`,
  });

  await runWriteImportStep(tally, items, {
    name: 'Write Test 2: Duplicate Voucher Rejection Check',
    xml: createXml,
    isSuccess: (res, threw) => threw || (res.created === 0 && res.errors.length > 0),
    details: (res, ok) =>
      ok
        ? `Duplicate voucher creation properly rejected with: "${res.errors?.join('; ')}"`
        : 'WARNING: Tally did not reject duplicate voucher number! Prevent Duplicates may be disabled.',
  });

  const alterPayload: V2OrderPayload = {
    ...testPayload,
    lines: [{ item: testItem, qty: 20, unit: 'Mtr', rate: 100, amount: 2000 }],
    cgst: 50,
    sgst: 50,
    total: 2100,
  };
  await runWriteImportStep(tally, items, {
    name: 'Write Test 3: Alter Existing Voucher',
    xml: buildAppSalesOrderXml(alterPayload, 'Alter', mapping),
    isSuccess: (res, threw) => !threw && (res.altered === 1 || res.created === 1) && res.errors.length === 0,
    details: (res, ok) =>
      ok ? `Successfully altered test voucher ${testVoucherNo}` : `Failed to alter voucher: ${res.errors?.join('; ')}`,
  });

  const startW4 = Date.now();
  const lookup = await tally.lookupVoucher(voucherType, testVoucherNo);
  const lookupPassed = lookup.found && (lookup.guid === testGuid || !lookup.guid);
  items.push({
    name: 'Write Test 4: Targeted Lookup by Number & GUID',
    passed: lookupPassed,
    details: lookupPassed
      ? `Found voucher ${testVoucherNo} in Tally (GUID: "${lookup.guid || 'present'}", ALTERID: ${lookup.alterId || 'N/A'})`
      : `Voucher ${testVoucherNo} was not found via targeted lookup after create/alter`,
    durationMs: Date.now() - startW4,
    rawResponse: JSON.stringify(lookup),
  });

  await runWriteImportStep(tally, items, {
    name: 'Write Test 5: Cancel Voucher',
    xml: buildAppSalesOrderCancelXml(testPayload, mapping),
    isSuccess: (res, threw) => !threw && res.errors.length === 0,
    details: (res, ok) =>
      ok ? `Successfully cancelled test voucher ${testVoucherNo}` : `Failed to cancel voucher: ${res.errors?.join('; ')}`,
  });
}

async function verifyCompanyReadiness(
  config: ConnectorConfig & { verifyMode?: boolean; testCompanyName?: string },
  tally: TallyClient,
  tallyUrl: string,
  isWrite: boolean,
  items: VerifyItemResult[],
  log: Pick<Console, 'info' | 'error'>,
): Promise<{ ok: true; companyName: string } | { ok: false; report: VerifyReport }> {
  // SAFETY GUARD 1: verifyMode must be explicitly set to true
  if (config.verifyMode !== true) {
    throw new Error(
      '[VERIFY-TALLY SAFETY] Refusing to run: config must have "verifyMode": true to prevent accidental execution against production books.',
    );
  }

  // SAFETY GUARD 2: testCompanyName must be configured
  if (!config.testCompanyName?.trim()) {
    throw new Error(
      '[VERIFY-TALLY SAFETY] Refusing to run: config must specify "testCompanyName" (e.g. "Centuary Test Company").',
    );
  }

  // 1. Check Tally Readiness & Connectivity
  const startPing = Date.now();
  const readiness = await tally.checkReadiness(config.testCompanyName, 10_000);
  const pingDuration = Date.now() - startPing;

  if (!readiness.ready && (readiness.reason === 'timeout' || readiness.reason === 'unreachable' || readiness.reason === 'error' || readiness.reason === 'no_company')) {
    items.push({
      name: 'Tally Prime HTTP Connectivity',
      passed: false,
      details: `Failed to connect or readiness check failed: ${readiness.reason}`,
      durationMs: pingDuration,
    });
    return { ok: false, report: buildReport(config.testCompanyName, tallyUrl, isWrite, items) };
  }

  items.push({
    name: 'Tally Prime HTTP Connectivity',
    passed: true,
    details: `Connected to Tally Prime on ${tallyUrl} in ${pingDuration}ms`,
    durationMs: pingDuration,
  });

  // 2. SAFETY GUARD: Open Company must match testCompanyName
  const openCompany = readiness.ready ? readiness.company : '';
  const companyMatch = readiness.ready && openCompany.toLowerCase().trim() === config.testCompanyName.toLowerCase().trim();

  items.push({
    name: 'Test Company Guard',
    passed: companyMatch,
    details: companyMatch
      ? `Open company "${openCompany}" matches test company name.`
      : `SAFETY REFUSAL: Open company in Tally is "${openCompany}", which does NOT match configured testCompanyName "${config.testCompanyName}". Aborting.`,
    durationMs: 0,
  });

  if (!companyMatch) {
    log.error(`[VERIFY-TALLY SAFETY] Refusing to execute against open company "${openCompany}".`);
    return { ok: false, report: buildReport(openCompany || config.testCompanyName, tallyUrl, isWrite, items) };
  }

  return { ok: true, companyName: config.testCompanyName };
}

async function verifyRequiredLedgers(tally: TallyClient, config: ConnectorConfig, items: VerifyItemResult[]): Promise<void> {
  const salesLedgerName = (config.ledgers as { sales?: string } | undefined)?.sales || 'Domestic Sales';
  const requiredLedgers = [
    { label: 'Sales Ledger', name: salesLedgerName },
    { label: 'CGST Ledger', name: config.ledgers?.cgst || 'Output CGST A/C' },
    { label: 'SGST Ledger', name: config.ledgers?.sgst || 'Output SGST A/C' },
    { label: 'IGST Ledger', name: config.ledgers?.igst || 'IGST Output A/C' },
  ];
  const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  for (const ledger of requiredLedgers) {
    const startLedger = Date.now();
    let ledgerFound = false;
    let rawLedgerXml = '';
    try {
      const tdl =
        `<COLLECTION NAME="CzVerifyLedger"><TYPE>Ledger</TYPE><FETCH>NAME, PARENT</FETCH>` +
        `<FILTER>CzLFilter</FILTER></COLLECTION>` +
        `<SYSTEM TYPE="Formulae" NAME="CzLFilter">$$ExactMatch:$Name:"${esc(ledger.name)}"</SYSTEM>`;
      rawLedgerXml = await tally.post(
        `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyLedger</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
      );
      ledgerFound = rawLedgerXml.includes(`<NAME>${ledger.name}</NAME>`) || rawLedgerXml.includes(`NAME="${ledger.name}"`);
    } catch {}
    items.push({
      name: `Ledger Check: ${ledger.label} ("${ledger.name}")`,
      passed: ledgerFound,
      details: ledgerFound ? `Found ledger "${ledger.name}" in Tally.` : `Ledger "${ledger.name}" was NOT found in Tally.`,
      durationMs: Date.now() - startLedger,
      rawResponse: rawLedgerXml,
    });
  }
}

export async function runVerifyTally(
  config: ConnectorConfig & {
    verifyMode?: boolean;
    testCompanyName?: string;
    testParty?: string;
    testItem?: string;
  },
  options: VerifyTallyOptions = {},
): Promise<VerifyReport> {
  const log = options.logger || console;
  const isWrite = Boolean(options.write);
  const items: VerifyItemResult[] = [];

  log.info('================================================================');
  log.info(' Centuary Tally Prime Verification Tool (verify-tally)           ');
  log.info(` Mode: ${isWrite ? 'READ + WRITE (--write enabled)' : 'READ-ONLY (safe)'}`);
  log.info('================================================================');

  const tallyUrl = config.tallyUrl || 'http://localhost:9000';
  const tally = new TallyClient(tallyUrl);
  const mapping = loadMapping(config.mappingPath);
  const voucherType = mapping.voucherType || 'App Sales Order';

  const readinessCheck = await verifyCompanyReadiness(config, tally, tallyUrl, isWrite, items, log);
  if (!readinessCheck.ok) return readinessCheck.report;
  const openCompany = readinessCheck.companyName;

  // 3. Verify Voucher Type "App Sales Order" Exists
  const startVchCheck = Date.now();
  let vchTypeExists = false;
  let vchTypeDetails = '';
  let rawVchTypeXml = '';

  try {
    const tdl =
      `<COLLECTION NAME="CzVerifyVchType"><TYPE>VoucherType</TYPE>` +
      `<FETCH>NAME, PARENT, NUMBERINGMETHOD, PREVENTDUPLICATES</FETCH>` +
      `<FILTER>CzVchTypeFilter</FILTER></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzVchTypeFilter">` +
      `$$ExactMatch:$Name:"${voucherType}"` +
      `</SYSTEM>`;
    rawVchTypeXml = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyVchType</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
    );

    vchTypeExists = rawVchTypeXml.includes(`<NAME>${voucherType}</NAME>`) || rawVchTypeXml.includes(`NAME="${voucherType}"`);
    const isManual = /<NUMBERINGMETHOD>Manual<\/NUMBERINGMETHOD>/i.test(rawVchTypeXml);
    const isPreventDup = /<PREVENTDUPLICATES>Yes<\/PREVENTDUPLICATES>/i.test(rawVchTypeXml);

    const manualFlag = isManual ? 'YES' : 'NO';
    const preventDupFlag = isPreventDup ? 'YES' : 'NO';
    vchTypeDetails = vchTypeExists
      ? `Voucher type "${voucherType}" exists. Manual Numbering: ${manualFlag}, Prevent Duplicates: ${preventDupFlag}`
      : `Voucher type "${voucherType}" does NOT exist in company "${openCompany}". Please create it under Parent "Sales Order".`;
  } catch (err: any) {
    vchTypeDetails = `Error checking voucher type: ${err.message}`;
  }

  items.push({
    name: `Voucher Type: "${voucherType}"`,
    passed: vchTypeExists,
    details: vchTypeDetails,
    durationMs: Date.now() - startVchCheck,
    rawResponse: rawVchTypeXml,
  });

  // 4. Verify Required Ledgers
  await verifyRequiredLedgers(tally, config, items);

  // 5. Test Party & Test Item (Optional configured)
  const testParty = config.testParty || 'Acme Cottons';
  const startParty = Date.now();
  let partyFound = false;
  try {
    const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    const tdl =
      `<COLLECTION NAME="CzVerifyParty"><TYPE>Ledger</TYPE><FETCH>NAME, PARENT</FETCH>` +
      `<FILTER>CzPFilter</FILTER></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzPFilter">$$ExactMatch:$Name:"${esc(testParty)}"</SYSTEM>`;
    const xml = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyParty</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
    );
    partyFound = xml.includes(`<NAME>${testParty}</NAME>`) || xml.includes(`NAME="${testParty}"`);
  } catch {}
  items.push({
    name: `Test Party Ledger ("${testParty}")`,
    passed: partyFound,
    details: partyFound ? `Party "${testParty}" found in Tally.` : `Party "${testParty}" not found.`,
    durationMs: Date.now() - startParty,
  });

  const testItem = config.testItem || 'Premium Poplin';
  const startItem = Date.now();
  let itemFound = false;
  try {
    const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    const tdl =
      `<COLLECTION NAME="CzVerifyItem"><TYPE>StockItem</TYPE><FETCH>NAME, BASEUNITS</FETCH>` +
      `<FILTER>CzIFilter</FILTER></COLLECTION>` +
      `<SYSTEM TYPE="Formulae" NAME="CzIFilter">$$ExactMatch:$Name:"${esc(testItem)}"</SYSTEM>`;
    const xml = await tally.post(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>CzVerifyItem</ID></HEADER><BODY><DESC><TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>`,
    );
    itemFound = xml.includes(`<NAME>${testItem}</NAME>`) || xml.includes(`NAME="${testItem}"`);
  } catch {}
  items.push({
    name: `Test Stock Item ("${testItem}")`,
    passed: itemFound,
    details: itemFound ? `Stock Item "${testItem}" found in Tally.` : `Stock Item "${testItem}" not found.`,
    durationMs: Date.now() - startItem,
  });

  // 6. Targeted Single-Voucher Lookup Timing Check
  const startLookup = Date.now();
  await tally.lookupVoucher(voucherType, 'NON-EXISTENT-VOUCHER-TEST');
  const lookupTiming = Date.now() - startLookup;
  items.push({
    name: 'Targeted Single-Voucher Lookup Speed',
    passed: lookupTiming < 1000,
    details: `Single-voucher TDL lookup completed in ${lookupTiming}ms (target: <1000ms)`,
    durationMs: lookupTiming,
  });

  // =========================================================================
  // WRITE TESTS (Only executed when --write flag is passed)
  // =========================================================================
  if (isWrite) {
    await runWriteVerificationSuite(tally, config, { mapping, voucherType, testParty, testItem }, items, log);
  }

  const report = buildReport(openCompany, tallyUrl, isWrite, items);

  // Write report files
  const reportPathJson = options.reportPath || resolve(process.cwd(), 'verify-report.json');
  const reportPathTxt = options.reportPath?.replace(/\.json$/, '.txt') || resolve(process.cwd(), 'verify-report.txt');

  writeFileSync(reportPathJson, JSON.stringify(report, null, 2), 'utf8');
  writeFileSync(reportPathTxt, formatReadableReport(report), 'utf8');

  log.info(`[verify-tally] Saved verification reports to:\n  JSON: ${reportPathJson}\n  Text: ${reportPathTxt}`);
  return report;
}

function buildReport(company: string, url: string, isWrite: boolean, items: VerifyItemResult[]): VerifyReport {
  const passed = items.every((i) => i.passed);
  const total = items.length;
  const passedCount = items.filter((i) => i.passed).length;
  const failedCount = total - passedCount;

  return {
    timestamp: new Date().toISOString(),
    companyName: company,
    tallyUrl: url,
    writeMode: isWrite,
    passed,
    items,
    summary: {
      total,
      passed: passedCount,
      failed: failedCount,
    },
  };
}

export function formatReadableReport(report: VerifyReport): string {
  const border = '========================================================================';
  const lines: string[] = [
    border,
    '         CENTUARY TALLY CONNECTOR - PRE-FLIGHT VERIFICATION REPORT      ',
    border,
    ` Timestamp   : ${report.timestamp}`,
    ` Company     : ${report.companyName}`,
    ` Tally URL   : ${report.tallyUrl}`,
    ` Mode        : ${report.writeMode ? 'READ + WRITE (--write)' : 'READ-ONLY'}`,
    ` Overall     : ${report.passed ? 'PASSED (READY FOR SYNC)' : 'FAILED (ACTION REQUIRED)'}`,
    ` Summary     : ${report.summary.passed} Passed / ${report.summary.total} Total (${report.summary.failed} Failed)`,
    '------------------------------------------------------------------------',
    ' CHECKLIST RESULTS:',
  ];

  for (let idx = 0; idx < report.items.length; idx++) {
    const item = report.items[idx]!;
    const mark = item.passed ? '[PASS]' : '[FAIL]';
    lines.push(` ${idx + 1}. ${mark} ${item.name} (${item.durationMs}ms)`, `    Details : ${item.details}`);
    if (item.rawError) {
      lines.push(`    Error   : ${item.rawError}`);
    }
  }

  lines.push(border, ' Please email this report to your Centuary support team for sign-off.   ', border);
  return lines.join('\n');
}
