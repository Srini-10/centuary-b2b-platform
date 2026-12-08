# Centuary Processing Mills (CPM) — Phase 3: P0 Security & Data Integrity Remediation Report

**Date:** 2026-12-02  
**Branch:** `audit/ponytail-integration` (from `dev` @ `17f6bd8`)  
**Scope:** Authorized implementation of **CPM-001** (Cross-tenant connector authorization) and **CPM-004** (Tally synchronization transaction atomicity) only. All P1/P2/P3 findings remain intentionally untouched pending user approval.

---

## 1. `CPM-001` — Cross-Tenant Connector Authorization Vulnerability

### Root Cause
1. [connector-auth.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/connector-auth.service.ts#L30-L69) verified both the global static legacy connector key (`{ connectorId: 'legacy_connector' }`, `companyId: undefined`) and company-scoped V2 JWTs (`{ connectorId, companyId }`) under the same `@Access({ connector: true })` guard rule ([auth.guard.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/auth.guard.ts#L35-L41)). It also only checked `scoped.jti` rather than asserting non-empty `connectorId`/`companyId` or guarding against `'legacy_connector'` spoofing.
2. In [connector.controller.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector.controller.ts#L44-L201), only the 4 V2 endpoints (`outbox/claim`, `outbox/result`, `master-cache`, `reconciliation`) checked `@CurrentConnector()`. All 18 operational legacy/shared endpoints (`heartbeat`, `runs`, `runs/:id`, `runs/:id/finish`, `invoices`, `sales-orders`, `delivery-notes`, `receipts`, `present`, `stock`, `ledgers`, `lists`, `stock-groups`, `stock-categories`, `stock-items`, `outbox/pick`, `outbox/ack`, `errors`) plus `POST /v1/connector/tally/v2-token` ignored `@CurrentConnector()` and trusted caller-supplied `body.companyId` or `runId`.
3. In production (`apps/tally-connector/src/main.ts:L75-135`), the legacy multi-company connector loop legitimately uses `TALLY_CONNECTOR_KEY` (`legacy_connector`) to call `heartbeat`, per-company legacy sync routes, and `POST /v1/connector/tally/v2-token` for V2-enabled companies. Because `ConnectorController` did not distinguish scoped V2 JWTs from `legacy_connector`, any company-scoped V2 token had the same multi-company privileges as the global legacy key.

### Files Modified / Added
- Modified [connector-auth.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/connector-auth.service.ts)
- Modified [connector.controller.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector.controller.ts)
- Modified [tally.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts)
- Modified [tally-push.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts)
- Modified [phase1b-real-services.e2e-spec.ts](file:///Users/srini/Desktop/cpm_application/apps/api/test/phase1b-real-services.e2e-spec.ts#L1591-L1651) (updated 4 direct controller calls in `Group 11` to pass `{ connectorId: 'legacy_connector' }`)
- Added [connector-auth-scope.test.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector-auth-scope.test.ts) (9 focused regression tests)

### Exact Changes Made
1. **Strict JWT Claim Validation (`connector-auth.service.ts:L39-41`):** `verifyScopedJwt` now rejects tokens lacking `connectorId`, `companyId`, or `jti`, or carrying `connectorId === 'legacy_connector'`, with `401 unauthorized`.
2. **Caller Scope Resolution (`connector.controller.ts:L53-60`):** Added `scopeOf(conn)`:
   - Rejects missing `conn?.connectorId` with `401`.
   - Returns `conn.companyId` whenever `conn.companyId` is set (strict tenant scope).
   - Returns `undefined` **only** for `{ connectorId: 'legacy_connector' }` without `companyId` (preserving legitimate multi-company legacy connector behavior).
   - Rejects any non-legacy token without `companyId` with `401`.
3. **All 19 Legacy/Shared & Token Routes Scoped (`connector.controller.ts:L62-219`):**
   - Injected `@CurrentConnector() conn` on all 19 routes and forwarded `this.scopeOf(conn)`.
   - `POST /v1/connector/tally/v2-token` (`issueAutoV2Token`): rejects any scoped token (`if (this.scopeOf(conn))`) with `403 Forbidden` (`Only the legacy connector key can mint auto V2 tokens.`).
4. **Service-Level Tenant Checks Without Data Leakage:**
   - `TallyService.startRun` (`tally.service.ts:L620-622`): checks `expectedCompanyId && input.companyId !== expectedCompanyId` **before** querying `app.companies` (`403 Forbidden`), avoiding company-existence/enabled disclosure.
   - `TallyService.openRun` (`tally.service.ts:L816-830`, used by `ensureRun`, `progress`, `finishRun`) & `TallyPushService.pushRun` (`tally-push.service.ts:L900-909`, used by `pick`, `ack`): verify `run.companyId === expectedCompanyId` **before** checking `run.status` or `run.direction` (`403 Forbidden`), preventing cross-tenant status/direction enumeration.
   - `TallyService.connectorError` (`tally.service.ts:L723-735`): verifies `run.companyId === expectedCompanyId` when `runId` is given (`403` on mismatch), and scopes `runId: null` logs to `expectedCompanyId`.
   - `TallyService.heartbeat` & `seen` (`tally.service.ts:L522-562, L740-776`): when `expectedCompanyId` is set, restricts company matching/updates strictly to `id === expectedCompanyId` (never creating companies or reading/returning other companies) and skips global `tallySettings` / `requeueFailed()` / `release()` mutations; when `expectedCompanyId` is `undefined` (`legacy_connector`), preserves full multi-company loop behavior.

### Security Behavior Before vs. After

| Action / Credential | Before | After |
|---|---|---|
| Company A V2 JWT -> `POST /v1/connector/tally/v2-token` (`{ companyId: companyB }`) | **200 OK** — minted 30-day V2 JWT for Company B | **403 Forbidden** — rejected (`Only the legacy connector key can mint auto V2 tokens.`) |
| Company A V2 JWT -> `POST /runs` for Company B | **201 Created** (or `409` probing enabled status) | **403 Forbidden** before DB company lookup |
| Company A V2 JWT -> `PUT /runs/:id`, `finish`, `invoices`, `sales-orders`, `delivery-notes`, `receipts`, `present`, `stock`, `ledgers`, `lists`, `stock-*`, `outbox/pick`, `outbox/ack`, `errors` with Company B `runId` | **200/204/409** reading/mutating Company B | **403 Forbidden** before run-status/direction checks |
| Company A V2 JWT -> `POST /heartbeat` reporting Company B | Returned Company B cursors, pending counts, claimed commands, and updated `seen` / `tallySettings` | Scoped strictly to Company A; skips global mutations and excludes Company B |
| Legacy `TALLY_CONNECTOR_KEY` -> `heartbeat`, `runs`, `pick`, `ack`, `v2-token` across companies | Multi-company sync loop operational | **Preserved identically** (and still rejected `401` on V2 routes `outbox/claim`, `outbox/result`, `master-cache`, `reconciliation`) |

---

## 2. `CPM-004` — Tally Synchronization Transaction Atomicity

### Root Cause
In [tally-push.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L1140-L1335), `reportResult`, `handleReportSynced`, and `syncOrderAfterOutbox` ran outside a database transaction and without `.for('update')` row locking:
1. `reportResult` read `tally_outbox` via an unlocked autocommit `SELECT`, creating a race window across duplicate/concurrent settlement callbacks.
2. `handleReportSynced` committed `tally_outbox.status = 'synced'` first, then queried remaining rows and updated `orders` (`syncStatus`, `tallySoGuid`, `tallySoNumber`, `tallySoAlterId`) in separate autocommit queries. Any failure in `syncOrderAfterOutbox` permanently stranded `orders` in `'pending'`/`'syncing'` because connector retries hit `if (row.status === 'synced' && input.status === 'synced') return { ..., alreadySettled: true }`.
3. `needs_review` and terminal `failed` (`retryCount >= 5`) transitions also updated `tally_outbox`, `orders`, and `tally_errors` (`ingest.log`) in separate autocommit statements.
4. `syncOrderAfterOutbox` checked `ne(tallyOutbox.status, 'synced')` instead of excluding legacy `'done'` rows as `app.claim_outbox` does.

### Files Modified / Added
- Modified [tally-push.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts)
- Modified [tally-ingest.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L2200-L2216) (`log()` accepts optional trailing `conn: Db | Tx = this.db`)
- Added [tally-push-report-result.test.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push-report-result.test.ts) (6 focused tests covering rollback, recovery, row-locked duplicate concurrency, legacy `'done'` siblings, pending siblings, cross-tenant, and `not_ready`)

### Exact Changes Made
1. Wrapped `TallyPushService.reportResult` inside `this.db.transaction(async (tx) => { ... })`.
2. Replaced the unlocked initial read with `tx.select().from(tallyOutbox).where(eq(tallyOutbox.id, input.outboxId)).for('update')`.
3. Passed `tx` through `handleReportSynced(tx, ...)` and `syncOrderAfterOutbox(tx, ...)`, plus shared helper `settleOrderFailure(tx, row, syncStatus, message)` for `needs_review` and terminal `failed` (`retryCount >= MAX_ATTEMPTS`).
4. Added `.for('update')` row locking on `orders` inside `syncOrderAfterOutbox` and `settleOrderFailure`, guarded `tx.update(orders)` with `Object.keys(patch).length > 0`, and passed `tx` to `this.ingest.log(..., tx)` so `tally_errors` entries commit/roll back atomically with the settlement.
5. Updated `syncOrderAfterOutbox`'s remaining-events query from `ne(tallyOutbox.status, 'synced')` to `notInArray(tallyOutbox.status, ['synced', 'done'])` to match `app.claim_outbox`.

### Transaction Behavior Before vs. After

| Scenario | Before | After |
|---|---|---|
| Transient/constraint error updating `orders` during `synced`, `needs_review`, or 5th `failed` settlement | `tally_outbox` remained committed (`synced` / `needs_review` / `failed`), `orders` remained stale, retries hit `alreadySettled: true` | **Entire transaction rolls back**: `tally_outbox` stays `'syncing'` with lease intact (no phantom `tally_errors`), and retry recovers both tables atomically |
| Concurrent duplicate `reportResult({ status: 'synced' })` callbacks | Both could read `status === 'syncing'` simultaneously and interleave updates | Serialized via `tally_outbox` `.for('update')`: first settles `'synced'` (`alreadySettled: false`), second reads `'synced'` and returns `{ alreadySettled: true }` once |
| Sequential order with legacy `'done'` outbox sibling | `ne(status, 'synced')` treated `'done'` as unsynced, never setting `orders.syncStatus = 'synced'` | `notInArray(status, ['synced', 'done'])` marks `orders.syncStatus = 'synced'` when only `'synced'`/`'done'` rows remain |

---

## 3. Validation Results (Executed After Final Edits)

| Check / Command | Outcome | Observed Result |
|---|---|---|
| `cd apps/api && npx vitest run src/modules/tally/tally-push-report-result.test.ts src/modules/tally/connector-auth-scope.test.ts src/modules/tally/tally-push-null-orderno.test.ts src/modules/tally/tally-restore-cancelled.test.ts src/modules/tally/tally-present-safer.test.ts src/modules/tally/tally-masters-party-fields.test.ts src/modules/tally/item-fields.test.ts src/modules/tally/connector-release.test.ts src/modules/tally/tally-refusal.test.ts` | **PASS** | **9 test files passed, 64/64 tests passed** (9 new `CPM-001` tests + 6 new `CPM-004` tests + 49 existing tally unit tests) |
| `cd apps/api && npx vitest run src/modules/orders/ src/modules/documents/` | **PASS** | **7 test files passed, 28/28 tests passed** |
| `cd apps/api && npx tsc --noEmit -p tsconfig.build.json` | **PASS** | Exit 0 (0 TypeScript errors in production `src/`) |
| `cd apps/api && pnpm build` (`nest build`) | **PASS** | Exit 0 |
| `cd apps/api && pnpm lint` (`eslint .`) | **PASS** | Exit 0 (0 ESLint errors) |
| Filtered `pnpm --filter @cz/api typecheck` check across all touched/new files (`connector-auth-scope`, `tally-push-report-result`, `connector.controller`, `tally.service`, `tally-push.service`, `tally-ingest.service`, `connector-auth.service`) | **PASS** | 0 errors in any modified or newly created file |

### Failed or Skipped Pre-Existing Checks (Out of Scope)

1. **`tally-brake-confirm.test.ts` (Pre-existing Failure — Out of Scope):** Running the full `src/modules/tally/` folder fails `1/8` tests in [tally-brake-confirm.test.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-brake-confirm.test.ts#L145) (`invoicedRows.map is not a function`), classified in Phase 2 as a pre-existing test mock defect (`CPM-006`) and intentionally left untouched.
2. **Full `pnpm --filter @cz/api typecheck` (Pre-existing Failure — Out of Scope):** Still fails on the pre-existing untouched test files and cross-workspace `../tally-connector/src/*.ts` imports documented under `CPM-006` in [CPM_CRITICAL_FINDINGS_VERIFICATION.md](file:///Users/srini/Desktop/cpm_application/docs/CPM_CRITICAL_FINDINGS_VERIFICATION.md) (and `phase1b-real-services.e2e-spec.ts` pre-existing type errors).
3. **Database-Backed Vitest E2E Suites (`apps/api/test/*.e2e-spec.ts` — Skipped / Unverified Here):** Suites including `phase1b-real-services.e2e-spec.ts`, `access.e2e-spec.ts`, `connector-crash-recovery.e2e-spec.ts`, `real-legacy-connector.e2e-spec.ts`, and `connector-secret-leak.e2e-spec.ts` require a running local Supabase/Postgres instance + seed data and were **not** executed in this pass.

---

## 4. Remaining Risks & Next Steps

- **Live PostgreSQL E2E Verification Pending:** While `CPM-001` HTTP `AuthGuard` + `ConnectorController` + `ProblemFilter` flow and `CPM-004` transactional rollback/row-lock semantics were proved with Nest Fastify `inject` and a transactional lock-simulating DB double, full end-to-end execution against live PostgreSQL (`phase1b-real-services.e2e-spec.ts`, `connector-crash-recovery.e2e-spec.ts`, `access.e2e-spec.ts`) remains to be run against an isolated Supabase instance (`supabase start && pnpm --filter @cz/api db:seed && pnpm --filter @cz/api test`).
- **Legacy Deployment Assumption (`CPM-001`):** Any multi-company legacy connector process calling `/v1/connector/tally/v2-token` or switching across multiple companies must authenticate with the legacy static `TALLY_CONNECTOR_KEY` (not a single-company V2 JWT).
- **Deferred Findings:** P1 findings (`CPM-002`, `CPM-003`, `CPM-005`) and P2/P3 work (`CPM-006`, `CPM-013`, etc.) remain unmodified awaiting your explicit approval.

---

## 5. Git Branch & Working-Tree Status

- **Branch:** `audit/ponytail-integration` (HEAD at `17f6bd8`, zero commits made)
- **Modified tracked files:**
  - `apps/api/src/common/auth/connector-auth.service.ts`
  - `apps/api/src/modules/tally/connector.controller.ts`
  - `apps/api/src/modules/tally/tally-ingest.service.ts`
  - `apps/api/src/modules/tally/tally-push.service.ts`
  - `apps/api/src/modules/tally/tally.service.ts`
  - `apps/api/test/phase1b-real-services.e2e-spec.ts`
- **Untracked / New files:**
  - `.agents/`, `AGENTS.md`, `docs/CPM_PONYTAIL_AUDIT_REPORT.md`, `docs/CPM_CRITICAL_FINDINGS_VERIFICATION.md` (preserved from Phases 1–2)
  - `apps/api/src/modules/tally/connector-auth-scope.test.ts`
  - `apps/api/src/modules/tally/tally-push-report-result.test.ts`
  - `docs/CPM_P0_REMEDIATION_REPORT.md`
