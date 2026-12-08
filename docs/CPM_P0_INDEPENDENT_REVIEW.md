# Centuary Processing Mills (CPM) — Independent P0 Remediation Review

**Date:** 2026-12-02  
**Branch:** `audit/ponytail-integration` (HEAD at `17f6bd8`)  
**Review Mode:** Strict read-only inspection and non-destructive validation. Zero application source files, schemas, configurations, dependencies, existing tests, or Git commits were modified.

---

## 1. Executive Summary

- **Code-level remediation of `CPM-001` and `CPM-004` is verified as technically sound (`CONFIRMED PASS` on source inspection and unit/build/lint checks).**
  - **`CPM-001`:** All 19 legacy/shared routes and `POST /v1/connector/tally/v2-token` in `ConnectorController` now bind `@CurrentConnector()` and enforce `scopeOf(conn)` cleanly across controller and service layers (`startRun`, `openRun`, `ensureRun`, `progress`, `finishRun`, `pushRun`, `pick`, `ack`, `connectorError`, `heartbeat`, `seen`), while preserving `legacy_connector` (`TALLY_CONNECTOR_KEY`, `companyId: undefined`) multi-company sync behavior.
  - **`CPM-004`:** `TallyPushService.reportResult`, `handleReportSynced`, `syncOrderAfterOutbox`, `settleOrderFailure`, and `TallyIngestService.log(..., tx)` now execute atomically inside `this.db.transaction(...)` with `.for('update')` row locking on `tally_outbox` and `orders`, preventing partial/stranded `'synced'` outbox records and excluding legacy `'done'` rows alongside `'synced'`.
- **Empirical limitation (`BLOCKED` / `PARTIAL`):** Real PostgreSQL integration/E2E verification (`apps/api/test/*.e2e-spec.ts`) was **not executed** because live Supabase/PostgreSQL infrastructure was not started/mutated during this read-only review. Both new P0 test suites rely on mocked Drizzle/service doubles and an in-memory transactional mutex rather than PostgreSQL `FOR UPDATE`, MVCC, or live JWT/DB queries.
- **Recommendation:** Source logic is solid enough to proceed to P1 (`CPM-002`, `CPM-003`, `CPM-005`) on `audit/ponytail-integration`, **provided** an isolated Supabase/PostgreSQL E2E run (`supabase start && db:seed && pnpm --filter @cz/api test`) is executed as a mandatory gate before promoting or merging any fixes.

---

## 2. `CPM-001` Review — Connector Tenant Isolation

### End-to-End Request-to-Database Authorization Trace

