# Phase 1 Database Migration Promotion Runbook

This runbook documents the exact procedures, migration filenames, verification queries, operational rehearsing, and rollback steps for promoting the Phase 1 Offline Sync & Tally Connector database changes.

---

## 1. Safety and Prerequisites

- **Network Boundary:** All migrations must be applied using standard migration tooling (`supabase db push` or sequential psql in a transaction).
- **Environment Exclusivity:** Production/staging changes must be applied during an approved maintenance window. Rehearsals MUST be completed on a restored staging copy prior to production application.
- **No Secrets:** Never log database passwords or service-role keys.

---

## 2. Migration Sequence (14 Migrations)

Apply the migrations in the exact numerical timestamp order:

1. `20261120100000_devices_and_order_offline_fields.sql`
   - Adds offline audit fields to `app.orders` (`device_id`, `fy`, `counter`, `voucher_no`, `server_received_at`, `corrected_created_at`, `clock_skew_ms`, `clock_skew_flag`, `sync_status`).
   - Creates `app.devices` and `app.device_counters` tables.
   - Enforces unique constraints: `(device_id, fy, counter)` and `(company_id, voucher_no)`.

2. `20261120110000_tally_outbox_offline_upgrade.sql`
   - In-place upgrade of `app.tally_outbox` with `event_seq`, `event_type`, `tally_guid`, leases (`claimed_by`, `claimed_until`), error codes, and review fields.
   - Replaces `status` check constraint with new enum statuses (`pending`, `syncing`, `synced`, `needs_review`, `failed`, `cancelled`).
   - Creates index `idx_tally_outbox_claimable` and unique constraint `uq_tally_outbox_order_seq`.

3. `20261120120000_master_cache_reconciliation_audit.sql`
   - Creates `app.connectors`, `app.master_cache`, `app.reconciliation_runs`.
   - Extends `app.audit_log` with `target_type`, `target_id`, `reason`, `details`.

4. `20261120130000_claim_outbox_and_lease_functions.sql`
   - Adds RPC function `app.claim_outbox(p_worker_id, p_company_id, p_batch_size)`.
   - Adds RPC function `app.release_expired_leases()`.

5. `20261120140000_app_api_offline_policies.sql`
   - Configures RLS policies for `app.tally_outbox`, `app.master_cache`, `app.reconciliation_runs`, `app.audit_log`.

6. `20261120150000_tally_outbox_pending_index_fix.sql`
   - Recreates partial unique index `tally_outbox_pending_key` on `(company_id, kind, ref_id)` where `status = 'pending' AND order_id IS NULL` to preserve legacy idempotency while allowing multi-event order histories.

7. `20261120160000_restrict_realtime_orders_columns.sql`
   - Prevents sensitive internal fields from being broadcast via Supabase Realtime.

8. `20261120170000_claim_outbox_legacy_compatibility.sql`
   - Replaces `app.claim_outbox` with legacy status mapping (`done` -> `synced`, `picked` -> `syncing`).

9. `20261120180000_companies_offline_sync_v2.sql`
   - Adds `offline_sync_v2 BOOLEAN NOT NULL DEFAULT false` to `app.companies`.

10. `20261120190000_drop_orders_from_realtime_publication.sql`
    - Ensures `app.orders` is completely removed from `supabase_realtime` publication to prevent device state leaks.

11. `20261120200000_connectors_and_claim_outbox_flag_check.sql`
    - Enforces mutual exclusivity: `app.claim_outbox` refuses companies with `offline_sync_v2 = false`.

12. `20261120210000_connector_rotation_and_last_seen.sql`
    - Adds `previous_token_id`, `previous_token_expires_at`, `last_seen_at` to `app.connectors`.

13. `20261120220000_orders_number_company_unique.sql`
    - Replaces global unique constraint on `app.orders.number` with per-company unique index `orders_company_number_idx ON app.orders (company_id, number)`.

