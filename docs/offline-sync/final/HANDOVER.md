# Handover Guide: Offline Sync V2 & Connector Hardening

## 1. Components Built & Architecture

The Offline Sync V2 subsystem delivers crash-resilient, at-least-once outbox synchronization between the CPM platform and client on-premise Tally Prime instances.

- **`apps/tally-connector`**:
  - **V2 Sync Engine (`src/sync-v2.ts`)**: Batched, order-grouped sync loop with strict event sequencing (`create` -> `alter` -> `cancel`), pre-flight master cache validation, and proactive idempotency lookups.
  - **API Client & Pending Results Persistence (`src/api-client.ts`)**: Time-budgeted exponential retry (0.5s doubling to 8s cap, ±20% jitter) for transient failures (HTTP 429, 5xx, network errors). Outbox results not reportable within budget are saved to `pending-results.json` via atomic rename and flushed at the start of every cycle. 409 responses drop the batch immediately.
  - **Config & Mode Selection (`src/config.ts`, `src/main.ts`)**: Defaults to `mode: 'legacy'`. Windows services store persistent state in `%ProgramData%\Centuary` (never `process.cwd()`).
  - **Tally Client & Diagnostics (`src/tally-client.ts`, `src/verify-tally.ts`)**: Pre-batch Tally readiness ping (`checkReadiness`), targeted single-voucher lookups (`lookupVoucher`), direct XML import (`importXml`), and CLI verification suite (`verify-tally`).
- **Database & Supabase API (`apps/api`, `supabase/migrations`)**:
  - Outbox leasing mechanism with automatic expiration (`app.claim_tally_outbox` / `app.release_expired_leases`).
  - Idempotent voucher numbering with web voucher counters (`app.web_voucher_counters`).
  - Backward compatibility with legacy sync endpoints and schema rollback safety.

---

## 2. Test Suite Commands & Verification Results

### API Tests
```bash
# Run full API test suite:
pnpm --filter @cz/api test

# Run isolated real crash-recovery E2E suite:
pnpm --filter @cz/api run test:crash
```
- **Results**: 17 Test Files (16 passed, 1 failed), 222 Tests (219 passed, 1 skipped, 2 failed).
- **Expected Baseline Failures (Known pre-existing, unrelated to offline sync)**:
  1. `test/order-flow.e2e-spec.ts > placing orders > gives a salesperson's order the best proforma offer and the chosen size and GSM` (Assertion mismatch on `cutPiece` vs `tan`).
  2. `test/order-flow.e2e-spec.ts > companies > sweeps a company switched on before its whole book was read, then reads from its cursor again` (Cursor key mismatch).
- **All other test suites pass completely**, including all 13 scenarios in `test/connector-crash-recovery.e2e-spec.ts` and `test/real-legacy-connector.e2e-spec.ts`.

### Connector Tests
```bash
pnpm --filter @cz/tally-connector test
```
- **Results**: 23 suites, 108 tests, **108 passed, 0 failed**. Covers legacy default proof, crash recovery, pending results persistence, corrupted file recovery, retry backoff, and verify-tally CLI.

### Rollback Validation
```bash
node scripts/validate-rollback.cjs
```
- **Results**: `SUCCESS: Schema before Phase 1 and schema after rollback are IDENTICAL!`.

---

## 3. Connector Bundle Build

To build the standalone single-file executable bundle for distribution:
```bash
pnpm --filter @cz/tally-connector build
```
- Produces: `apps/tally-connector/dist/centuary-tally-connector.cjs`.
- For Windows deployment packaging: `pnpm --filter @cz/tally-connector package` bundles the script with `node.exe` and `centuary-tally-connector.cmd`.

---

## 4. Database Migrations (Phase 1 & V2)

The 20 most recent migrations (from `01-migrations.txt`):
1. `20261105120000_order_date_and_party_snapshot.sql`
2. `20261106221500_agent_companies_tally_ledger_group.sql`
3. `20261117120000_party_delivery_place_transport.sql`
4. `20261119120000_tally_missing_vouchers.sql`
5. `20261120100000_devices_and_order_offline_fields.sql`
6. `20261120110000_tally_outbox_offline_upgrade.sql`
7. `20261120120000_master_cache_reconciliation_audit.sql`
8. `20261120130000_claim_outbox_and_lease_functions.sql`
9. `20261120140000_app_api_offline_policies.sql`
10. `20261120150000_tally_outbox_pending_index_fix.sql`
11. `20261120160000_restrict_realtime_orders_columns.sql`
12. `20261120170000_claim_outbox_legacy_compatibility.sql`
13. `20261120180000_companies_offline_sync_v2.sql`
14. `20261120190000_drop_orders_from_realtime_publication.sql`
15. `20261120200000_connectors_and_claim_outbox_flag_check.sql`
16. `20261120210000_connector_rotation_and_last_seen.sql`
17. `20261120220000_orders_number_company_unique.sql`
18. `20261120230000_tally_outbox_pending_status_idx_compat.sql`
19. `20261120240000_web_voucher_counters.sql`

---

## 5. Critical Deployment Blocker: `tally_outbox_pending_status_idx`

> [!CAUTION]
> **MANDATORY PREREQUISITE BEFORE ENABLING V2 SYNC FOR ANY COMPANY**:
> Migration `20261120230000_tally_outbox_pending_status_idx_compat.sql` created a temporary index:
> ```sql
> CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
> ON app.tally_outbox (company_id, kind, ref_id)
> WHERE (status = 'pending');
> ```
> This exists solely so the older `origin/main` API on Vercel does not crash on `ON CONFLICT (company_id, kind, ref_id) WHERE status = 'pending'`.
>
> **Action Required**: Once the new API from this PR is deployed, run the following SQL in Supabase SQL editor **BEFORE** setting `offline_sync_v2 = true` for any company:
> ```sql
> DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
> ```
> Failing to drop this index will cause orders with multiple events (e.g. create + alter or create + cancel) to fail unique constraint checks.

---

## 6. Untested Real-Environment Items

While all components have been verified via end-to-end integration tests using real child processes, real PostgreSQL databases, and mock Tally HTTP XML servers, the following physical deployment variables require on-site validation:
1. **Specific Physical Windows Service Account Permissions**: Confirm the Windows service account (e.g., `NT AUTHORITY\LocalSystem` or `LocalService`) has read/write permissions to `%ProgramData%\Centuary`.
2. **Client-Specific Antivirus / HTTPS Inspection**: Ensure endpoint antivirus or corporate proxies do not terminate or inspect HTTPS connections between the connector and `api.centuary.in`.
3. **Physical Tally Prime ODBC/XML Port Binding**: Ensure Tally Prime is opened with company books loaded and configured to listen on port 9000 (`Accept HTTP/XML requests: Yes`). Use `centuary-tally-connector verify-tally` on the client PC to validate before starting the service.

---

## 7. Commits That Are Not Part of This Work

The following branches/commits are unrelated to the offline-sync work and exist as local-only branches in this repository:
1. `fix/tally-xml-encoding` (commit `0ad6de4`, local only)
2. `delivery-place-fixes` (three delivery-place commits: `daafcc3`, `a3d6991`, `1305ae5`, local only)

These must be pushed, reviewed, and landed separately by their respective owner; they have been cleanly separated from this branch's history.
