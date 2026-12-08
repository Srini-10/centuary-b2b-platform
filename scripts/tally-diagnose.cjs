#!/usr/bin/env node

/**
 * scripts/tally-diagnose.cjs
 *
 * Standalone read-only diagnostic tool for Century Clothing Demo on TallyPrime.
 * Reads connector.json on client PC if present to determine Tally URL.
 * First run (--check) performs company check + ONE ledger only.
 * Full dump requires --full flag and typed confirmation.
 * Handles UTF-8 and UTF-16 XML responses from Tally.
 *
 * STRICT SAFETY RULE: READ-ONLY. Zero database writes, zero Tally writes.
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const readline = require('node:readline');

let EXPECTED_COMPANY = 'Century Clothing Demo';
let CURRENT_TIMEOUT = 30000;
let CURRENT_OUT_DIR = null;

function toSlug(name) {
  let s = name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '_');
  while (s.startsWith('_')) s = s.slice(1);
  while (s.endsWith('_')) s = s.slice(0, -1);
  return s;
}

function findConnectorTallyUrl() {
  const candidates = [
    path.join(process.cwd(), 'connector.json'),
    path.join(process.cwd(), 'connector.backup.json'),
  ];
  if (process.platform === 'win32') {
    const programData = process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw`C:\ProgramData`;
    candidates.push(path.join(programData, 'Centuary', 'connector.json'));
    if (process.env.LOCALAPPDATA) candidates.push(path.join(process.env.LOCALAPPDATA, 'Centuary', 'connector.json'));
    if (process.env.APPDATA) candidates.push(path.join(process.env.APPDATA, 'Centuary', 'connector.json'));
  }

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (cfg.tallyUrl?.trim()) {
          console.log(`[Diagnostic] Read Tally URL from connector config (${p}): ${cfg.tallyUrl}`);
          return cfg.tallyUrl.trim();
        }
      } catch {
        // Ignore unreadable or invalid connector config
      }
    }
  }
  return process.env.TALLY_URL || 'http://127.0.0.1:9000';
}

const TALLY_URL = findConnectorTallyUrl();

function postTally(xml, options = {}) {
  const timeoutMs = options.timeoutMs || CURRENT_TIMEOUT || 30000;
  const outDir = options.outDir || CURRENT_OUT_DIR || process.cwd();

  console.log(`\n======================================================`);
  console.log(`[Diagnostic] EXACT XML REQUEST TO TALLY (${Buffer.byteLength(xml, 'utf8')} bytes):`);
  console.log(`======================================================`);
  console.log(xml);
  console.log(`======================================================\n`);

  return new Promise((resolve, reject) => {
    const u = new URL(TALLY_URL);
    let rawBuffer = Buffer.alloc(0);

    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port || 9000,
        path: u.pathname,
        method: 'POST',
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'Content-Length': Buffer.byteLength(xml, 'utf8'),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          rawBuffer = Buffer.concat(chunks);
          const contentType = (res.headers['content-type'] || '').toLowerCase();
          let text = '';
          if ((rawBuffer.length >= 2 && rawBuffer[0] === 0xff && rawBuffer[1] === 0xfe) || contentType.includes('utf-16le')) {
            text = rawBuffer.toString('utf16le');
          } else if ((rawBuffer.length >= 2 && rawBuffer[0] === 0xfe && rawBuffer[1] === 0xff) || contentType.includes('utf-16be')) {
            rawBuffer.swap16();
            text = rawBuffer.toString('utf16le');
          } else if (contentType.includes('utf-16')) {
            text = rawBuffer.toString('utf16le');
          } else {
            text = rawBuffer.toString('utf8');
          }

          if (res.statusCode && res.statusCode >= 400) {
            try {
              fs.writeFileSync(path.join(outDir, `http_error_${res.statusCode}_raw_response.xml`), rawBuffer);
            } catch (_) {}
            return reject(new Error(`Tally returned HTTP ${res.statusCode}: ${text}`));
          }

          resolve(text);
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      const errMsg = `Tally request timed out after ${timeoutMs}ms`;
      try {
        fs.writeFileSync(path.join(outDir, 'timeout_error_raw_response.txt'), errMsg, 'utf8');
      } catch (_) {}
      reject(new Error(errMsg));
    });

    req.on('error', (err) => {
      try {
        fs.writeFileSync(path.join(outDir, 'connection_error_raw_response.txt'), `${err.name}: ${err.message}\nRaw buffer received: ${rawBuffer.toString('utf8')}`, 'utf8');
      } catch (_) {}
      reject(err);
    });

    req.write(xml, 'utf8');
    req.end();
  });
}

function esc(str) {
  return (str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function envelope(type, id, company, variables = '', tdl = '') {
  const current = company ? `<SVCURRENTCOMPANY>${esc(company)}</SVCURRENTCOMPANY>` : '';
  const msg = tdl ? `<TDL><TDLMESSAGE>${tdl}</TDLMESSAGE></TDL>` : '';
  return `<ENVELOPE xmlns:UDF="TallyUDF"><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>${type}</TYPE><ID>${id}</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${current}${variables}</STATICVARIABLES>${msg}</DESC></BODY></ENVELOPE>`;
}

function askConfirmation(query) {
  if (process.env.NON_INTERACTIVE === 'true' || !process.stdin.isTTY) {
    return Promise.resolve('yes');
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(query, (ans) => {
      rl.close();
      resolve(ans.trim().toLowerCase());
    });
  });
}

function escapeRegExp(string) {
  return string.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

function extractFilteredTags(xml) {
  const matches = [];
  const tagRegex = /<([A-Z0-9_.:]+)(?:\s[^>]*)?>([^<]*)<\/\1>/gi;
  let m;
  const keywords = ['DELIVER', 'TRANSPORT', 'MAILING'];
  while ((m = tagRegex.exec(xml)) !== null) {
    const tag = m[1];
    const val = m[2].trim();
    if (keywords.some((k) => tag.toUpperCase().includes(k))) {
      matches.push({ tag, val });
    }
  }
  return matches;
}

function logFindValueMatches(block, ledgerName, findValue) {
  if (!findValue || !block.toLowerCase().includes(findValue.toLowerCase())) return 0;
  const valRegex = new RegExp(String.raw`<([A-Z0-9_.:]+)(?:\s[^>]*)?>([^<]*${escapeRegExp(findValue)}[^<]*)</\1>`, 'gi');
  let vm;
  console.log(`\n  [Found Match for "${findValue}"] Ledger: "${ledgerName}"`);
  while ((vm = valRegex.exec(block)) !== null) {
    console.log(`    Tag: <${vm[1]}>: "${vm[2].trim()}"`);
  }
  return 1;
}

function recordTagStat(tagStats, tag, val) {
  if (!tagStats.has(tag)) {
    tagStats.set(tag, { count: 0, samples: new Set() });
  }
  const stat = tagStats.get(tag);
  stat.count++;
  if (stat.samples.size < 5) stat.samples.add(val);
}

function scanLedgerBlock(block, tagStats, findValue, outDir) {
  const nameMatch = /<NAME[^>]*>([^<]+)<\/NAME>/i.exec(block);
  const ledgerName = nameMatch ? nameMatch[1].trim() : 'Unknown';
  const slug = toSlug(ledgerName);

  const leafRegex = /<([A-Z0-9_.:]+)(?:\s[^>]*)?>([^<]+)<\/\1>/gi;
  let m;
  const keywords = ['DELIVER', 'TRANSPORT', 'MAILING'];
  let hasUdfTag = false;

  while ((m = leafRegex.exec(block)) !== null) {
    const tag = m[1];
    const val = m[2].trim();
    if (!val) continue;

    const upperTag = tag.toUpperCase();
    if (keywords.some((k) => upperTag.includes(k))) {
      recordTagStat(tagStats, tag, val);
    }
    if (upperTag.startsWith('UDF:') || upperTag.includes('CZ') || upperTag.includes('CUSTOM')) {
      hasUdfTag = true;
    }
  }

  const matched = logFindValueMatches(block, ledgerName, findValue);
  let saved = 0;
  if (hasUdfTag) {
    fs.writeFileSync(path.join(outDir, `udf_ledger_${slug}.xml`), block, 'utf8');
    saved = 1;
  }
  return { matched, saved };
}

async function scanAllLedgers(activeCompany, outDir, findValue) {
  console.log(`[Diagnostic] Scanning all ledgers in "${activeCompany}"...`);
  const collectionTdl = `
<COLLECTION NAME="CzAllLedgers">
  <TYPE>Ledger</TYPE>
  <FETCH>*</FETCH>
</COLLECTION>
  `.trim();
  const reqXml = envelope('Collection', 'CzAllLedgers', activeCompany, '', collectionTdl);
  const respXml = await postTally(reqXml);
  fs.writeFileSync(path.join(outDir, 'all_ledgers_raw.xml'), respXml, 'utf8');

  const ledgerBlocks = respXml.match(/<LEDGER\b[\s\S]*?<\/LEDGER>/gi) || [];
  console.log(`[Diagnostic] Retrieved ${ledgerBlocks.length} ledgers for inspection.`);

  const tagStats = new Map();
  let udfLedgersSaved = 0;
  let findValueMatches = 0;

  for (const block of ledgerBlocks) {
    const { matched, saved } = scanLedgerBlock(block, tagStats, findValue, outDir);
    findValueMatches += matched;
    udfLedgersSaved += saved;
  }

  console.log(`\n======================================================`);
  console.log(`[Diagnostic] LEDGER TAG SCAN SUMMARY (${ledgerBlocks.length} ledgers scanned)`);
  console.log(`======================================================`);
  const scanResult = {};
  if (tagStats.size === 0) {
    console.log('No tags matching DELIVER, TRANSPORT, or MAILING found.');
  } else {
    for (const [tag, stat] of tagStats.entries()) {
      const sampleList = Array.from(stat.samples).map((s) => `"${s}"`).join(', ');
      console.log(`  <${tag}>: ${stat.count} occurrence(s) | Samples: ${sampleList}`);
      scanResult[tag] = { count: stat.count, samples: Array.from(stat.samples) };
    }
  }
  fs.writeFileSync(path.join(outDir, 'delivery_transport_tags_scan.json'), JSON.stringify(scanResult, null, 2), 'utf8');

  console.log(`Custom/UDF ledgers saved: ${udfLedgersSaved}`);
  if (findValue) {
    console.log(`Find-value matches for "${findValue}": ${findValueMatches} ledger(s)`);
  }
  console.log(`======================================================\n`);
  return { ledgerCount: ledgerBlocks.length, tagStats, udfLedgersSaved, findValueMatches };
}

function parseCliOptions(args) {
  let findValue = null;
  const ledgersToCheck = ['Tirupur Knit Fashions'];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const next = args[i + 1];
    if (!next) continue;
    if (arg === '--find-value') {
      findValue = next.trim();
      i++;
    } else if (arg === '--company') {
      EXPECTED_COMPANY = next.trim();
      i++;
    } else if (arg === '--timeout') {
      CURRENT_TIMEOUT = Number(next.trim()) || 30000;
      i++;
    } else if (arg === '--ledger') {
      const name = next.trim();
      if (!ledgersToCheck.some((l) => l.toLowerCase() === name.toLowerCase())) {
        ledgersToCheck.push(name);
      }
      i++;
    }
  }
  return { findValue, ledgersToCheck };
}

async function resolveVerifiedCompany() {
  let activeCompany = '';
  try {
    const compXml = await postTally(
      `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Data</TYPE><ID>Company Info</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES></DESC></BODY></ENVELOPE>`
    );
    const m = /<BASICCOMPANYFORMALNAME[^>]*>([^<]+)<\/BASICCOMPANYFORMALNAME>/i.exec(compXml) ||
              /<NAME[^>]*>([^<]+)<\/NAME>/i.exec(compXml);
    activeCompany = m ? m[1].trim() : '';
  } catch (err) {
    console.error(`\nERROR: Could not reach Tally at ${TALLY_URL}: ${err.message}`);
    process.exit(1);
  }

  console.log(`\n[Diagnostic] Active company in Tally: "${activeCompany}"`);
  if (!activeCompany.toLowerCase().includes(EXPECTED_COMPANY.toLowerCase())) {
    console.error(`\n[REFUSAL] Refusing to run: Active company "${activeCompany}" is not "${EXPECTED_COMPANY}".`);
    console.error(`Please select "${EXPECTED_COMPANY}" in TallyPrime before running this diagnostic.\n`);
    process.exit(1);
  }
  console.log(`[Diagnostic] Active company verified: "${EXPECTED_COMPANY}".`);
  return activeCompany;
}

async function exportDiagnosticLedgers(activeCompany, outDir, ledgersToCheck) {
  const generatedFiles = [];
  await ledgersToCheck.reduce(
    (chain, ledgerName) =>
      chain.then(async () => {
        const slug = toSlug(ledgerName);
        console.log(`[Diagnostic] Exporting ledger: "${ledgerName}"...`);
        const ledgerEnvelope = envelope('Ledger', ledgerName, activeCompany);
        const ledgerXml = await postTally(ledgerEnvelope);
        const xmlFile = `raw_ledger_${slug}.xml`;
        fs.writeFileSync(path.join(outDir, xmlFile), ledgerXml, 'utf8');
        generatedFiles.push(xmlFile);

        const addressBlock = /<ADDRESS\.LIST[^>]*>([\s\S]*?)<\/ADDRESS\.LIST>/i.exec(ledgerXml);
        if (addressBlock) {
          const buf = Buffer.from(addressBlock[1], 'utf8');
          const hex = buf.toString('hex').match(/.{1,2}/g)?.join(' ') || '';
          const hexFile = `${slug}_address_hexdump.txt`;
          fs.writeFileSync(path.join(outDir, hexFile), `Hex bytes of address block:\n${hex}\n\nRaw text:\n${addressBlock[1]}`, 'utf8');
          generatedFiles.push(hexFile);
        }

        const filtered = extractFilteredTags(ledgerXml);
        console.log(`\n  --- Filtered tags for "${ledgerName}" (DELIVER, TRANSPORT, MAILING) ---`);
        if (filtered.length === 0) {
          console.log('  (No tags containing DELIVER, TRANSPORT, or MAILING found)');
        } else {
          for (const item of filtered) {
            console.log(`  <${item.tag}>: "${item.val}"`);
          }
        }
        console.log('  ----------------------------------------------------------------------\n');
      }),
    Promise.resolve(),
  );
  console.log(`[Diagnostic] Test ledger(s) exported successfully.`);
  return generatedFiles;
}

async function fetchAndSaveVouchersSummary(activeCompany, outDir) {
  console.log(`[Diagnostic] Exporting vouchers summary for FY 2026-27...`);
  const tdlSummary = `
<COLLECTION NAME="CzAllVouchers">
  <TYPE>Voucher</TYPE>
  <FETCH>GUID, VOUCHERNUMBER, DATE, VOUCHERTYPENAME, PARTYLEDGERNAME, AMOUNT, REFERENCE, BASICORDERREF, ISCANCELLED, ISOPTIONAL</FETCH>
  <FILTERS>CzYearVouchers</FILTERS>
</COLLECTION>
<SYSTEM TYPE="Formulae" NAME="CzYearVouchers">
  ($$IsSales:$VoucherTypeName OR $$IsSalesOrder:$VoucherTypeName)
</SYSTEM>
  `.trim();

  const summaryEnvelope = envelope(
    'Collection',
    'CzAllVouchers',
    activeCompany,
    '<SVFROMDATE>20260401</SVFROMDATE><SVTODATE>20270331</SVTODATE>',
    tdlSummary
  );

  const summaryXml = await postTally(summaryEnvelope);
  fs.writeFileSync(path.join(outDir, 'all_vouchers_raw.xml'), summaryXml, 'utf8');

  const voucherRegex = /<VOUCHER\b[\s\S]*?<\/VOUCHER>/gi;
  const vMatches = summaryXml.match(voucherRegex) || [];
  const vouchersSummary = [];

  for (const vXml of vMatches) {
    const getTag = (tag) => {
      const reg = new RegExp(String.raw`<${tag}(?:\s[^>]*)?>([\s\S]*?)</${tag}>`, 'i');
      const res = reg.exec(vXml);
      return res ? res[1].trim() : '';
    };
    vouchersSummary.push({
      guid: getTag('GUID'),
      voucherNumber: getTag('VOUCHERNUMBER'),
      date: getTag('DATE'),
      voucherType: getTag('VOUCHERTYPENAME'),
      party: getTag('PARTYLEDGERNAME'),
      amount: getTag('AMOUNT'),
      reference: getTag('REFERENCE'),
      orderRef: getTag('BASICORDERREF'),
      isCancelled: getTag('ISCANCELLED'),
      isOptional: getTag('ISOPTIONAL'),
    });
  }

  fs.writeFileSync(
    path.join(outDir, 'all_vouchers_summary.json'),
    JSON.stringify(vouchersSummary, null, 2),
    'utf8'
  );
  console.log(`[Diagnostic] Summary exported: ${vouchersSummary.length} vouchers found.`);

  const voucherCountByNum = new Map();
  for (const v of vouchersSummary) {
    if (!v.voucherNumber) continue;
    if (!voucherCountByNum.has(v.voucherNumber)) {
      voucherCountByNum.set(v.voucherNumber, []);
    }
    voucherCountByNum.get(v.voucherNumber).push(v);
  }

  const duplicates = [];
  for (const [num, vList] of voucherCountByNum.entries()) {
    if (vList.length > 1) {
      duplicates.push({
        voucherNumber: num,
        count: vList.length,
        vouchers: vList.map((v) => ({
          guid: v.guid,
          date: v.date,
          party: v.party,
          amount: v.amount,
          isCancelled: v.isCancelled,
        })),
      });
    }
  }
  return { duplicates, totalVouchers: vouchersSummary.length };
}

async function runFullDiagnosticDump(activeCompany, outDir, findValue) {
  const { duplicates, totalVouchers } = await fetchAndSaveVouchersSummary(activeCompany, outDir);

  if (duplicates.length > 0) {
    console.log(`\n[WARNING] Found ${duplicates.length} duplicate voucher number(s) in Tally:`);
    for (const d of duplicates) {
      console.log(`  - Voucher Number "${d.voucherNumber}": ${d.count} occurrences`);
      for (const v of d.vouchers) {
        console.log(`      GUID: ${v.guid} | Date: ${v.date} | Party: ${v.party} | Amount: ${v.amount} | Cancelled: ${v.isCancelled}`);
      }
    }
    fs.writeFileSync(path.join(outDir, 'duplicate_vouchers.json'), JSON.stringify(duplicates, null, 2), 'utf8');
  } else {
    console.log(`[Diagnostic] No duplicate voucher numbers found across ${totalVouchers} vouchers.`);
  }

  // STEP 3: Raw Voucher Details (16, 17, 22, 28)
  const targetVouchers = ['16', '17', '22', '28'];
  await targetVouchers.reduce(
    (chain, vNum) =>
      chain.then(async () => {
        console.log(`[Diagnostic] Exporting raw voucher ${vNum}...`);
        const vEnv = envelope('Voucher', `${vNum}/26-27`, activeCompany);
        const vRaw = await postTally(vEnv);
        fs.writeFileSync(path.join(outDir, `raw_voucher_${vNum}.xml`), vRaw, 'utf8');
      }),
    Promise.resolve(),
  );

  // STEP 4: Comprehensive Ledger Scan (Tags, --find-value, UDFs)
  await scanAllLedgers(activeCompany, outDir, findValue);

  console.log(`\n======================================================`);
  console.log(`[Diagnostic] ALL CHECKS COMPLETED SUCCESSFULLY.`);
  console.log(`Active Company: "${activeCompany}"`);
  console.log(`Files generated in: ${outDir}`);
  console.log(`  1. all_vouchers_summary.json`);
  console.log(`  2. all_vouchers_raw.xml`);
  console.log(`  3. raw_voucher_*.xml`);
  console.log(`  4. raw_ledger_*.xml`);
  console.log(`  5. delivery_transport_tags_scan.json`);
  console.log(`  6. all_ledgers_raw.xml`);
  if (duplicates.length > 0) {
    console.log(`  7. duplicate_vouchers.json`);
  }
  console.log(`======================================================\n`);
}

async function main() {
  const args = process.argv.slice(2);
  const isFull = args.includes('--full');
  const { findValue, ledgersToCheck } = parseCliOptions(args);

  console.log('='.repeat(80));
  console.log(`[Diagnostic] Centuary Tally Diagnostic Tool (Read-Only)`);
  console.log(`[Diagnostic] Connecting to Tally at ${TALLY_URL}...`);
  console.log('='.repeat(80));

  const activeCompany = await resolveVerifiedCompany();

  const nowStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const modeName = isFull ? 'full' : 'check';
  const outDir = path.resolve(process.cwd(), `diagnostics-${modeName}-${nowStr}`);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  CURRENT_OUT_DIR = outDir;

  console.log(`[Diagnostic] Mode: ${isFull ? 'FULL FY EXPORT' : 'INITIAL CHECK (Company check + 1 ledger)'}`);
  console.log(`[Diagnostic] Output directory: ${outDir}\n`);

  if (isFull) {
    const confirm = await askConfirmation(
      `Type 'yes' to proceed with full diagnostic dump for "${activeCompany}": `
    );
    if (confirm !== 'yes') {
      console.log('[Diagnostic] Aborted by user.');
      process.exit(0);
    }
  }

  // STEP 1: Ledger Exports (Tirupur Knit Fashions + any passed via --ledger)
  const generatedFiles = await exportDiagnosticLedgers(activeCompany, outDir, ledgersToCheck);

  if (!isFull) {
    if (findValue) {
      console.log(`[Diagnostic] Running ledger scan to search for: "${findValue}"...`);
      await scanAllLedgers(activeCompany, outDir, findValue);
    }
    const checkedLabels = ledgersToCheck.map((l) => `"${l}"`).join(', ');
    console.log(`\n======================================================`);
    console.log(`[Diagnostic] INITIAL CHECK COMPLETED SUCCESSFULLY.`);
    console.log(`Active Company: "${activeCompany}"`);
    console.log(`Ledgers checked: ${checkedLabels}`);
    console.log(`Files generated in: ${outDir}`);
    generatedFiles.forEach((f, idx) => console.log(`  ${idx + 1}. ${f}`));
    console.log(`To run the complete full-year diagnostic dump, run with: node tally-diagnose.cjs --full`);
    console.log(`======================================================\n`);
    return;
  }

  await runFullDiagnosticDump(activeCompany, outDir, findValue);
}

if (Object.is(require.main, module)) {
  main().catch((err) => {
    console.error('[Diagnostic Fatal Error]:', err.message);
    process.exit(1);
  });
}

module.exports = { findConnectorTallyUrl, envelope, esc, scanAllLedgers, extractFilteredTags };
