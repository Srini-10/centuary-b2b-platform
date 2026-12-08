#!/usr/bin/env node
/**
 * Read-only report of unlinked Tally receipts (kind = 'receipt', resolved_at is null)
 * grouped by reason, plus top 20 parties by amount.
 * Refuses non-local databases.
 *
 * Usage:
 *   node apps/api/scripts/unlinked-receipts-report.mjs [companyId]
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.resolve(__dirname, '..');
const require = createRequire(path.join(apiDir, 'package.json'));
const pg = require('pg');

function loadLocalEnv() {
  const envPath = path.join(apiDir, '.env');
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 0) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

loadLocalEnv();
const dbUrl = process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL;
assertLocalDatabase(dbUrl);

const companyId = process.argv[2] || '00000000-0000-4000-8000-000000000001';
const client = new pg.Client({ connectionString: dbUrl });
await client.connect();

try {
  const byReason = await client.query(
    `select
       coalesce(payload->>'reason', 'unknown') as reason,
       count(*)::int as receipts,
       coalesce(sum(coalesce((payload->>'amount')::numeric, 0)), 0)::numeric(14,2) as total_amount
     from app.tally_errors
     where company_id = $1 and kind = 'receipt' and resolved_at is null
     group by 1
     order by total_amount desc, receipts desc`,
    [companyId],
  );

  const topParties = await client.query(
    `select
       coalesce(nullif(trim(payload->>'party'), ''), '(unknown)') as party,
       count(*)::int as receipts,
       coalesce(sum(coalesce((payload->>'amount')::numeric, 0)), 0)::numeric(14,2) as total_amount
     from app.tally_errors
     where company_id = $1 and kind = 'receipt' and resolved_at is null
     group by 1
     order by total_amount desc, receipts desc
     limit 20`,
    [companyId],
  );

  console.log(JSON.stringify({ companyId, byReason: byReason.rows, topParties: topParties.rows }, null, 2));
} finally {
  await client.end();
}
