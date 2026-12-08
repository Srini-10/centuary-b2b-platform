# Step 1 and Step 2 Investigation and Evidence Report

This document reports the empirical results of Steps 1 and 2, based strictly on evidence files saved under `docs/offline-sync/evidence/`.

---

## (a) Failures of `origin/main`'s Code Against Branch Schema

From `docs/offline-sync/evidence/01-incident-reproduction.txt`:

### Phase 1: WITHOUT the Hand-Made Index (`tally_outbox_pending_status_idx`)
When running `origin/main`'s deployed API code against the upgraded branch schema before the index was created:

1. **Order Approval Crash (HTTP 500):**
   ```text
   [EVIDENCE][PHASE 1] Flow 2 (approve order): statusCode = 500 body = {"type":"about:blank","title":"Internal Server Error","status":500,"code":"internal_error","detail":"Something went wrong.","instance":"/v1/orders/9b3e42c6-535f-4b5f-bcc3-f3d714e930b4/approve","requestId":"req-8"}
   ```
   *Underlying PostgreSQL error:* `42P10: there is no unique or exclusion constraint matching the ON CONFLICT specification`.
   *Cause:* `origin/main`'s `enqueue()` runs:
   `INSERT INTO app.tally_outbox ... ON CONFLICT (company_id, kind, ref_id) WHERE status = 'pending' DO UPDATE ...`
   Migration `20261120150000_tally_outbox_pending_index_fix.sql` had replaced `tally_outbox_pending_key` with a partial index requiring `WHERE status = 'pending' AND order_id IS NULL`. Because the index predicate did not match, PostgreSQL rejected the query.

2. **Hard-Delete Blocked on Orders:**
   ```text
   [EVIDENCE][PHASE 1] Flow 6 (delete order): BLOCKED by trigger: Hard delete is forbidden on app.orders. Transition the status to Cancelled instead.
   ```
   *Cause:* Trigger `trg_prevent_order_delete` on `app.orders` blocks all SQL `DELETE` operations.

3. **Operations That Succeeded Even Without the Index:**
   - Flow 1 (place order request): HTTP 200 / created
   - Flow 7 (read order detail Tally status): returned `null` cleanly
   - Flow 8 (read company outbox counts): succeeded
   - Flow 9 (read Tally dashboard status): returned HTTP 200, `syncUser = sync_bot`
   - Flow 10 (legacy connector pick/ack when no outbox items pending): HTTP 200, items = 0

### Phase 2: WITH the Hand-Made Index Added (`tally_outbox_pending_status_idx`)
```text
Adding hand-made index tally_outbox_pending_status_idx...
[EVIDENCE][PHASE 2] Flow 2 (approve order with index): statusCode = 200
[EVIDENCE][PHASE 2] Order successfully approved! ref = 793829/26-27
[EVIDENCE][PHASE 2] Flow 10 (legacy pick): picked items count = 3
[EVIDENCE][PHASE 2] Flow 10 (legacy ack): SUCCESS, item done
[EVIDENCE][PHASE 2] Flow 7 (order detail tally status after pick/ack): {
  state: 'queued',
  voucherNo: '',
  orderNo: '793829/26-27',
  transporterName: 'Self',
  deliveryPlace: 'Salem',
  lineAgentName: 'Ramesh Kumar',
  narration: 'Delivery: Ready Delivery | Transport: Self | Customer remarks: Incident repro order',
  sentAt: null,
  message: ''
}
```
*Conclusion:* With `tally_outbox_pending_status_idx` present, `origin/main`'s order approval, outbox insertion, legacy connector pick, and legacy connector ack all succeed with zero errors.

---

## (b) Places `origin/main` Reads/Writes `tally_outbox` ('picked' / 'done') and Order Deletes

### 1. `tally_outbox` Writes and Reads on `origin/main`:
- `apps/api/src/modules/tally/tally-push.service.ts:157`:
  `UPDATE app.tally_outbox SET status = 'picked', picked_at = now(), run_id = ${runId}, attempts = attempts + 1, updated_at = now() WHERE id IN (SELECT id FROM app.tally_outbox WHERE company_id = ${run.companyId} AND status = 'pending' ...)`
  Transitions rows from `'pending'` to `'picked'`.
- `apps/api/src/modules/tally/tally-push.service.ts`:
  On acknowledgment, transitions rows from `'picked'` to `'done'`:
  `UPDATE app.tally_outbox SET status = 'done', done_at = now() ...`
- `apps/api/src/modules/orders/orders.service.ts`:
  In `withdrawFromTally`:
  `UPDATE app.tally_outbox SET status = 'done', done_at = now(), result = 'Order rejected — not sent to Tally' WHERE company_id = ... AND kind = 'sales_order' AND ref_id = ...`
- **Effect of Branch Backfill:**
  Our backfill migration sets `order_id = ref_id`, `event_seq = 1`, `event_type = 'create'`, and leaves legacy rows in their respective status. Because `status IN ('pending', 'picked', 'done', 'failed')` is preserved by the upgraded CHECK constraint `tally_outbox_status_check`, all legacy queries continue to execute without issue.

### 2. Order Deletes on `origin/main`:
- In application/production code:
  **No production code in `apps/api/src` deletes from `app.orders`**. Orders are transitioned through statuses (`Pending Approval` -> `Approved` / `Rejected` / `Cancelled`). Lines are updated or cancelled, never hard-deleted from `app.orders`.
