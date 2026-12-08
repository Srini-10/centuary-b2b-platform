# Pull Request: Offline Sync V2 & Connector Hardening

## Summary of Changes
This pull request introduces the complete, hardened Offline Sync V2 subsystem for the Centuary CPM application and Tally Prime Connector. It guarantees at-least-once, order-preserving outbox delivery across network partitions, sudden process crashes (SIGKILL), Tally restart cycles, and transient cloud API outages.

### Key Capabilities
1. **Crash & Kill Resiliency**:
   - Outbox leasing with lease renewal and automated expired-lease recovery.
   - Idempotency guarantees: proactive single-voucher lookup (`lookupVoucher`) by number and GUID before sending `Create`, `Alter`, or `Cancel` events when retrying (`attempts > 1 || retryCount > 0`).
   - Duplicate prevention: matches existing vouchers in Tally by GUID without pushing duplicate records; flags foreign collisions as `needs_review` (`DUPLICATE_NUMBER`).
2. **Persistent API Delivery & Backoff**:
   - Exponential backoff (0.5s doubling to 8s cap, ±20% jitter) with configurable retry budget (`apiRetryBudgetMs`).
   - Persists unacknowledged results to `%ProgramData%\Centuary\pending-results.json` via atomic file swap (`.tmp` -> rename).
   - Flushes pending results at cycle start before running Tally readiness checks.
   - Clean handling of corrupted, empty, or truncated state files via `.corrupt` rename.
3. **Safety Defaults**:
   - Connector defaults to `mode: 'legacy'`. V2 mode is only entered when explicitly configured.
   - Zero test hooks, headers, or simulation flags in production source code.
   - Complete schema down-migration path restoring database to identical pre-migration state.

---

## Risks & Mitigations
| Risk | Severity | Mitigation |
| :--- | :--- | :--- |
| Older deployed API crashes on outbox insert | High | Applied compatibility index `tally_outbox_pending_status_idx_compat.sql` until new API deploys. |
| Multi-event outbox rows blocked by compat index | Critical | Must drop `tally_outbox_pending_status_idx` after new API deployment, prior to enabling `offline_sync_v2`. |
| Outbox row locked permanently on connector crash | Medium | Claim endpoint auto-releases leases where `claimed_until < now()` and increments `attempts`. |
| Rapid SIGKILL during disk write corrupts state | Low | Atomic temp-file write + rename ensures `pending-results.json` is never half-written. |

---

## Rollout Order
1. **Database Migrations**: Apply all migrations up to `20261120240000_web_voucher_counters.sql` on production Supabase.
2. **Deploy Cloud API (`apps/api`)**: Deploy new backend to Vercel/production. Verify `/v1/connector/tally/outbox/claim` and `/v1/connector/tally/outbox/result`.
3. **Drop Compatibility Index**:
   ```sql
   DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
   ```
4. **Deploy Connector**: Build bundle (`pnpm --filter @cz/tally-connector build`) and distribute to client machines.
5. **Verify with CLI**: Run `centuary-tally-connector verify-tally` on client machine to verify Tally Prime connectivity.
6. **Enable Company Flag**: Update company record in database: `UPDATE app.companies SET offline_sync_v2 = true WHERE id = '<company_id>';`.

---

## Rollback Procedure
If a critical production defect requires roll back:
1. Revert connector configuration: set `"mode": "legacy"` in `connector.json` and restart service.
2. Execute down-migration `supabase/down_migrations/20261120_phase1_down.sql`.
   - Tested and verified via `scripts/validate-rollback.cjs`: pre-migration and post-rollback schemas are 100% identical.

---

## Test Evidence & Verification References
- `docs/offline-sync/final/00-git.txt`: Clean rebase verification, backup branch creation.
- `docs/offline-sync/final/01-api-tests.txt` & `01-api-tests-run2.txt`: Full API vitest suite (all crash-recovery scenarios pass; only 2 known baseline order-flow failures).
- `docs/offline-sync/final/01-connector-tests.txt`: All 108 connector unit & integration tests pass (0 failures).
- `docs/offline-sync/final/01-rollback.txt`: Complete automated rollback validation passes cleanly.
- `docs/offline-sync/final/01-hooks.txt`: 0 test hooks in production code.
- `docs/offline-sync/final/01-diffstat.txt`: Full diffstat.
- `docs/offline-sync/evidence/04e-real-crash-recovery.txt`: Verbatim execution log of real child process crash recovery scenarios.

---

## Key Files to Review
- `apps/tally-connector/src/sync-v2.ts`: V2 cycle orchestration, proactive lookup, and error handling.
- `apps/tally-connector/src/api-client.ts`: Retry budget, atomic `pending-results.json` persistence, and result flush.
- `apps/tally-connector/src/config.ts`: Safe data directory resolution (`resolveDataDir`) and legacy mode default.
- `apps/tally-connector/src/tally-client.ts`: `checkReadiness`, `lookupVoucher`, and `importXml` methods.
- `apps/api/test/connector-crash-recovery.e2e-spec.ts`: E2E verification suite simulating SIGKILL and recovery across 13 scenarios.
- `supabase/migrations/20261120130000_claim_outbox_and_lease_functions.sql`: Outbox claiming and lease management logic.
