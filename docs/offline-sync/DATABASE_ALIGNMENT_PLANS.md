# Database Alignment & Operational Contingency Plans

This document outlines the two verified operational plans for aligning the shared database and API application code:
1. **ROLL-FORWARD Plan** (Recommended): Deploy this branch's API code, align the codebase with the existing schema, drop the temporary compatibility index, and verify.
2. **ROLLBACK Plan**: Revert all database schema additions via the tested down-migration, restore the legacy index, and revert API code to `origin/main`.

---

## Plan 1: ROLL-FORWARD (Deploy API & Retire Compatibility Index)

### Step 1: Pre-Deployment Snapshot
Take a Point-In-Time-Recovery (PITR) snapshot and a logical backup of the shared database:
```bash
pg_dump --clean --if-exists --no-owner --no-privileges \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -Fc -f "pre_rollforward_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### Step 2: Deploy Branch API to Vercel
Deploy the current branch's API codebase (`apps/api`):
```bash
git checkout main
pnpm --filter @cz/api build
vercel --prod
```
*Why this changes behavior:* This branch's `enqueue()` function matches the `tally_outbox_pending_key` partial index predicate (`WHERE status = 'pending' AND order_id IS NULL`), while routing orders for v2-enabled companies through serialized sequential event numbering.

### Step 3: Verify API Health & Version
Verify that the deployed API is healthy and reachable:
```bash
curl -f https://<api-domain>/v1/health/liveness
curl -f https://<api-domain>/v1/health/readiness
```
*Expected Result:* HTTP 200 `{"status":"ok"}`.

### Step 4: Drop the Compatibility Index
Once the new API is handling traffic, drop the temporary compatibility index:
```sql
DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
```

### Step 5: Verify Index State in PostgreSQL
Run verification query:
```sql
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'tally_outbox' AND indexname LIKE '%pending%';
```
*Expected Result (Exact 1 Row):*
```text
indexname: tally_outbox_pending_key
indexdef: CREATE UNIQUE INDEX tally_outbox_pending_key ON app.tally_outbox USING btree (company_id, kind, ref_id) WHERE ((status = 'pending'::text) AND (order_id IS NULL))
```
Ensure `tally_outbox_pending_status_idx` is NOT returned.

### Step 6: End-to-End Approval Verification
1. Log in to the Web Admin Portal (`apps/admin`).
2. Open a pending order request and click **"Approve order"**.
3. Verify toast displays: `Order approved — ready for packing`.
4. Verify database outbox row:
   ```sql
   SELECT id, company_id, kind, ref_id, action, status, event_seq, event_type
   FROM app.tally_outbox
   WHERE ref_id = '<approved-order-id>';
   ```
   *Expected Result:* 1 row with `status = 'pending'`, `kind = 'sales_order'`, `action = 'create'`.
5. Run or observe the connector: verify the outbox row is picked up and transitioned to `picked` (legacy) or claimed (v2).

---

## Plan 2: ROLLBACK (Full Schema Reversion to origin/main)

### Step 1: Pre-Rollback Snapshot
Take a logical backup before dropping schema additions:
```bash
pg_dump --clean --if-exists --no-owner --no-privileges \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -Fc -f "pre_rollback_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### Step 2: Ensure Compatibility Index Exists During Transit
Ensure the compatibility index exists so in-flight requests do not crash:
```sql
CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
ON app.tally_outbox (company_id, kind, ref_id)
WHERE (status = 'pending');
```

### Step 3: Execute Down-Migration
Execute `supabase/down_migrations/20261120_phase1_down.sql`:
```bash
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  -f supabase/down_migrations/20261120_phase1_down.sql
```
*What this changes:*
- Drops tables: `connectors`, `devices`, `device_counters`, `master_cache`, `reconciliation_runs`.
- Drops RPC functions: `claim_outbox`, `release_expired_leases`.
- Reverts `app.orders` offline columns (`voucher_no`, `device_id`, etc.) and restores global `orders_number_unique`.
- Drops v2 columns on `app.tally_outbox` (`order_id`, `event_seq`, `leases`, etc.) and restores legacy CHECK constraint (`'pending'`, `'picked'`, `'done'`, `'failed'`).
- Drops `tally_outbox_pending_status_idx` and recreates `tally_outbox_pending_key` with predicate `WHERE status = 'pending'`.

### Step 4: Verify Schema State
Run verification queries:
```sql
-- 1. Check tally_outbox columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_schema = 'app' AND table_name = 'tally_outbox'
  AND column_name IN ('order_id', 'event_seq', 'event_type', 'claimed_by');
-- Expected: 0 rows

-- 2. Check pending index
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'tally_outbox' AND indexname LIKE '%pending%';
-- Expected: Exactly 1 row:
-- tally_outbox_pending_key ON app.tally_outbox (company_id, kind, ref_id) WHERE (status = 'pending'::text)

-- 3. Check orders constraint
SELECT conname 
FROM pg_constraint 
WHERE conname = 'orders_number_unique';
-- Expected: Exactly 1 row: orders_number_unique
```

### Step 5: Revert API Deployment
Redeploy the `origin/main` commit to Vercel:
```bash
git checkout origin/main
vercel --prod
```

### Step 6: End-to-End Approval Verification
1. Log in to the Web Admin Portal on mobile/desktop.
2. Approve a pending order request.
3. Verify outbox row:
   ```sql
   SELECT id, company_id, kind, ref_id, action, status 
   FROM app.tally_outbox 
   WHERE ref_id = '<approved-order-id>';
   ```
   *Expected Result:* `status = 'pending'`, `kind = 'sales_order'`, `action = 'create'`.
4. Trigger legacy connector run and verify the row transitions to `picked` then `done`.
