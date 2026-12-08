# Review Order & Comprehensive Diff Breakdown

_Generated automatically via `scripts/generate-review-order.cjs` from `git diff --numstat origin/main...HEAD`._

**Total Reviewable Code & Documentation Summary**:
`125 files changed, 17164 insertions(+), 115 deletions(-)`

> [!NOTE]
> **Paths for Reviewers to Skip**:
> Raw test execution capture logs and machine-generated evidentiary dumps (`.txt` and `.json` files under `docs/offline-sync/evidence/` and `docs/offline-sync/final/`, as well as `apps/tally-connector/deliverable/`) have been excluded from the line counts and file lists below. Reviewers should skip these evidentiary files during PR code review as they contain verbatim runtime test logs rather than reviewed application or test logic.

---

## Recommended Reading Order

For peer reviewers evaluating the Offline Sync V2 subsystem, follow this sequenced order:

1. **Database Schema & Migrations**:
   - Outbox table structure, leasing columns, retry counters, and lease expiration functions:
     - `supabase/migrations/20261120110000_tally_outbox_offline_upgrade.sql`
     - `supabase/migrations/20261120130000_claim_outbox_and_lease_functions.sql`
     - `supabase/migrations/20261120200000_connectors_and_claim_outbox_flag_check.sql`
     - `supabase/migrations/20261120230000_tally_outbox_pending_status_idx_compat.sql`
     - `supabase/down_migrations/20261120_phase1_down.sql` (Rollback schema)
2. **Backend Domain & Outbox Logic**:
   - Outbox event serialization and sequencing:
     - `apps/api/src/common/tally-outbox/tally-outbox.ts`
   - Outbox claim, result reporting, and lease management:
     - `apps/api/src/modules/tally/tally-push.service.ts`
   - Order placement, alteration, and cancellation outbox triggers:
     - `apps/api/src/modules/orders/orders.service.ts`
   - Scoped connector authentication, token rotation, and grace periods:
     - `apps/api/src/common/auth/connector-auth.service.ts`
3. **Client Connector Engine**:
   - Main entry point, CLI modes, and lifecycle lock:
     - `apps/tally-connector/src/main.ts`
   - V2 Sync cycle, order batching, and error classification:
     - `apps/tally-connector/src/sync-v2.ts`
   - API client, retry budget backoff, atomic persistence, and result flush:
     - `apps/tally-connector/src/api-client.ts`
   - Tally Prime XML envelope generation and Unicode escaping:
     - `apps/tally-connector/src/v2-xml.ts`
     - `apps/tally-connector/src/tally-client.ts`
4. **Automated Test Suites**:
   - Isolated API secret-logging audit: `apps/api/test/connector-secret-leak.e2e-spec.ts`
   - Real process crash-recovery suite: `apps/api/test/connector-crash-recovery.e2e-spec.ts`
   - Real legacy connector backward-compatibility test: `apps/api/test/real-legacy-connector.e2e-spec.ts`
   - Connector secret-logging audit: `apps/tally-connector/src/secret-logging-audit.test.ts`
   - Connector unit and persistence tests: `apps/tally-connector/src/*.test.ts`

---

## Detailed File Breakdown by Group (Excluding Raw Evidence)

### 1. Migrations (`supabase/migrations` & `down_migrations`)
| File | Changes |
| :--- | :--- |
| `supabase/down_migrations/20261120_phase1_down.sql` | `+122, -0` |
| `supabase/migrations/20261029090000_stock_category_masters.sql` | `+11, -2` |
| `supabase/migrations/20261031120000_order_number.sql` | `+3, -2` |
| `supabase/migrations/20261120100000_devices_and_order_offline_fields.sql` | `+145, -0` |
| `supabase/migrations/20261120110000_tally_outbox_offline_upgrade.sql` | `+124, -0` |
| `supabase/migrations/20261120120000_master_cache_reconciliation_audit.sql` | `+125, -0` |
| `supabase/migrations/20261120130000_claim_outbox_and_lease_functions.sql` | `+97, -0` |
| `supabase/migrations/20261120140000_app_api_offline_policies.sql` | `+19, -0` |
| `supabase/migrations/20261120150000_tally_outbox_pending_index_fix.sql` | `+6, -0` |
| `supabase/migrations/20261120160000_restrict_realtime_orders_columns.sql` | `+23, -0` |
| `supabase/migrations/20261120170000_claim_outbox_legacy_compatibility.sql` | `+77, -0` |
| `supabase/migrations/20261120180000_companies_offline_sync_v2.sql` | `+4, -0` |
| `supabase/migrations/20261120190000_drop_orders_from_realtime_publication.sql` | `+14, -0` |
| `supabase/migrations/20261120200000_connectors_and_claim_outbox_flag_check.sql` | `+110, -0` |
| `supabase/migrations/20261120210000_connector_rotation_and_last_seen.sql` | `+6, -0` |
| `supabase/migrations/20261120220000_orders_number_company_unique.sql` | `+4, -0` |
| `supabase/migrations/20261120230000_tally_outbox_pending_status_idx_compat.sql` | `+15, -0` |
| `supabase/migrations/20261120240000_web_voucher_counters.sql` | `+14, -0` |