14. `20261120230000_tally_outbox_pending_status_idx_compat.sql`
    - Creates temporary compatibility index `tally_outbox_pending_status_idx ON app.tally_outbox (company_id, kind, ref_id) WHERE (status = 'pending')` so legacy `origin/main` code on Vercel does not fail on order approvals.
    - **CRITICAL BLOCKER:** This index MUST be dropped (`DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;`) before enabling `offline_sync_v2 = true` for ANY company! Multiple sequential pending events for the same order will violate this index and abort order processing.

---

## 3. Pre-Migration Backup & Restored-Copy Rehearsal

### Step 3.1: Pre-Migration Database Snapshot
Before applying migrations to staging or production, create a complete physical and logical backup:
```bash
pg_dump --clean --if-exists --no-owner --no-privileges \
  -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> \
  -Fc -f pre_phase1_backup_$(date +%Y%m%d_%H%M%S).dump
```

### Step 3.2: Rehearsal on Restored Copy
1. Restore the backup to a fresh staging/sandbox database:
   ```bash
   createdb -h <SANDBOX_HOST> -U postgres cpm_migration_rehearsal
   pg_restore -h <SANDBOX_HOST> -U postgres -d cpm_migration_rehearsal pre_phase1_backup_*.dump
   ```
2. Apply all 13 migrations sequentially against `cpm_migration_rehearsal`.
3. Snapshot the post-migration schema:
   ```bash
   pg_dump -h <SANDBOX_HOST> -U postgres -d cpm_migration_rehearsal --schema-only -n app > schema_post.sql
   ```
4. Run the rollback script `supabase/down_migrations/20261120_phase1_down.sql`.
5. Snapshot the rolled-back schema:
   ```bash
   pg_dump -h <SANDBOX_HOST> -U postgres -d cpm_migration_rehearsal --schema-only -n app > schema_rolled_back.sql
   ```
6. Verify schema diff against the pre-migration snapshot:
   ```bash
   diff -u schema_pre.sql schema_rolled_back.sql
   ```
   *Expected output: Empty (zero schema drift).*

---

## 4. Post-Migration Verification Queries

Execute each query below after applying the migrations to confirm successful schema migration.

### Query 1: Verify Routine Existence (`release_expired_leases` and `claim_outbox`)
```sql
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'app'
  AND routine_name IN ('release_expired_leases', 'claim_outbox')
ORDER BY routine_name;
```
**Expected Result:**
```
      routine_name      | routine_type 
------------------------+--------------
 claim_outbox           | FUNCTION
 release_expired_leases | FUNCTION
(2 rows)
```

### Query 2: Verify Outbox Indexes (`idx_tally_outbox_claimable` and `tally_outbox_pending_key`)
```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'app'
  AND tablename = 'tally_outbox'
  AND indexname IN ('idx_tally_outbox_claimable', 'tally_outbox_pending_key')
ORDER BY indexname;
```
**Expected Result:**
```
         indexname          |                                                                             indexdef                                                                              
----------------------------+-------------------------------------------------------------------------------------------------------------------------------------------------------------------
 idx_tally_outbox_claimable | CREATE INDEX idx_tally_outbox_claimable ON app.tally_outbox USING btree (company_id, next_retry_at, event_seq) WHERE (status = 'pending'::text)
 tally_outbox_pending_key   | CREATE UNIQUE INDEX tally_outbox_pending_key ON app.tally_outbox USING btree (company_id, kind, ref_id) WHERE ((status = 'pending'::text) AND (order_id IS NULL))
(2 rows)
```

### Query 3: Verify Connector Token Rotation Columns (`previous_token_id`, `previous_token_expires_at`)
```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'app'
  AND table_name = 'connectors'
  AND column_name IN ('previous_token_id', 'previous_token_expires_at', 'last_seen_at')
ORDER BY column_name;
```
**Expected Result:**
```
        column_name         |        data_type        | is_nullable 
----------------------------+-------------------------+-------------
 last_seen_at               | timestamp with time zone | YES
 previous_token_expires_at  | timestamp with time zone | YES
 previous_token_id          | text                    | YES
(3 rows)
```

