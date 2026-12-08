# Production Go-Live Checklist & Deployment Runbook

This runbook outlines the exact sequence for promoting Offline Sync v2 and server-assigned voucher numbering to production.

---

## Pre-Deployment Verification Summary
- **Local Isolation:** All rehearsals and tests ran locally on `cpm_branch_test` (port 54322). No remote connections or secrets used.
- **Rollback Validated:** Down-migration tested via `scripts/validate-rollback.cjs`, confirming 100% schema identity pre- and post-rollback.
- **Suite Status:** 206/209 API tests passing (only 2 known origin/main baseline failures remain). 97/97 connector tests passing.

---

## Exact Go-Live Sequence

### Step 1: Staging Credential Audit & Rotation [Needs a Human]
- [ ] Verify that no remote staging or production database credentials remain cached in developer local environment or shell history.
- [ ] If any staging database credentials were used during prior debugging, rotate them in the hosting provider dashboard immediately before production deployment.

### Step 2: Production Database Snapshot [Automated / DBA]
- [ ] Execute a full logical backup of the production database prior to any schema modification:
  ```bash
  pg_dump -h $PROD_HOST -U $PROD_USER -d $PROD_DB -F c -b -v -f "prod_pre_offline_v2_$(date +%Y%m%d_%H%M%S).dump"
  ```
- [ ] Verify the backup file size and integrity.

### Step 3: Check Production Constraint / Index State [Automated Script]
- [ ] Query production to check if the single-event shim index `tally_outbox_pending_status_idx` is present:
  ```sql
  SELECT indexname, indexdef
  FROM pg_indexes
  WHERE schemaname = 'app'
    AND tablename = 'tally_outbox'
    AND indexname IN ('tally_outbox_pending_key', 'tally_outbox_pending_status_idx');
  ```
- [ ] **Expected Pre-State:**
  - If `tally_outbox_pending_status_idx` is present from an emergency fix, record it. It will be dropped after migration in Step 10.
  - If only `tally_outbox_pending_key` (`WHERE status = 'pending' AND order_id IS NULL`) is present, proceed normally.

### Step 4: Rehearse Migrations on Staging [Automated Script]
- [ ] Apply the 3 forward migrations to the staging database:
  - `20261120000001_offline_sync_v2.sql`
  - `20261121000001_web_voucher_numbering.sql`
  - `20261121000002_tally_outbox_v2_status_idx.sql`
- [ ] Verify clean execution with zero errors.

### Step 5: Apply Migrations to Production [Needs a Human / Lead DBA]
- [ ] In a maintenance window or low-traffic period, apply the forward migrations to production:
  ```bash
  psql $PROD_DB -f supabase/migrations/20261120000001_offline_sync_v2.sql
  psql $PROD_DB -f supabase/migrations/20261121000001_web_voucher_numbering.sql
  psql $PROD_DB -f supabase/migrations/20261121000002_tally_outbox_v2_status_idx.sql
  ```
- [ ] Confirm table structures:
  - `app.companies.offline_sync_v2` column exists with default `false`.
  - `app.web_voucher_counters` table created.
  - `app.tally_outbox` has statuses: `pending`, `syncing`, `synced`, `needs_review`, `failed`.
  - Stored procedures `app.assign_web_voucher_number` and `app.claim_outbox` compiled.

### Step 6: Deploy API with Feature Flags OFF [Automated CI/CD]
- [ ] Deploy the API backend to production.
- [ ] Verify environment variables: all companies remain on `offline_sync_v2 = false`.
- [ ] Legacy synchronization endpoints continue serving existing connectors without change.

### Step 7: Smoke Test Production API [Needs a Human]
- [ ] Approve an order in a company running in legacy mode.
- [ ] Verify that legacy outbox event (`status = 'pending'`, `order_id IS NULL`) is created.
- [ ] Verify legacy connector syncs the order and marks status `done`.
- [ ] Confirm zero disruption to existing production operations.

