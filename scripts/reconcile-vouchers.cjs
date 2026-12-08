#!/usr/bin/env node

/**
 * scripts/reconcile-vouchers.cjs
 *
 * READ-ONLY Reconcile Script:
 * Matches DB orders (status 'Cancelled' or null tally_so_guid) against Tally vouchers
 * extracted by scripts/tally-diagnose.cjs (all_vouchers_summary.json).
 *
 * Usage:
 *   node scripts/reconcile-vouchers.cjs <path/to/all_vouchers_summary.json> [path/to/db_orders.json]
 *
 * If db_orders.json is omitted, queries PostgreSQL directly using process.env.DATABASE_URL.
 * STRICT SAFETY RULE: READ-ONLY. Zero database writes, zero Tally writes.
 */

const fs = require('node:fs');
const path = require('node:path');

function normalizeParty(name) {
  if (!name) return '';
  return name.toLowerCase().replaceAll(/[^a-z0-9]/g, '').trim();
}

function parseVoucherNum(numStr) {
  if (!numStr) return null;
  const m = /^(\d+)/.exec(numStr);
  return m ? Number.parseInt(m[1], 10) : null;
}

function parseAmount(amtStr) {
  if (amtStr === undefined || amtStr === null || amtStr === '') return 0;
  const cleaned = String(amtStr).replaceAll(',', '').trim();
  const n = Number.parseFloat(cleaned);
  return Number.isNaN(n) ? 0 : Math.abs(n);
}

function hasOrderNumberMatch(order, voucher) {
  const vNum = parseVoucherNum(voucher.voucherNumber);
  const vRefNum = parseVoucherNum(voucher.orderRef);
  const vVchRefNum = parseVoucherNum(voucher.reference);
  const matchOne = (target) =>
    Boolean(target) && (vNum === target || vRefNum === target || vVchRefNum === target);
  return matchOne(order.order_number) || matchOne(order.number);
}

function computeConfidence(order, voucher) {
  const hasVoucherNumberMatch = hasOrderNumberMatch(order, voucher);

  const orderParty = normalizeParty(order.customer_name || order.party_name || '');
  const voucherParty = normalizeParty(voucher.party);
  const hasPartyMatch = Boolean(orderParty && voucherParty && (orderParty === voucherParty || orderParty.includes(voucherParty) || voucherParty.includes(orderParty)));

  const orderTotal = parseAmount(order.total);
  const voucherTotal = parseAmount(voucher.amount);
  const hasExactAmount = Boolean(orderTotal > 0 && voucherTotal > 0 && Math.abs(orderTotal - voucherTotal) < 1.0);

  let hasExactDate = false;
  if (order.placed_at && voucher.date) {
    const orderDate = new Date(order.placed_at).toISOString().slice(0, 10).replaceAll('-', '');
    const vDate = String(voucher.date).replaceAll('-', '');
    if (orderDate === vDate) {
      hasExactDate = true;
    }
  }

  const reasons = [];
  if (hasVoucherNumberMatch) reasons.push('Exact voucher/order number match');
  if (hasPartyMatch) reasons.push('Exact party match');
  if (hasExactAmount) reasons.push('Exact amount match (within ₹1)');
  if (hasExactDate) reasons.push('Exact date match');

  // Strict Rule: High confidence = exact voucher number AND exact party AND (exact amount OR exact date).
  // Anything ambiguous = None (15% amount match removed completely).
  if (hasVoucherNumberMatch && hasPartyMatch && (hasExactAmount || hasExactDate)) {
    return {
      confidence: 'High',
      score: 100,
      reasons,
    };
  }

  return {
    confidence: 'None',
    score: 0,
    reasons: reasons.length > 0 ? reasons : ['Ambiguous or insufficient match criteria'],
  };
}

async function getDbOrders(dbOrdersPath) {
  if (dbOrdersPath && fs.existsSync(dbOrdersPath)) {
    console.log(`[Reconcile] Loading DB orders from file: ${dbOrdersPath}`);
    return JSON.parse(fs.readFileSync(dbOrdersPath, 'utf8'));
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('Neither db_orders.json path nor DATABASE_URL environment variable was provided.');
  }

  console.log(`[Reconcile] Querying PostgreSQL for cancelled / unlinked orders (READ-ONLY)...`);
  const { Client } = require('pg');
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  try {
    const res = await client.query(`
      SELECT 
        o.id,
        o.company_id,
        o.number,
        o.order_number,
        o.status,
        o.total,
        o.placed_at,
        o.ordered_at,
        o.tally_so_guid,
        o.tally_so_number,
        o.tally_so_ref,
        o.reject_reason,
        c.business_name AS customer_name
      FROM app.orders o
      LEFT JOIN app.customers c ON c.id = o.customer_id
      WHERE o.status = 'Cancelled' OR o.tally_so_guid IS NULL
      ORDER BY o.number ASC
    `);
    return res.rows;
  } finally {
    await client.end();
  }
}