### Query 4: Verify Orders Constraints (`orders_company_number_idx` and Per-FY Uniqueness)
```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'app'
  AND tablename = 'orders'
  AND indexname IN ('orders_company_number_idx', 'uq_orders_device_fy_counter', 'uq_orders_company_voucher_no')
ORDER BY indexname;
```
**Expected Result:**
```
          indexname           |                                              indexdef                                               
------------------------------+-----------------------------------------------------------------------------------------------------
 orders_company_number_idx    | CREATE UNIQUE INDEX orders_company_number_idx ON app.orders USING btree (company_id, number)
 uq_orders_company_voucher_no | CREATE UNIQUE INDEX uq_orders_company_voucher_no ON app.orders USING btree (company_id, voucher_no)
 uq_orders_device_fy_counter  | CREATE UNIQUE INDEX uq_orders_device_fy_counter ON app.orders USING btree (device_id, fy, counter)
(3 rows)
```

### Query 5: Verify Realtime Publication Exclusion
```sql
SELECT c.relname
FROM pg_publication_rel pr
JOIN pg_class c ON c.oid = pr.prrelid
JOIN pg_publication p ON p.oid = pr.prpubid
WHERE p.pubname = 'supabase_realtime' AND c.relname = 'orders';
```
**Expected Result:**
```
 relname 
---------
(0 rows)
```

---

## 5. Post-Promotion Smoke-Test Procedure

1. **Legacy Connector Smoke-Test (Flag-OFF Company):**
   - Create a test order for a company with `offline_sync_v2 = false`.
   - Call legacy `POST /tally/pick` with legacy connector token.
   - Assert the order event is returned.
   - Call legacy `POST /tally/ack` and assert status is marked `synced` (`done`).
   - Call `POST /v1/connector/tally/outbox/claim` with legacy connector token and assert HTTP 401 Unauthorized.

2. **Offline V2 Sync Smoke-Test (Flag-ON Company):**
   - Ensure target company has `offline_sync_v2 = true`.
   - Upload offline order via `POST /v1/orders/offline` with `device_sent_at` matching current time.
   - Assert HTTP 201 Created with generated `voucher_no` (`APP/26-27/D01-XXXX`).
   - Call `POST /v1/connector/tally/outbox/claim` with valid bearer connector token.
   - Assert claimed item has `event_seq = 1`, `event_type = 'create'`, and correct payload.
   - Post result via `POST /v1/connector/tally/outbox/result` with `status: 'synced'`.
   - Query order in database to confirm `sync_status = 'synced'`.

---

## 6. First-Sync Monitoring Checklist

Monitor the system continuously for the first 2 hours post-activation:
- [ ] **Lease Expirations:** Check for stuck syncing items:
  ```sql
  SELECT count(*) FROM app.tally_outbox WHERE status = 'syncing' AND claimed_until < now();
  ```
  *(Should remain 0 under normal operation; handled automatically by release_expired_leases).*
- [ ] **Needs Review Queue:** Monitor orders requiring manual resolution:
  ```sql
  SELECT error_code, count(*) FROM app.tally_outbox WHERE status = 'needs_review' GROUP BY error_code;
  ```
- [ ] **Clock Skew Alerts:** Check for devices with significant time drift:
  ```sql
  SELECT device_id, clock_skew_ms, count(*) FROM app.orders WHERE clock_skew_flag = true GROUP BY device_id, clock_skew_ms;
  ```
- [ ] **Connector Last Seen Heartbeat:** Confirm connectors are actively polling:
  ```sql
  SELECT id, company_id, name, last_seen_at FROM app.connectors WHERE is_active = true;
  ```

---

## 7. Rollback Procedure

If severe anomalies or blocking regressions occur, execute the down-migration script:

1. **Stop Connectors:** Gracefully stop or pause background connector services.
2. **Execute Down Migration:**
   ```bash
   psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f supabase/down_migrations/20261120_phase1_down.sql
   ```
3. **Verify Restoration:**
   - Execute verification query to confirm `orders_number_unique` constraint is restored and offline columns are removed.
   - Legacy connector continues normal operation.