### 2. API Source (`apps/api/src`)
| File | Changes |
| :--- | :--- |
| `apps/api/src/app.module.ts` | `+2, -0` |
| `apps/api/src/common/auth/auth.guard.ts` | `+5, -1` |
| `apps/api/src/common/auth/connector-auth.service.ts` | `+78, -11` |
| `apps/api/src/common/auth/decorators.ts` | `+10, -0` |
| `apps/api/src/common/auth/tokens.service.ts` | `+31, -0` |
| `apps/api/src/common/tally-outbox/tally-outbox.ts` | `+53, -5` |
| `apps/api/src/database/schema/audit.ts` | `+10, -2` |
| `apps/api/src/database/schema/companies.ts` | `+1, -0` |
| `apps/api/src/database/schema/devices.ts` | `+60, -0` |
| `apps/api/src/database/schema/index.ts` | `+1, -0` |
| `apps/api/src/database/schema/ordering.ts` | `+16, -0` |
| `apps/api/src/database/schema/tally.ts` | `+101, -4` |
| `apps/api/src/modules/companies/companies.controller.ts` | `+7, -1` |
| `apps/api/src/modules/companies/companies.dto.ts` | `+7, -0` |
| `apps/api/src/modules/companies/companies.service.ts` | `+47, -1` |
| `apps/api/src/modules/devices/devices.controller.ts` | `+26, -0` |
| `apps/api/src/modules/devices/devices.dto.ts` | `+15, -0` |
| `apps/api/src/modules/devices/devices.module.ts` | `+10, -0` |
| `apps/api/src/modules/devices/devices.service.ts` | `+81, -0` |
| `apps/api/src/modules/orders/order-review.controller.ts` | `+43, -0` |
| `apps/api/src/modules/orders/order-review.dto.ts` | `+20, -0` |
| `apps/api/src/modules/orders/order-review.service.ts` | `+305, -0` |
| `apps/api/src/modules/orders/orders.controller.ts` | `+9, -0` |
| `apps/api/src/modules/orders/orders.dto.ts` | `+10, -0` |
| `apps/api/src/modules/orders/orders.module.ts` | `+8, -2` |
| `apps/api/src/modules/orders/orders.repository.ts` | `+2, -1` |
| `apps/api/src/modules/orders/orders.service.ts` | `+325, -17` |
| `apps/api/src/modules/tally/connector.controller.ts` | `+50, -1` |
| `apps/api/src/modules/tally/tally-masters.service.ts` | `+38, -0` |
| `apps/api/src/modules/tally/tally-push.service.ts` | `+378, -4` |
| `apps/api/src/modules/tally/tally.controller.ts` | `+35, -0` |
| `apps/api/src/modules/tally/tally.dto.ts` | `+64, -0` |
| `apps/api/src/modules/tally/tally.service.ts` | `+192, -2` |


### 3. API Tests (`apps/api/test` & `*.test.ts`)
| File | Changes |
| :--- | :--- |
| `apps/api/src/modules/orders/approve-order.test.ts` | `+306, -0` |
| `apps/api/src/modules/orders/web-voucher-numbering.test.ts` | `+356, -0` |
| `apps/api/src/modules/tally/tally-brake-confirm.test.ts` | `+8, -8` |
| `apps/api/test/assert-safe-db.ts` | `+24, -0` |
| `apps/api/test/connector-crash-recovery.e2e-spec.ts` | `+1849, -0` |
| `apps/api/test/order-flow.e2e-spec.ts` | `+7, -1` |
| `apps/api/test/phase1b-real-services.e2e-spec.ts` | `+2416, -0` |
| `apps/api/test/present-real-postgres.e2e-spec.ts` | `+15, -26` |
| `apps/api/test/real-legacy-connector.e2e-spec.ts` | `+454, -0` |


### 4. Connector Source (`apps/tally-connector/src` & `config`)
| File | Changes |
| :--- | :--- |
| `apps/tally-connector/config/connector.sample.json` | `+21, -0` |
| `apps/tally-connector/config/tally-mapping.json` | `+31, -0` |
| `apps/tally-connector/config/tally-mapping.sample.json` | `+31, -0` |
| `apps/tally-connector/config/tally-mapping.ts` | `+120, -0` |
| `apps/tally-connector/src/api-client.ts` | `+299, -5` |
| `apps/tally-connector/src/config.ts` | `+69, -4` |
| `apps/tally-connector/src/lifecycle.ts` | `+56, -0` |
| `apps/tally-connector/src/lock.ts` | `+61, -0` |
| `apps/tally-connector/src/logger.ts` | `+79, -0` |
| `apps/tally-connector/src/main.ts` | `+126, -10` |
| `apps/tally-connector/src/mock-tally.ts` | `+360, -0` |
| `apps/tally-connector/src/sync-v2.ts` | `+612, -0` |
| `apps/tally-connector/src/tally-client.ts` | `+117, -1` |
| `apps/tally-connector/src/tally-xml.ts` | `+10, -3` |
| `apps/tally-connector/src/v2-xml.ts` | `+207, -0` |
| `apps/tally-connector/src/verify-tally.ts` | `+459, -0` |


