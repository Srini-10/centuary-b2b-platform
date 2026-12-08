#!/usr/bin/env node
const path = require('node:path');

function getPgClient() {
  try {
    return require('pg').Client;
  } catch {
    try {
      return require(path.join(__dirname, '../apps/api/node_modules/pg')).Client;
    } catch {
      return require(require.resolve('pg', { paths: [__dirname, path.join(__dirname, '../apps/api'), path.join(__dirname, '..')] })).Client;
    }
  }
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let companyId = null;
  let allowRemote = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--allow-remote') {
      allowRemote = true;
    } else if (arg === '--company-id' && args[i + 1]) {
      companyId = args[++i];
    } else if (!arg.startsWith('-') && !companyId) {
      companyId = arg;
    }
  }

  return { companyId, allowRemote };
}

function isLocalHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

async function runDbChecks(client, companyId) {
  let allPassed = true;

  // Check 1: Compatibility index exists
  const idxRes = await client.query(`
    SELECT count(*)::int AS count
    FROM pg_indexes
    WHERE schemaname = 'app'
      AND tablename = 'tally_outbox'
      AND indexname = 'tally_outbox_pending_status_idx'
  `);
  const idxCount = idxRes.rows[0].count;
  if (idxCount === 1) {
    console.log(`[CHECK 1] Compatibility index exists: PASS (count=1)`);
  } else {
    console.log(`[CHECK 1] Compatibility index exists: FAIL (count=${idxCount})`);
    allPassed = false;
  }

  // Check 2: Active or in-flight outbox rows
  const outboxRes = await client.query(`
    SELECT id
    FROM app.tally_outbox
    WHERE company_id = $1
      AND status IN ('pending', 'syncing', 'needs_review', 'picked')
  `, [companyId]);
  const inFlightCount = outboxRes.rows.length;
  if (inFlightCount === 0) {
    console.log(`[CHECK 2] In-flight outbox rows: PASS (count=0)`);
  } else {
    const ids = outboxRes.rows.map(r => r.id).join(', ');
    console.log(`[CHECK 2] In-flight outbox rows: FAIL (count=${inFlightCount}, ids=[${ids}])`);
    allPassed = false;
  }

  // Check 3: Target company status
  const compRes = await client.query(`
    SELECT id, offline_sync_v2
    FROM app.companies
    WHERE id = $1
  `, [companyId]);
  if (compRes.rows.length === 0) {
    console.log(`[CHECK 3] Target company status: FAIL (company not found in database)`);
    allPassed = false;
  } else if (compRes.rows[0].offline_sync_v2 === false) {
    console.log(`[CHECK 3] Target company status: PASS (offline_sync_v2=false)`);
  } else {
    console.log(`[CHECK 3] Target company status: FAIL (offline_sync_v2 is already true)`);
    allPassed = false;
  }

  return allPassed;
}

async function run() {
  const { companyId, allowRemote } = parseArgs(process.argv);

  if (!companyId) {
    console.error('Error: Missing company ID. Usage: node scripts/preflight-enable-v2.cjs <company-id> [--allow-remote]');
    process.exit(1);
  }

  const dbUrl = process.env.PREFLIGHT_DATABASE_URL;
  if (!dbUrl?.trim()) {
    console.error('Error: PREFLIGHT_DATABASE_URL environment variable is required.');
    process.exit(1);
  }

  let hostname = '';
  try {
    const parsed = new URL(dbUrl);
    hostname = parsed.hostname;
  } catch {
    console.error('Error: Invalid PREFLIGHT_DATABASE_URL format.');
    process.exit(1);
  }

  if (!isLocalHost(hostname) && !allowRemote) {
    console.error(`Error: PREFLIGHT_DATABASE_URL points to a non-local host (${hostname}). Pass --allow-remote to allow connecting to external hosts.`);
    process.exit(1);
  }

  const Client = getPgClient();
  const client = new Client({ connectionString: dbUrl });
  try {
    await client.connect();
    await client.query('BEGIN READ ONLY');

    const allPassed = await runDbChecks(client, companyId);

    await client.query('ROLLBACK');

    if (allPassed) {
      console.log('ALL PREFLIGHT CHECKS PASSED: READY FOR V2 CUTOVER');
      process.exit(0);
    } else {
      console.log('PREFLIGHT CHECKS FAILED: NOT READY FOR V2 CUTOVER');
      process.exit(1);
    }
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error(`Error executing preflight checks: ${err.message}`);
    process.exit(1);
  } finally {
    try { await client.end(); } catch {}
  }
}

if (Object.is(require.main, module)) {
  run().catch((err) => {
    console.error(`Error executing preflight checks: ${err.message}`);
    process.exit(1);
  });
}

module.exports = { parseArgs, isLocalHost };
