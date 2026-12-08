const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { Client } = createRequire(require.resolve('../apps/api/package.json'))('pg');

async function setup() {
  const host = '127.0.0.1';
  const port = 54322;
  const user = 'postgres';
  const password = 'postgres';

  console.log('--- Step 1: Drop and re-create cpm_incident_test on local Supabase ---');
  const rootClient = new Client({ host, port, user, password, database: 'postgres' });
  await rootClient.connect();
  await rootClient.query('DROP DATABASE IF EXISTS cpm_incident_test WITH (FORCE)');
  await rootClient.query('CREATE DATABASE cpm_incident_test');
  await rootClient.end();

  const client = new Client({ host, port, user, password, database: 'cpm_incident_test' });
  await client.connect();

  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
        CREATE ROLE app_api;
      END IF;
    END $$;
    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid AS $$ SELECT null::uuid $$ LANGUAGE sql;
    CREATE SCHEMA IF NOT EXISTS storage;
    CREATE TABLE IF NOT EXISTS storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    CREATE TABLE IF NOT EXISTS storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid, created_at timestamptz default now(), updated_at timestamptz default now(), last_accessed_at timestamptz default now(), metadata jsonb);
    CREATE PUBLICATION supabase_realtime;
  `);

  console.log('--- Step 2: Apply ALL migrations from supabase/migrations (including Phase 1) ---');
  const dir = path.join(__dirname, '..', 'supabase', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort((a, b) => a.localeCompare(b));
  console.log(`Applying ${files.length} migrations...`);

  const migrationStmts = files.flatMap((f) =>
    fs
      .readFileSync(path.join(dir, f), 'utf8')
      .split('--> statement-breakpoint')
      .filter((stmt) => stmt.trim()),
  );
  await migrationStmts.reduce((chain, stmt) => chain.then(() => client.query(stmt)), Promise.resolve());

  console.log('--- Step 3: Verify index status on tally_outbox ---');
  const idxRes = await client.query(`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'tally_outbox' AND indexname LIKE '%pending%';
  `);
  console.log('Indexes on tally_outbox:', idxRes.rows);

  await client.end();
  console.log('--- cpm_incident_test database ready! ---');
}

setup().catch((err) => {
  console.error('FAILED to setup incident db:', err);
  process.exit(1);
});