- In test suites:
  Test cleanup in `apps/api/test/order-flow.e2e-spec.ts:212, 1501, 1571` deletes test orders using direct SQL `DELETE FROM app.orders WHERE id = ANY(...)`.
- **Effect of `trg_prevent_order_delete`:**
  This trigger raises an exception on `DELETE FROM app.orders`. Production code is completely unaffected because it never issues `DELETE`. Test fixtures that reset database state must either truncate/cascade or use transaction rollbacks.

---

## (c) What `approve-order.test.ts` Proves and Does Not Prove

### What it PROVES (5/5 tests passing):
1. **Index Necessity on `origin/main`:** Proves that `origin/main`'s query `INSERT INTO app.tally_outbox ... ON CONFLICT (company_id, kind, ref_id) WHERE status = 'pending'` throws `42P10` when `tally_outbox_pending_status_idx` is missing.
2. **Index Sufficiency on `origin/main`:** Proves that when `tally_outbox_pending_status_idx` is present, `origin/main`'s query executes successfully and upserts the pending row.
3. **The BLOCKER for v2:** Proves that when `tally_outbox_pending_status_idx` is present, enqueuing a second pending event for the same order under v2 (e.g. event_seq 2 for an edit/alter) throws:
   `23505: duplicate key value violates unique constraint "tally_outbox_pending_status_idx"`
   This proves that `tally_outbox_pending_status_idx` **MUST be dropped before enabling `offline_sync_v2` for any company**.
4. **Sequential v2 Safety without the Index:** Proves that once `tally_outbox_pending_status_idx` is dropped, v2 successfully inserts multiple sequential pending events (`create`, `alter`) for the same order without collision.
5. **Branch Code Dual-Compatibility:** Proves that the current branch's `enqueue()` succeeds in approving orders under both flag states:
   - When `offline_sync_v2 = false`, it targets `WHERE status = 'pending' AND order_id IS NULL`.
   - When `offline_sync_v2 = true`, it creates serialized `event_seq` rows locked by `order_id`.

### What it DOES NOT PROVE:
- It does not prove that a live client Tally instance accepts the generated XML payload (that is proven by mock Tally and must be verified on client Tally per `VERIFY_ON_CLIENT_TALLY.md`).
- It does not prove behavior on Windows OS services (covered by checklist in `WINDOWS_TEST_CHECKLIST.md`).

---

## (d) Gate Results (G1, G2, G3)

### Gate G1: Full API Suite Baseline Parity
Raw run against `cpm_branch_test` (from `docs/offline-sync/evidence/02b-order-flow-baseline-failures.txt` and run):
```text
Test Files  1 failed | 14 passed (15)
     Tests  196 passed | 5 failed | 1 skipped (202)
```
The failures are **strictly the known baseline failures** present on `origin/main` (cutPiece vs tan assertion in proforma test and cursor length assertion in history sweep test).
**Status: GATE G1 PASSED.**

### Gate G2: Legacy Tests Pass with `offline_sync_v2 = false`
From `docs/offline-sync/evidence/02e-legacy-safety.txt`:
```text
Clean origin/main worktree legacy tests:
Test Files  1 passed (1)
     Tests  59 passed (59)

Branch legacy connector tests (offline_sync_v2 = false):
Test Files  1 passed (1)
     Tests  3 passed (3)
```
**Status: GATE G2 PASSED.**

### Gate G3: Rollback Validation
From `docs/offline-sync/evidence/02g-rollback-validation.txt`:
```text
--- Step 1: Re-create cpm_rollback_test on local Supabase ---
--- Step 2: Apply pre-Phase 1 migrations (up to 20261119120000) ---
--- Step 3: Snapshot schema PRE Phase 1 ---
--- Step 4: Apply Phase 1 migrations ---
--- Step 5: Seed rows with EVERY new status in tally_outbox ---
Seeded 7 test rows with statuses: synced, syncing, needs_review, pending, failed, picked, done
--- Step 6: Execute Down-Migration ---
--- Step 7: Verify status conversions in app.tally_outbox ---
Statuses remaining in tally_outbox after rollback: [ 'done', 'failed', 'pending', 'picked' ]
Status conversion check PASSED: only legacy statuses exist and satisfy old CHECK constraint.
--- Step 8: Snapshot schema POST Rollback ---
--- Step 9: Diffing schemas ---
SUCCESS: Schema before Phase 1 and schema after rollback are IDENTICAL!
```
**Status: GATE G3 PASSED.**

---

## (e) The Compatibility Migration

- **Filename:** `supabase/migrations/20261120230000_tally_outbox_pending_status_idx_compat.sql`
- **Contents & Functionality:**
  ```sql
  -- Temporary compatibility index to allow deployed origin/main API to continue approving orders
  -- until this branch's API is deployed and offline_sync_v2 is enabled.
  -- MUST be dropped prior to enabling offline_sync_v2 for any company.
  CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
  ON app.tally_outbox (company_id, kind, ref_id)
  WHERE (status = 'pending');
  ```
- **Rollback Pairing:**
  In `supabase/down_migrations/20261120_phase1_down.sql`:
  ```sql
  DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
  ```
  Ensuring full symmetry during rollback testing.