### Step 8: Install Connector v2 on Client Windows PC [Needs a Human / Client IT]
- [ ] Extract connector package to `C:\Centuary\TallyConnector\`.
- [ ] Configure `connector.json` with pilot company UUID and `mode: "v2"`.
- [ ] Run `install-service.cmd` as Administrator (service registered, but kept stopped or paused).

### Step 9: Run Pre-Flight Verification Tool (`verify-tally`) [Needs a Human]
- [ ] Open command prompt in connector directory:
  ```cmd
  node dist\centuary-tally-connector.cjs verify-tally --config connector.json
  ```
- [ ] Confirm all read checks pass: Tally Prime connectivity, open company name, voucher type `App Sales Order`, numbering method `Manual`, and ledger availability.
- [ ] (Optional on test company) Run write check:
  ```cmd
  node dist\centuary-tally-connector.cjs verify-tally --config connector.json --write
  ```
- [ ] Review `verify-report.txt` and confirm zero errors.

### Step 10: Drop Legacy Shim Index (If Present) [Needs a Human / Lead DBA]
- [ ] If `tally_outbox_pending_status_idx` was present in Step 3, drop it now before enabling multi-event v2:
  ```sql
  DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
  ```
- [ ] Confirm that `tally_outbox_v2_active_idx` (`WHERE status IN ('pending', 'syncing', 'needs_review')`) and `tally_outbox_pending_key` are the active indexes.

### Step 11: Flip ONE Pilot Company Flag [Needs a Human / Lead DBA]
- [ ] Enable Offline Sync v2 for exactly ONE pilot company:
  ```sql
  UPDATE app.companies
  SET offline_sync_v2 = true
  WHERE id = '<PILOT_COMPANY_UUID>';
  ```
- [ ] All other companies remain on `offline_sync_v2 = false`.

### Step 12: Start Connector Service & Monitor First Syncs [Needs a Human]
- [ ] Start the service: `start-service.cmd` (or `sc.exe start CentuaryTallyConnector`).
- [ ] Monitor logs: `tail -f logs/connector-YYYY-MM-DD.log`.
- [ ] Approve a test order for the pilot company in CPM Web Admin.
- [ ] Observe outbox row lifecycle in database:
  - Initial state: `status = 'pending'`, `action = 'create'`, `event_seq = 1`, `voucher_no = 'APP/YY-YY/WEB-...'`
  - Claimed state: `status = 'syncing'`, `claimed_by = 'CentuaryTallyConnector'`, `claimed_until = now() + 30s`
  - Final state: `status = 'synced'`, `result = 'Synchronized to Tally'`, `tally_alterid = <id>`
- [ ] Verify voucher appears in Tally Prime under *Gateway of Tally -> Sales Order Book*.

---

## Rollback Triggers & Procedures

### Rollback Triggers (When to Revert)
Revert immediately if any of the following occur during pilot execution:
1. Connector repeatedly encounters unhandled XML errors or halts sync processing.
2. Tally Prime rejects voucher numbering or creates duplicated vouchers.
3. Database locking or deadlocks occur on `app.tally_outbox`.

### Rollback Step 1: Immediate Pilot Disable [Automated / Script]
Disable v2 for the pilot company in the database. This stops all v2 claims instantly:
```sql
UPDATE app.companies
SET offline_sync_v2 = false
WHERE id = '<PILOT_COMPANY_UUID>';
```
Stop the connector service on the client PC:
```cmd
stop-service.cmd
```

### Rollback Step 2: Full Schema Reversion (If Required) [Needs a Human / Lead DBA]
If the entire Phase 1 deployment must be rolled back:
1. Stop all connectors.
2. Run down-migration:
   ```bash
   psql $PROD_DB -f supabase/migrations/20261120000001_offline_sync_v2_down.sql
   ```
3. The down-migration automatically:
   - Converts `synced` -> `done`
   - Converts `syncing` -> `pending`
   - Converts `needs_review` -> `failed`
   - Restores the legacy `chk_tally_outbox_status` constraint.
   - Drops new tables and triggers cleanly without data loss.
4. Verify schema identity against pre-deployment snapshot.
