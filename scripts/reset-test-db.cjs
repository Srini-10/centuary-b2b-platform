const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { Client } = createRequire(require.resolve('../apps/api/package.json'))('pg');

async function reset() {
  const host = '127.0.0.1';
  const port = 54322;
  const user = 'postgres';
  const password = 'postgres';
  const dbName = 'cpm_branch_test';

  console.log(`--- Step 1: Drop and re-create ${dbName} on local Supabase ---`);
  const rootClient = new Client({ host, port, user, password, database: 'postgres' });
  await rootClient.connect();
  await rootClient.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await rootClient.query(`CREATE DATABASE ${dbName}`);
  await rootClient.end();

  const client = new Client({ host, port, user, password, database: dbName });
  await client.connect();

  console.log('--- Step 2: Set up required schemas and roles ---');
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

  console.log('--- Step 3: Apply ALL migrations from supabase/migrations ---');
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

  console.log('--- Step 4: Apply supabase/seed.sql ---');
  const seedSqlPath = path.join(__dirname, '..', 'supabase', 'seed.sql');
  if (fs.existsSync(seedSqlPath)) {
    const seedStmts = fs
      .readFileSync(seedSqlPath, 'utf8')
      .split('--> statement-breakpoint')
      .filter((stmt) => stmt.trim());
    await seedStmts.reduce((chain, stmt) => chain.then(() => client.query(stmt)), Promise.resolve());
  }

  await client.end();

  console.log('--- Step 5: Run demo data seed (pnpm --filter @cz/api db:seed) ---');
  execFileSync('/opt/homebrew/bin/pnpm', ['--filter', '@cz/api', 'db:seed'], {
    stdio: 'inherit',
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      DATABASE_URL: `postgresql://${user}:${password}@${host}:${port}/${dbName}`,
    },
  });

  console.log(`--- ${dbName} successfully reset from migrations plus seed! ---`);
}

reset().catch((err) => {
  console.error('FAILED to reset test database:', err);
  process.exit(1);
});