1. **Guard & Token Verification:**
   - [auth.guard.ts:L35-41](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/auth.guard.ts#L35-L41): Routes with `@Access({ connector: true })` invoke `this.connector.verify(request.headers.authorization)` and attach `request.connector = conn`. User session access tokens with `payload.kind === 'connector'` are rejected at [tokens.service.ts:L84-86](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/tokens.service.ts#L84-L86), preventing connector tokens from calling `TallyController` (`@Access(SETUP)`/`@Access(TALLY)`) or any user endpoint.
   - [connector-auth.service.ts:L21-28, L39-64, L71-84](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/connector-auth.service.ts#L21-L84):
     - Static key path (`verifyLegacyKey`): constant-time hash match against `tally_settings.key_hash` returns `{ connectorId: 'legacy_connector' }` (`companyId: undefined`).
     - Scoped JWT path (`verifyScopedJwt`): `L39` rejects missing `connectorId`, missing `companyId`, missing `jti`, or `connectorId === 'legacy_connector'` with `401 unauthorized`, then validates `connectors` status (`active`) and current/grace `jti` before returning `{ connectorId: scoped.connectorId, companyId: scoped.companyId }`.
2. **Controller Scope Resolution (`connector.controller.ts`):**
   - `scopeOf(conn)` ([connector.controller.ts:L53-60](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector.controller.ts#L53-L60)):
     - Rejects missing `conn?.connectorId` with `401`.
     - Returns `conn.companyId` when truthy (forcing single-tenant scope).
     - Returns `undefined` only when `conn.connectorId === 'legacy_connector'` and `conn.companyId` is falsy.
     - Rejects any non-`'legacy_connector'` context without `companyId` with `401`.
   - **Coverage across all 23 endpoints in `ConnectorController`:**
     - **18 operational legacy/shared routes (`L62-211`):** Every route injects `@CurrentConnector() conn` and passes `this.scopeOf(conn)` into the service (`heartbeat`, `startRun`, `progress`, `finishRun`, `ensureRun` across `invoices`, `sales-orders`, `delivery-notes`, `receipts`, `present`, `stock`, `ledgers`, `lists`, `stock-groups`, `stock-categories`, `stock-items`, plus `pick`, `ack`, `connectorError`).
     - **Token minting (`L213-224`, `POST /v1/connector/tally/v2-token`):** Rejects any scoped caller (`if (this.scopeOf(conn))` -> `403 Forbidden`), permitting only authenticated `legacy_connector` loops to mint `tally-v2-auto` V2 JWTs across enabled companies.
     - **4 V2 scoped routes (`L226-268`, `outbox/claim`, `outbox/result`, `master-cache`, `reconciliation`):** Continue requiring both `conn.connectorId` and `conn.companyId` (`401` for `legacy_connector` keys) and bind operations exclusively to `conn.companyId`.
3. **Service-Layer Enforcement & Information Disclosure Checks:**
   - `startRun` ([tally.service.ts:L620-622](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L620-L622)): Validates `expectedCompanyId && input.companyId !== expectedCompanyId` -> `403 Forbidden` **before** querying `app.companies` (no probing of target company existence/enabled flag). Also `tally_commands` update at `L648-652` filters by `eq(tallyCommands.companyId, input.companyId)`.
   - `openRun` ([tally.service.ts:L816-832](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L816-L832)) -> `ensureRun`, `progress`, `finishRun`: Validates `expectedCompanyId && run.companyId !== expectedCompanyId` -> `403 Forbidden` **before** checking `run.status !== 'Running'` (`409`), preventing cross-tenant status enumeration.
   - `pushRun` ([tally-push.service.ts:L900-909](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L900-L909)) -> `pick`, `ack`: Validates `expectedCompanyId && run.companyId !== expectedCompanyId` -> `403 Forbidden` **before** checking `run.status !== 'Running' || run.direction !== 'push'`. Note `ackSingleResult` (`L229`) also filters `eq(tallyOutbox.companyId, companyId)`.
   - `connectorError` ([tally.service.ts:L724-735](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L724-L735)): Verifies `run.companyId === expectedCompanyId` when `runId` is supplied (`403` on mismatch) and scopes `runId: null` errors to `expectedCompanyId` (`run?.companyId ?? expectedCompanyId ?? null`).
   - `heartbeat` & `seen` ([tally.service.ts:L522-562, L740-766](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L522-L766)): When `expectedCompanyId` is defined, `seen` looks up only `companies.id === expectedCompanyId`, returns `null` on mismatch without touching `byGuid`/`byName`/`untied` lookups or auto-inserting companies, `L537` filters `loaded` to `row.id === expectedCompanyId`, and `L525`/`L542` skip global `tallySettings` updates, `requeueFailed()`, and `release()`. When `expectedCompanyId` is `undefined`, legacy multi-company sync works unchanged.
   - **Alternate routes checked:** [tally.controller.ts:L1-173](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.controller.ts#L1-L173) uses user-role/nav `@Access` rules with `user.companyIds.includes(...)` / `companyOf(user)`; no other controller registers `@Access({ connector: true })`.

### Verification Verdict on Questions 1–9
- **Q1–Q7, Q9:** Verified by source inspection and unit tests (**PASS**).
- **Q8 (Legacy multi-company connector works in live deployment):** Preserved by code path (`scopeOf(LEGACY) === undefined`); controller unit calls updated in `phase1b-real-services.e2e-spec.ts`, full live-DB execution blocked/unverified here.

---

## 3. `CPM-004` Review — Atomic Tally Settlement

### End-to-End Transaction & Lock Trace (`tally-push.service.ts` & `tally-ingest.service.ts`)

1. **Single Database Transaction & Handle Discipline:**
   - [tally-push.service.ts:L1255-1350](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L1255-L1350): Entire `reportResult` runs inside `this.db.transaction(async (tx) => ...)`.
   - Every downstream DB operation uses `tx`: `handleReportSynced(tx, ...)` (`L1198-1223`), `syncOrderAfterOutbox(tx, ...)` (`L1140-1196`), `settleOrderFailure(tx, ...)` (`L1225-1236`), and `this.ingest.log(..., tx)` ([tally-ingest.service.ts:L2201-2216](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L2201-L2216)). Zero calls inside the `transaction` callback use `this.db`.
2. **Row Locking & Lease / Idempotency Ordering:**
   - First query inside `tx` (`L1256`) executes `SELECT ... FROM app.tally_outbox WHERE id = input.outboxId FOR UPDATE`.
   - While holding the row lock: checks `!row` (`404`), `callerCompanyId && row.companyId !== callerCompanyId` (`403`), `row.status === 'synced' && input.status === 'synced'` (`alreadySettled: true`), and `row.claimedBy !== connectorId || !row.claimedUntil || row.claimedUntil <= now` (`409`).
   - Inside `syncOrderAfterOutbox` (`L1167`) and `settleOrderFailure` (`L1232`), `orders` is locked via `SELECT ... FROM app.orders WHERE id = row.orderId FOR UPDATE` before applying `tx.update(orders)`.
3. **Rollback, Retries, `'done'` Handling, Sibling Events & Empty Patches:**
   - Any error thrown updating `tally_outbox`, updating `orders` (e.g., `23505 unique_violation` on `voucherNo`/`tallySoNumber` or transient DB error), or logging `tally_errors` rolls back the entire transaction—`tally_outbox` stays `'syncing'` with lease intact (never stranded as `'synced'`), enabling clean retry recovery.
   - Concurrent duplicate `synced` reports serialize on `tally_outbox` `FOR UPDATE`: the second sees `row.status === 'synced'` and returns `{ alreadySettled: true }` cleanly.
   - `L1150-1153` checks `notInArray(tallyOutbox.status, ['synced', 'done'])`, matching `app.claim_outbox` (`supabase/migrations/20261125190000_fix_claim_outbox_order_filter.sql:L42`) so legacy `'done'` siblings do not block `orders.syncStatus = 'synced'`, while pending/syncing/failed siblings correctly preserve pre-synced `orders.syncStatus`.
   - `L1189` (`if (Object.keys(patch).length > 0)`) skips `tx.update(orders)` only when `eventType === 'cancel'` AND `remaining.length > 0` AND `!tallyAlterid` (no fields to write, preventing Drizzle `No values to set` error).

---

## 4. Security & Concurrency Risks Identified

1. **Opposite Lock Order in Pre-Existing `OrderReviewService.resolve('abandon')` (Low-Probability Concurrency Risk):**
   - `OrderReviewService.retry`, `redate`, and `resolve('entered_manually')` ([order-review.service.ts:L84-90, L149-193, L226-240](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/order-review.service.ts#L84-L240)) all lock/update `tally_outbox` first and `orders` second—identical to `reportResult`.
   - However, `OrderReviewService.resolve('abandon')` ([order-review.service.ts:L243-263](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/order-review.service.ts#L243-L263)) updates `orders` **first** (`L243`) and `tally_outbox` **second** (`L252-263`, `WHERE order_id = orderId AND status <> 'synced'`). Similarly, `OrdersService.withdrawFromTally` ([orders.service.ts:L1166-1177](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/orders.service.ts#L1166-L1177)) locks `orders` first and updates `tally_outbox` (`status IN ('pending', 'failed', 'needs_review')`).
   - Although sequential V2 `event_seq` prevents another worker from holding `'syncing'` while a `'needs_review'`/`'failed'` row blocks the order (and `withdrawFromTally` excludes `'syncing'`), if an admin runs `'abandon'` while an already-leased event concurrently commits via `reportResult`, PostgreSQL could detect a lock-order deadlock (`40P01`) and abort one transaction safely (no split-brain corruption, retryable). *(Not introduced by `CPM-004`, noted for completeness.)*
2. **Legacy Static Key Requirement (`CPM-001` Deployment Risk):**
   - `POST /v1/connector/tally/v2-token` intentionally rejects V2 JWTs (`403`). Any connector deployment configured to run multi-company legacy sync + auto-V2 minting (`apps/tally-connector/src/main.ts:L107`) must authenticate that loop using the global static `TALLY_CONNECTOR_KEY`.
3. **Zero-`tallyAlterid` Falsiness (`L1184`, Pre-Existing):**
   - `syncOrderAfterOutbox` checks `if (tallyAlterid)` rather than `tallyAlterid !== undefined`, so `tallyAlterid: 0` would not stamp `tallySoAlterId`/`tallySoSyncedAt` (pre-existing behavior; real Tally AlterIDs are positive integers).

---

## 5. Test Coverage & Validation Results

### Executed Safely in This Independent Review (Read-Only, Mock-Based Unit & Build/Lint Checks)

| Command | Result | Observed Details |
|---|---|---|
| `cd apps/api && npx vitest run src/modules/tally/connector-auth-scope.test.ts src/modules/tally/tally-push-report-result.test.ts src/modules/tally/tally-push-null-orderno.test.ts src/modules/tally/tally-restore-cancelled.test.ts src/modules/tally/tally-present-safer.test.ts src/modules/tally/tally-masters-party-fields.test.ts src/modules/tally/item-fields.test.ts src/modules/tally/connector-release.test.ts src/modules/tally/tally-refusal.test.ts` | **PASS** | **9 files, 64/64 tests passed** (`connector-auth-scope.test.ts`: 9/9; `tally-push-report-result.test.ts`: 6/6) |
| `cd apps/api && npx vitest run src/modules/orders/ src/modules/documents/` | **PASS** | **7 files, 28/28 tests passed** |
| `cd apps/api && npx tsc --noEmit -p tsconfig.build.json` | **PASS** | Exit 0 (0 errors in production `src/`) |
| `cd apps/api && pnpm lint` | **PASS** | Exit 0 (0 ESLint errors) |
| `cd apps/api && pnpm build` (`nest build`) | **PASS** | Exit 0 |
| `pnpm --filter @cz/api typecheck 2>&1 \| grep "error TS"` | **FAIL (Pre-Existing)** | 275 errors across 15 pre-existing untouched test / cross-imported connector files; **0 errors** in any modified or newly created P0 file |

### Honest Test Mock & Coverage Assessment

- **`connector-auth-scope.test.ts` ([file](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector-auth-scope.test.ts)):**
  - *What it genuinely proves:* `ConnectorAuthService.verify` rejects spoofed `'legacy_connector'` / blank `companyId` JWT claims (`L54-67`), validates legacy vs. scoped key paths (`L69-106`), `ConnectorController` + real `TallyService` / `TallyPushService` enforce `403` across all 19 endpoints when a Company A token targets Company B (`L169-419`), `heartbeat` isolates Company A without mutating `tallySettings` or calling `requeueFailed`/`release`, and Nest `AuthGuard` + `ProblemFilter` serialize clean `403` RFC 9457 responses on `/v1/connector/tally/v2-token` & `/v1/connector/tally/runs` (`L421-495`).
  - *Mock boundaries:* Uses mocked Drizzle `db` objects everywhere; the Fastify `app.inject` test (`L429-456`) stubs `ConnectorAuthService.verify` and `TallyService` (`startRun`, `issueAutoV2Token`) rather than executing real DB queries or testing all 19 routes over HTTP `inject`.
- **`tally-push-report-result.test.ts` ([file](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push-report-result.test.ts)):**
  - *What it genuinely proves:* Real `TallyPushService.reportResult` rollback of `tally_outbox`, `orders`, and `ingest.log` on `orders` update failure (`synced`, `needs_review`, and 5th `failed`), subsequent retry recovery, `notInArray(['synced', 'done'])` behavior with legacy `'done'` and `'pending'` siblings, cross-tenant `403`, and `not_ready` lease release.
  - *Mock boundaries:* `createTransactionalDb` (`L55-169`) snapshots JS arrays and serializes transactions via a single global JS promise mutex (`txChain` at `L130-135`), so it tests application transaction/lock control flow rather than PostgreSQL engine row locks or MVCC contention.

---

## 6. PostgreSQL Verification Status

- **Live PostgreSQL Status:** **BLOCKED / NOT VERIFIED** in this review.
- Specifically unverified against real PostgreSQL (`supabase` + `pg` + Drizzle runtime):
  1. Actual `SELECT ... FOR UPDATE` row-level locking on `app.tally_outbox` and `app.orders` under `READ COMMITTED` concurrency.
  2. Interactions between `TallyPushService.reportResult` transactions and PL/pgSQL `app.claim_outbox()` / `app.release_expired_leases()`.
  3. Execution of all DB-backed E2E suites in `apps/api/vitest.config.ts` (`phase1b-real-services.e2e-spec.ts` including updated `Group 11` lines `1594-1645`, `connector-crash-recovery.e2e-spec.ts`, `real-legacy-connector.e2e-spec.ts`, `connector-secret-leak.e2e-spec.ts`, `access.e2e-spec.ts`, `order-flow.e2e-spec.ts`, `dashboard-reports.e2e-spec.ts`, `present-real-postgres.e2e-spec.ts`).

---

## 7. Git & Scope Audit

- **Active branch:** `audit/ponytail-integration` (HEAD `17f6bd8`, matching `dev` / `origin/dev`; zero commits).
- **Staged diff (`git diff --cached`):** Empty.
- **Modified tracked files (`git diff -- apps/api/`):**
  1. `apps/api/src/common/auth/connector-auth.service.ts` (`+2/-2`) — `CPM-001` JWT claim validation.
  2. `apps/api/src/modules/tally/connector.controller.ts` (`+60/-37`) — `CPM-001` `@CurrentConnector()` + `scopeOf(conn)` enforcement.
  3. `apps/api/src/modules/tally/tally.service.ts` (`+43/-29` lines net diff) — `CPM-001` service scoping (`heartbeat`, `seen`, `startRun`, `openRun`, `ensureRun`, `progress`, `finishRun`, `connectorError`).
  4. `apps/api/src/modules/tally/tally-push.service.ts` (`+122/-107` lines net diff) — `CPM-001` (`pick`, `ack`, `pushRun`) + `CPM-004` (`reportResult`, `handleReportSynced`, `syncOrderAfterOutbox`, `settleOrderFailure`).
  5. `apps/api/src/modules/tally/tally-ingest.service.ts` (`+12/-4`) — `CPM-004` optional transactional `conn: Db | Tx` parameter in `log()`.
  6. `apps/api/test/phase1b-real-services.e2e-spec.ts` (`+31/-25` formatting/args) — `Group 11` passes `{ connectorId: 'legacy_connector' }` to `pickTallyChanges`/`ackTallyChanges`.
- **Untracked files:** `.agents/`, `AGENTS.md`, `docs/CPM_PONYTAIL_AUDIT_REPORT.md`, `docs/CPM_CRITICAL_FINDINGS_VERIFICATION.md`, `docs/CPM_P0_REMEDIATION_REPORT.md`, `apps/api/src/modules/tally/connector-auth-scope.test.ts`, `apps/api/src/modules/tally/tally-push-report-result.test.ts`, and this report `docs/CPM_P0_INDEPENDENT_REVIEW.md`.
- **Scope Verdict:** Strictly limited to `CPM-001`, `CPM-004`, focused unit tests, and audit documentation. Zero unrelated source, UI, schema, dependency, SonarQube, or P1–P3 edits exist.

---

## 8. Findings Matrix

| Area Reviewed | Evidence Type | Classification |
|---|---|---|
| `CPM-001` auth guard, JWT claim check, `ConnectorController` & service scoping | Source inspection + `connector-auth-scope.test.ts` (9/9) + `tsc` / `eslint` | **CONFIRMED PASS** |
| `CPM-004` transaction atomicity, `tx` handle consistency, `'done'`/pending sibling handling, empty patch guard | Source inspection + `tally-push-report-result.test.ts` (6/6) + `tsc` / `eslint` | **CONFIRMED PASS** |
| Git scope, branch integrity, zero P1/P2 contamination | `git status -uall`, `git diff`, `git log` | **CONFIRMED PASS** |
| Non-DB API unit suites (`tally/` x9, `orders/` & `documents/` x7), `nest build`, `tsconfig.build.json`, `eslint` | Executed read-only commands (`64/64` + `28/28` pass, exit 0) | **CONFIRMED PASS** |
| New P0 tests against real DB row-locks, live EdDSA/DB `AuthGuard` pipeline, and full HTTP routes | Inspection of test doubles in `connector-auth-scope.test.ts` & `tally-push-report-result.test.ts` | **PARTIAL / NEEDS MORE EVIDENCE** |
| Pre-existing `tally-brake-confirm.test.ts` (1/8 fail) & full `pnpm --filter @cz/api typecheck` (275 errors in untouched tests/imports) | Executed commands; pre-existing defects intentionally left out of P0 scope | **CONFIRMED FAILURE** *(Pre-Existing / Out of Scope)* |
| Live PostgreSQL / Supabase E2E verification (`phase1b-real-services`, `connector-crash-recovery`, `real-legacy-connector`, `access`) | Live local DB tests not run under read-only infrastructure constraint | **BLOCKED** |

---

## 9. Remaining P0 Risks

1. **Unverified Live PostgreSQL Runtime Behavior:** Real PostgreSQL transaction isolation (`READ COMMITTED`), `.for('update')` row locking contention with `app.claim_outbox()`, and `phase1b-real-services.e2e-spec.ts` `Group 11` changes have not yet run against a live PostgreSQL server.
2. **Pre-Existing `OrderReviewService.resolve('abandon')` Opposite Lock Order:** Updates `orders` before `tally_outbox` (`order-review.service.ts:L243-263`); can trigger a benign `40P01` deadlock rollback if invoked concurrently with an active settlement on the same order.

---

## 10. Recommendation: Readiness for P1 Work

**Conditionally Ready (`Yes` for continuing implementation on `audit/ponytail-integration`, `Required Before Merge/Deploy`: live PostgreSQL E2E verification).**

- The P0 implementation for `CPM-001` and `CPM-004` is clean, minimal, well-scoped, and verified at source, typecheck (`tsconfig.build.json`), lint, and mock/unit-test levels with **no P0 code defects found**.
- **Real PostgreSQL testing is still required before closing P0 or merging.** Specifically, execute the DB-backed E2E suites (`supabase start && pnpm --filter @cz/api db:seed && pnpm --filter @cz/api test`) and verify `phase1b-real-services.e2e-spec.ts`, `connector-crash-recovery.e2e-spec.ts`, `real-legacy-connector.e2e-spec.ts`, and `access.e2e-spec.ts` against PostgreSQL before releasing.
- Pending your approval, it is safe to begin P1 remediation (`CPM-002`, `CPM-003`, `CPM-005`) on `audit/ponytail-integration` and run the full live-Supabase E2E gate once Postgres-dependent P1 fixes (such as `CPM-003`) are also in place—or run that Supabase E2E gate first if you require live-DB proof prior to editing P1 files.
