import fs from 'node:fs';
import pg from 'pg';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';

if (fs.existsSync('.env') && !process.env.DATABASE_URL) {
  process.loadEnvFile('.env');
}

assertLocalDatabase(process.env.DATABASE_URL, 'DATABASE_URL');
if (process.env.DATABASE_ADMIN_URL) {
  assertLocalDatabase(process.env.DATABASE_ADMIN_URL, 'DATABASE_ADMIN_URL');
}

// Drop the origin/main compatibility index on local test DBs so v2 outbox tests pass in any file order.
const adminUrl = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
if (adminUrl) {
  assertLocalDatabase(adminUrl, 'DROP_INDEX_URL');
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query('DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;');
  } finally {
    await client.end();
  }
}
