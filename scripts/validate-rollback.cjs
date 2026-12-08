const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { Client } = require(path.join(__dirname, '..', 'apps', 'api', 'node_modules', 'pg'));

function assertLocalhost(host) {
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error(`ABORT: Host '${host}' is NOT local (127.0.0.1 or localhost)! Refusing to run.`);
  }
}

async function recreateTestDb(config) {
  console.log('--- Step 1: Re-create cpm_rollback_test on local Supabase ---');
  const rootClient = new Client({ ...config, database: 'postgres' });
  await rootClient.connect();
  await rootClient.query('DROP DATABASE IF EXISTS cpm_rollback_test WITH (FORCE)');
  await rootClient.query('CREATE DATABASE cpm_rollback_test');
  await rootClient.end();

  const client = new Client({ ...config, database: 'cpm_rollback_test' });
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
  return client;
}

function applySqlFiles(client, dir, files) {
  const statements = files.flatMap((file) => {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    return sql.split('--> statement-breakpoint').filter((stmt) => stmt.trim());
  });
  return statements.reduce(
    (chain, stmt) => chain.then(() => client.query(stmt)),
    Promise.resolve(),
  );
}

function dumpAppSchema(targetPath) {
  const raw = execFileSync(
    '/usr/local/bin/docker',
    ['exec', 'supabase_db_centuary', 'pg_dump', '-U', 'postgres', '--schema-only', '-n', 'app', 'cpm_rollback_test'],
    { encoding: 'utf8' },
  );
  const cleaned = raw
    .split('\n')
    .filter((line) => !/^\\[un]*restrict/.test(line))
    .join('\n');
  fs.writeFileSync(targetPath, cleaned, 'utf8');
}

async function seedOutboxStatuses(client) {
  console.log('--- Step 5: Seed rows with EVERY new status in tally_outbox ---');
  const companyRes = await client.query(`
    INSERT INTO app.companies (tally_name, name, enabled)
    VALUES ('Rollback Test Company', 'Rollback Co', true)
    RETURNING id;
  `);
  const companyId = companyRes.rows[0].id;
  const statuses = ['synced', 'syncing', 'needs_review', 'pending', 'failed', 'picked', 'done'];
  await Promise.all(
    statuses.map((st) =>
      client.query(
        `
      INSERT INTO app.tally_outbox (company_id, kind, ref_id, action, status, payload)
      VALUES ($1, 'ledger', gen_random_uuid(), 'upsert', $2, '{}');
    `,
        [companyId, st],
      ),
    ),
  );
  console.log(`Seeded ${statuses.length} test rows with statuses: ${statuses.join(', ')}`);
}

async function verifyStatuses(client) {
  console.log('--- Step 7: Verify status conversions in app.tally_outbox ---');
  const remaining = await client.query('SELECT DISTINCT status FROM app.tally_outbox;');
  const remainingStatuses = remaining.rows.map((r) => r.status).sort((a, b) => a.localeCompare(b));
  console.log('Statuses remaining in tally_outbox after rollback:', remainingStatuses);

  const oldAllowed = new Set(['pending', 'picked', 'done', 'failed']);
  for (const st of remainingStatuses) {
    if (!oldAllowed.has(st)) {
      throw new Error(`Invalid status '${st}' remained after rollback!`);
    }
  }
  console.log('Status conversion check PASSED: only legacy statuses exist and satisfy old CHECK constraint.');
}

function diffSchemas(prePath, postPath) {
  console.log('--- Step 9: Diffing schemas ---');
  try {
    const diff = execFileSync('/usr/bin/diff', ['-u', prePath, postPath], { encoding: 'utf8' });
    if (diff.trim()) {
      console.log('DIFF DETECTED:\n', diff);
    } else {
      console.log('SUCCESS: Schema before Phase 1 and schema after rollback are IDENTICAL!');
    }
  } catch (err) {
    if (err.stdout) {
      console.log('DIFF DETECTED:\n', err.stdout);
    } else {
      console.error(err);
    }
  }
}

async function run() {
  const config = { host: '127.0.0.1', port: 54322, user: 'postgres', password: 'postgres' };
  assertLocalhost(config.host);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cz-rollback-'));
  const prePath = path.join(tmpDir, 'schema_pre_clean.sql');
  const postPath = path.join(tmpDir, 'schema_post_clean.sql');
  const client = await recreateTestDb(config);

  try {
    console.log('--- Step 2: Apply pre-Phase 1 migrations (up to 20261119120000) ---');
    const dir = path.join(__dirname, '..', 'supabase', 'migrations');
    const allFiles = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort((a, b) => a.localeCompare(b));
    const prePhase1Files = allFiles.filter((f) => f <= '20261119120000_tally_missing_vouchers.sql');
    const phase1Files = allFiles.filter((f) => f > '20261119120000_tally_missing_vouchers.sql');

    await applySqlFiles(client, dir, prePhase1Files);
    console.log('--- Step 3: Snapshot schema PRE Phase 1 ---');
    dumpAppSchema(prePath);

    console.log('--- Step 4: Apply Phase 1 migrations ---');
    await applySqlFiles(client, dir, phase1Files);

    await seedOutboxStatuses(client);

    console.log('--- Step 6: Execute Down-Migration ---');
    const downSql = fs.readFileSync(
      path.join(__dirname, '..', 'supabase', 'down_migrations', '20261120_phase1_down.sql'),
      'utf8',
    );
    await client.query(downSql);

    await verifyStatuses(client);

    console.log('--- Step 8: Snapshot schema POST Rollback ---');
    dumpAppSchema(postPath);
    diffSchemas(prePath, postPath);
  } finally {
    await client.end().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