### 5. Connector Tests (`apps/tally-connector/src/*.test.ts`)
| File | Changes |
| :--- | :--- |
| `apps/tally-connector/src/config.test.ts` | `+47, -0` |
| `apps/tally-connector/src/e2e-crash-recovery.test.ts` | `+747, -0` |
| `apps/tally-connector/src/pending-results.test.ts` | `+80, -0` |
| `apps/tally-connector/src/preflight-enable-v2.test.ts` | `+78, -0` |
| `apps/tally-connector/src/readiness.test.ts` | `+99, -0` |
| `apps/tally-connector/src/secret-logging-audit.test.ts` | `+274, -0` |
| `apps/tally-connector/src/sync-v2.test.ts` | `+1046, -0` |
| `apps/tally-connector/src/tally-xml.test.ts` | `+21, -1` |
| `apps/tally-connector/src/verify-tally.test.ts` | `+124, -0` |


### 6. Documentation & Scripts (`docs/` & `scripts/`)
| File | Changes |
| :--- | :--- |
| `docs/offline-sync/ACCOUNTANT_REVIEW.md` | `+78, -0` |
| `docs/offline-sync/CLIENT_SUMMARY.md` | `+52, -0` |
| `docs/offline-sync/CONSTRAINTS.md` | `+69, -0` |
| `docs/offline-sync/CORRECTIONS.md` | `+66, -0` |
| `docs/offline-sync/DATABASE_ALIGNMENT_PLANS.md` | `+143, -0` |
| `docs/offline-sync/FINAL_REPORT.md` | `+217, -0` |
| `docs/offline-sync/GO_LIVE_CHECKLIST.md` | `+149, -0` |
| `docs/offline-sync/INSTALL_GUIDE.md` | `+140, -0` |
| `docs/offline-sync/PROMOTION_RUNBOOK.md` | `+252, -0` |
| `docs/offline-sync/STEP1_2_RESULTS.md` | `+165, -0` |
| `docs/offline-sync/VERIFY_ON_CLIENT_TALLY.md` | `+143, -0` |
| `docs/offline-sync/WINDOWS_TEST_CHECKLIST.md` | `+75, -0` |
| `docs/offline-sync/final/ENABLE_V2.sql` | `+107, -0` |
| `docs/offline-sync/final/FINDINGS.md` | `+243, -0` |
| `docs/offline-sync/final/HANDOVER.md` | `+120, -0` |
| `docs/offline-sync/final/HUMAN_CHECKLIST.md` | `+113, -0` |
| `docs/offline-sync/final/PR_DESCRIPTION.md` | `+71, -0` |
| `docs/offline-sync/final/REVIEW_ORDER.md` | `+237, -0` |
| `docs/offline-sync/final/SECRET_AUDIT.md` | `+84, -0` |
| `scripts/clean-test-db-leftovers.cjs` | `+97, -0` |
| `scripts/generate-review-order.cjs` | `+128, -0` |
| `scripts/generate-test-counts.cjs` | `+121, -0` |
| `scripts/inspect-db-leftovers.cjs` | `+44, -0` |
| `scripts/preflight-enable-v2.cjs` | `+148, -0` |
| `scripts/reset-test-db.cjs` | `+77, -0` |
| `scripts/setup-incident-db.cjs` | `+62, -0` |
| `scripts/validate-rollback.cjs` | `+129, -0` |


### 7. Other Files
| File | Changes |
| :--- | :--- |
| `.gitignore` | `+2, -0` |
| `VERIFY_ON_CLIENT_TALLY.md` | `+27, -0` |
| `apps/api/package.json` | `+1, -0` |
| `apps/api/vitest.config.ts` | `+3, -0` |
| `apps/tally-connector/scripts/CentuaryTallyConnector.xml` | `+34, -0` |
| `apps/tally-connector/scripts/THIRD_PARTY_LICENSES.md` | `+15, -0` |
| `apps/tally-connector/scripts/centuary-tally-connector.cmd` | `+5, -0` |
| `apps/tally-connector/scripts/install-service.cmd` | `+70, -0` |
| `apps/tally-connector/scripts/start-service.cmd` | `+23, -0` |
| `apps/tally-connector/scripts/stop-service.cmd` | `+23, -0` |
| `apps/tally-connector/scripts/uninstall-service.cmd` | `+27, -0` |
| `apps/tally-connector/scripts/verify.cmd` | `+35, -0` |
| `packages/contracts/src/orders.ts` | `+1, -0` |