function findBestVoucherMatch(order, vouchers) {
  let bestMatch = null;
  let highestScore = -1;
  let bestEval = null;

  for (const voucher of vouchers) {
    const evaluation = computeConfidence(order, voucher);
    if (evaluation.score > highestScore) {
      highestScore = evaluation.score;
      bestMatch = voucher;
      bestEval = evaluation;
    }
  }
  return { bestMatch, bestEval };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('Usage: node scripts/reconcile-vouchers.cjs <path/to/all_vouchers_summary.json> [path/to/db_orders.json]');
    process.exit(1);
  }

  const summaryPath = path.resolve(process.cwd(), args[0]);
  const dbOrdersPath = args[1] ? path.resolve(process.cwd(), args[1]) : null;

  if (!fs.existsSync(summaryPath)) {
    console.error(`Error: Vouchers summary file not found: ${summaryPath}`);
    process.exit(1);
  }

  const vouchers = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  console.log(`[Reconcile] Loaded ${vouchers.length} vouchers from ${summaryPath}`);

  const orders = await getDbOrders(dbOrdersPath);
  console.log(`[Reconcile] Loaded ${orders.length} orders needing reconciliation (status Cancelled or null tally_so_guid)\n`);

  const results = [];

  for (const order of orders) {
    const { bestMatch, bestEval } = findBestVoucherMatch(order, vouchers);

    if (bestMatch && bestEval.confidence !== 'None') {
      results.push({
        orderId: order.id,
        number: order.number,
        orderNumber: order.order_number,
        party: order.customer_name || 'N/A',
        status: order.status,
        currentGuid: order.tally_so_guid,
        total: order.total,
        matchedVoucher: {
          guid: bestMatch.guid,
          voucherNumber: bestMatch.voucherNumber,
          voucherType: bestMatch.voucherType,
          date: bestMatch.date,
          party: bestMatch.party,
          amount: bestMatch.amount,
          orderRef: bestMatch.orderRef || bestMatch.reference,
          isCancelled: bestMatch.isCancelled,
        },
        confidence: bestEval.confidence,
        score: bestEval.score,
        reasons: bestEval.reasons,
      });
    } else {
      results.push({
        orderId: order.id,
        number: order.number,
        orderNumber: order.order_number,
        party: order.customer_name || 'N/A',
        status: order.status,
        currentGuid: order.tally_so_guid,
        total: order.total,
        matchedVoucher: null,
        confidence: 'None',
        score: 0,
        reasons: ['No matching voucher found in Tally FY summary'],
      });
    }
  }

  // Print results table
  console.log('='.repeat(120));
  console.log(
    'Req#'.padEnd(6) +
    'Ord#'.padEnd(6) +
    'Party'.padEnd(25) +
    'DB Status'.padEnd(12) +
    'DB Amount'.padEnd(12) +
    'Tally Vch#'.padEnd(12) +
    'Tally Amount'.padEnd(14) +
    'Confidence'.padEnd(12) +
    'Tally GUID'
  );
  console.log('='.repeat(120));

  for (const r of results) {
    const vchNo = r.matchedVoucher ? r.matchedVoucher.voucherNumber : '-';
    const vchAmt = r.matchedVoucher ? `₹${r.matchedVoucher.amount}` : '-';
    const vchGuid = r.matchedVoucher ? r.matchedVoucher.guid : '-';

    console.log(
      String(r.number ?? '-').padEnd(6) +
      String(r.orderNumber ?? '-').padEnd(6) +
      String(r.party).slice(0, 24).padEnd(25) +
      String(r.status).slice(0, 11).padEnd(12) +
      (`₹${r.total ?? 0}`).padEnd(12) +
      String(vchNo).padEnd(12) +
      String(vchAmt).padEnd(14) +
      String(r.confidence).padEnd(12) +
      String(vchGuid)
    );
  }
  console.log('='.repeat(120));

  const outReportPath = path.resolve(process.cwd(), 'reconciliation_report.json');
  fs.writeFileSync(outReportPath, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\n[Reconcile] Full JSON report written to: ${outReportPath}`);
  console.log('[Reconcile] ZERO database writes performed. Complete.\n');
}

if (Object.is(require.main, module)) {
  main().catch((err) => {
    console.error(`[Reconcile ERROR] ${err.message}`);
    process.exit(1);
  });
}

module.exports = { computeConfidence, normalizeParty };
