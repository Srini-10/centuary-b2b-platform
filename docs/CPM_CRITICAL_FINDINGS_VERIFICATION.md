# Centuary Processing Mills (CPM) — Phase 2: Critical Findings Verification & Remediation Plan

**Date:** 2026-12-02  
**Branch:** `audit/ponytail-integration` (branched from `dev` at `17f6bd8`)  
**Scope:** Independent verification of `docs/CPM_PONYTAIL_AUDIT_REPORT.md` findings (`CPM-001` through `CPM-006`, `CPM-013`, build/lint/typecheck failures, and SonarQube coverage) plus a business-risk-ranked remediation plan.  
**Read-Only Verification Guarantee:** Zero application source files, database schemas, existing tests, dependencies, CI workflows, Git commits, or SonarQube configuration files were modified.

---

## Executive Verification Summary

| Finding ID | Subject | Verification Result | Severity / Business Risk | Classification |
|---|---|---|---|---|
| **CPM-001** | Cross-tenant connector privilege escalation (`ConnectorController` + `/v1/connector/tally/v2-token`) | **CONFIRMED** | **P0 — Critical Security** | 1. Existing code defect |
| **CPM-004** | Non-atomic `tally_outbox` / `orders` settlement (`TallyPushService.reportResult`) | **CONFIRMED** | **P0 — Critical Data Integrity** | 1. Existing code defect |
| **CPM-003** | Unlocked `MAX(number) + 1` request numbering (`orders.number`) | **CONFIRMED** | **P1 — High Concurrency / Availability** | 1. Existing code defect |
| **CPM-005** | Optimistic locking silent bypass (`useOrderActionRunner` in `OrderDetailScreen.tsx`) | **CONFIRMED** | **P1 — High Workflow / Approval Integrity** | 1. Existing code defect |
| **CPM-002** | Undefined symbols/missing import in `verify-tally.ts` masked by `esbuild` | **CONFIRMED** | **P1 — High Operational Tooling Breakage** | 1. Existing code defect |
| **CPM-006 (Tests)** | `tally-brake-confirm.test.ts` (1 fail), `e2e-crash-recovery.test.ts` Scenario `(f)` (1 fail), `golden_ui_test.dart` (2 fails), `verify-tally.test.ts` (2 fails) | **CONFIRMED** | **P2 — CI / Verification Trust** | Mixed: `verify-tally.test.ts` = Code defect (1); `tally-brake-confirm`, `e2e-crash-recovery` `(f)`, `golden_ui_test` = Test defects (2) |
| **CPM-006 (TSC/Lint)** | `@cz/api typecheck` (275 errors), `@cz/tally-connector typecheck` (17 errors) & `lint` (107 errors) | **CONFIRMED** | **P2 — Quality Gate Blind Spots** | Mixed: Code defects (`tally-connector` null checks & lint) + Test defects (`@cz/api` tests) + Config gap (cross-workspace `.ts` test imports) |
| **CPM-013 (Sonar)** | SonarQube coverage reported as `Unavailable` | **CONFIRMED** | **P2 — Governance / Visibility** | 3. Environment/configuration issue |
| **E2E DB Suites** | 8 Vitest DB-backed E2E specs (`apps/api/test/*.e2e-spec.ts`) | **UNVERIFIED (Local DB not run)** | **P2 — Coverage Gap** | 5. Unverified (kept non-destructive per Phase 2 constraints) |

---

## Phase 1 — Security Verification (`CPM-001`)

### Verification Result: **CONFIRMED (Critical Cross-Tenant Privilege Escalation)**

A company-scoped V2 connector JWT issued for **Company A** can:
1. **Directly access and mutate Company B's resources** across all 18 operational legacy/shared endpoints on `ConnectorController`.
2. **Mint a valid 30-day V2 JWT for Company B** (`connectorId = 'tally-v2-auto'`) via `POST /v1/connector/tally/v2-token`, and then use that minted JWT to invoke even the 4 properly company-scoped V2 endpoints (`outbox/claim`, `outbox/result`, `master-cache`, `reconciliation`) as Company B.

---

### Complete Authentication & Authorization Flow Trace

1. **Guard Dispatch (`apps/api/src/common/auth/auth.guard.ts:L35-41`):**
   - `APP_GUARD` is globally registered as `AuthGuard` (`apps/api/src/app.module.ts`).
   - Any route annotated with `@Access({ connector: true })` (`const CONNECTOR = { connector: true } as const`) enters:
     ```ts
     if (rule && 'connector' in rule) {
       const conn = await this.connector.verify(request.headers.authorization);
       (request as { connector?: unknown }).connector = conn;
       return true;
     }
     ```
2. **Credential Verification (`apps/api/src/common/auth/connector-auth.service.ts:L21-28, L64, L76-78`):**
   - `verify(header)` extracts the `Bearer <key>` token:
     - **3-segment JWT (`verifyScopedJwt`):** Verifies the EdDSA signature, looks up `(companyId, connectorId)` in `app.connectors`, checks connector status != `'revoked'` and token/grace hash (`jti`), updates `lastSeenAt`, and returns `{ connectorId: scoped.connectorId, companyId: scoped.companyId }`.
     - **Static legacy key (`verifyLegacyKey`):** Constant-time compares against `TALLY_CONNECTOR_KEY` and returns `{ connectorId: 'legacy_connector' }` with **`companyId: undefined`**.
3. **Controller Decorator & Service-Level Tenant Isolation Audit (`apps/api/src/modules/tally/connector.controller.ts`):**
   - Controller prefix is `@Controller('connector/tally')` (`L44`) under global prefix `v1` (`apps/api/src/app.setup.ts`).
   - **Group A — Body-Supplied `companyId` Endpoints (Unscoped):**
     - `POST /v1/connector/tally/heartbeat` (`connectorHeartbeat`, `L53-59`) -> `this.tally.heartbeat(body)`
     - `POST /v1/connector/tally/runs` (`startSyncRun`, `L61-66`) -> `this.tally.startRun(body)` (`tally.service.ts:L616-649` reads `input.companyId` directly; inserts a row in `app.tally_runs` for `input.companyId` and returns `{ id }`)
     - `POST /v1/connector/tally/v2-token` (`issueAutoV2Token`, `L193-201`) -> validates only UUID format on `body.companyId` (`L197`), calls `this.tally.issueAutoV2Token(body.companyId)` (`tally.service.ts:L1026-1051`), which upserts `connectorId = 'tally-v2-auto'` for `body.companyId` and rotates/mints a 30-day JWT via `rotateConnectorToken(tx, connector, companyId, connectorId, 48)`.
     - **Gap:** None of these inject `@CurrentConnector()` or compare `request.connector.companyId` against `body.companyId`.
   - **Group B — `runId`-Derived Tenant Endpoints (Unscoped):**
     - `PUT /v1/connector/tally/runs/:id` (`reportSyncProgress`, `L68-73`)
     - `POST /v1/connector/tally/runs/:id/finish` (`finishSyncRun`, `L75-80`)
     - `POST /v1/connector/tally/invoices` (`postTallyInvoices`, `L82-88`)
     - `POST /v1/connector/tally/sales-orders` (`postTallySalesOrders`, `L90-96`)
     - `POST /v1/connector/tally/delivery-notes` (`postTallyDeliveryNotes`, `L98-104`)
     - `POST /v1/connector/tally/receipts` (`postTallyReceipts`, `L106-112`)
     - `POST /v1/connector/tally/present` (`postTallyPresent`, `L115-121`)
     - `POST /v1/connector/tally/stock` (`postTallyStock`, `L123-129`)
     - `POST /v1/connector/tally/ledgers` (`postTallyLedgers`, `L131-137`)
     - `POST /v1/connector/tally/lists` (`postTallyLists`, `L139-144`)
     - `POST /v1/connector/tally/stock-groups` (`postTallyStockGroups`, `L146-152`)
     - `POST /v1/connector/tally/stock-categories` (`postTallyStockCategories`, `L154-160`)
     - `POST /v1/connector/tally/stock-items` (`postTallyStockItems`, `L162-168`)
     - `POST /v1/connector/tally/outbox/pick` (`pickTallyChanges`, `L170-176`)
     - `POST /v1/connector/tally/outbox/ack` (`ackTallyChanges`, `L178-184`)
     - `POST /v1/connector/tally/errors` (`reportConnectorError`, `L186-191`)
     - **Gap:** None inject `@CurrentConnector()`. Each passes `body.runId` (or `:id`) to `this.tally.ensureRun(...)` / `openRun(...)` / `push.pick(...)` / `push.ack(...)`, which resolves `companyId` solely from `tally_runs.company_id`.
   - **Group C — Properly Company-Scoped V2 Endpoints (`L204-245`):**
     - `POST /v1/connector/tally/outbox/claim` (`claimOutbox`, `L204-212`)
     - `POST /v1/connector/tally/outbox/result` (`reportOutboxResult`, `L215-223`, also checks `row.companyId === callerCompanyId` in `tally-push.service.ts:L1238-1240`)
     - `POST /v1/connector/tally/master-cache` (`postMasterCache`, `L226-234`)
     - `POST /v1/connector/tally/reconciliation` (`postReconciliation`, `L237-245`)
     - All 4 inject `@CurrentConnector() conn: ConnectorContext` and reject missing `conn.connectorId || !conn.companyId` with `401`.
     - **Bypass via `v2-token`:** Because `POST /v1/connector/tally/v2-token` mints a Company B V2 JWT for any caller passing `AuthGuard`, an attacker with Company A's V2 JWT obtains a Company B V2 JWT and bypasses Group C's tenant checks as well.

### Legacy Connector Key Intentional Behavior Note

- `tally.service.ts:L1025` explicitly documents why `issueAutoV2Token` exists:
  > `// Issues or rotates an auto-managed V2 token for the legacy connector loop so one connector process handles all companies.`
- A single multi-company connector authenticated with the **global static `TALLY_CONNECTOR_KEY`** (`conn.connectorId === 'legacy_connector'`, `conn.companyId === undefined`) legitimately operates across enabled companies.
- The vulnerability is that **`@Access(CONNECTOR)` treats a single-company V2 JWT (`conn.companyId !== undefined`) identically to the global legacy key** on all 19 routes (`L53-201`).

### Safe, Isolated Reproducible Test Scenario (Non-Destructive Fixture Design)

Do **not** run against production; execute inside `apps/api/test/` with isolated test companies (`companyAId`, `companyBId`, both `enabled = true`):

1. Mint a company-scoped V2 JWT strictly for Company A:
   `const tokenA = await tallyService.issueConnectorToken(adminActor, companyAId, 'conn-company-a');`
2. **Attack Path 1 (Legacy Run Hijack):** Send `POST /v1/connector/tally/runs` with `Authorization: Bearer ${tokenA.token}` and body `{ companyId: companyBId, direction: 'pull', type: 'incremental', trigger: 'auto' }`. Observe `201 Created` returning `{ id: victimRunId }` bound to `companyBId`, then call `POST /v1/connector/tally/outbox/pick` with `Authorization: Bearer ${tokenA.token}` and `{ runId: victimRunId, limit: 10 }` -> returns Company B's pending outbox items (`200 OK`, expected `403 Forbidden`).
3. **Attack Path 2 (Cross-Tenant V2 Token Minting):** Send `POST /v1/connector/tally/v2-token` with `Authorization: Bearer ${tokenA.token}` and body `{ companyId: companyBId }`. Observe `200 OK` returning `{ token: victimV2Token, expiresAt }`. Calling `POST /v1/connector/tally/outbox/claim` with `Authorization: Bearer ${victimV2Token}` claims Company B's `tally_outbox` rows (`200 OK`, expected `403 Forbidden`).

---

## Phase 2 — Build & Runtime Verification (`CPM-002`)

### Verification Result: **CONFIRMED (Genuine Build Config Blind Spot & Live Runtime Crash)**

### All 4 TypeScript Errors in `apps/tally-connector/src/verify-tally.ts`

1. **`src/verify-tally.ts:L76`** — `error TS2304: Cannot find name 'TallyV2Mapping'.`  
   - **Cause:** `L7` has `import { loadMapping } from '../config/tally-mapping.ts';`, omitting `type TallyV2Mapping`.
2. **`src/verify-tally.ts:L280`** — `error TS2304: Cannot find name 'openCompany'.`  
   - **Cause:** Commit `29bc4c7` ("refactor: resolve remaining 10 SonarQube code smells") extracted `verifyCompanyReadiness(...)` (`L163+`) out of `runVerifyTally(...)` and returned `{ ok: true, companyName: config.testCompanyName }` without returning `openCompany`, stranding `openCompany` inside `verifyCompanyReadiness`. Line `280` still formats `` `Voucher type "${voucherType}" does NOT exist in company "${openCompany}"...` ``.
3. **`src/verify-tally.ts:L294`** — `error TS2304: Cannot find name 'verifyRequiredLedgers'.`  
   - **Cause:** Commit `c884cd7` ("chore: fix remaining SonarQube issues and exclude compiled bundles") replaced the inline required-ledger loop inside `runVerifyTally` with `await verifyRequiredLedgers(tally, config, items);`, but never defined or imported `verifyRequiredLedgers`.
4. **`src/verify-tally.ts:L357`** — `error TS2304: Cannot find name 'openCompany'.`  
   - **Cause:** Same `29bc4c7` refactor left `buildReport(openCompany, tallyUrl, isWrite, items)` referencing the removed local `openCompany`.

### Why Existing `build` Succeeds Despite Errors

- `apps/tally-connector/package.json:L7`:
  ```json
  "build": "esbuild src/main.ts --bundle --platform=node --target=node24 --format=cjs --outfile=dist/centuary-tally-connector.cjs"
  ```
- `esbuild` strips TypeScript type annotations (ignoring `TallyV2Mapping`) and emits CJS bundle code without performing semantic name resolution on free identifiers (`verifyRequiredLedgers`, `openCompany`) inside functions.
- In `turbo.json`, `"build"` only specifies `"dependsOn": ["^build"]` (not `"typecheck"`), so building `@cz/tally-connector` succeeds with exit code `0` even with broken symbols in `verify-tally.ts`.

### Runtime Crash Verification

- Executed `cd apps/tally-connector && node --test --test-reporter=tap src/verify-tally.test.ts`:
  - Subtests 1 & 2 (`Safety Guard 1`, `Safety Guard 2`) pass because they throw/return inside `verifyCompanyReadiness` before reaching `L280`/`L294`.
  - Subtest 3 (`Read-only verification`, `verify-tally.test.ts:54`) and Subtest 4 (`Write verification (--write)`, `verify-tally.test.ts:89`) both **crash immediately at runtime**:
    ```text
    error: 'verifyRequiredLedgers is not defined'
    name: 'ReferenceError'
    stack: runVerifyTally (file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/verify-tally.ts:294:3)
    ```
  - Because `apps/tally-connector/src/main.ts:L21, L683` imports `runVerifyTally` and invokes it for CLI command `verify-tally`, the production `dist/centuary-tally-connector.cjs` binary crashes whenever an operator runs `centuary-tally-connector verify-tally`. Even after restoring `verifyRequiredLedgers`, `L357` (always executed) and `L280` (executed when voucher type is absent) will immediately throw `ReferenceError: openCompany is not defined`.

### Build/Typecheck Configuration That Catches These Errors

- `apps/tally-connector/tsconfig.json` (`"include": ["src"]`) checked via `pnpm --filter @cz/tally-connector typecheck` (`tsc --noEmit`) catches all 4 `TS2304` errors today (alongside 13 additional errors across 6 other files).
- `.github/workflows/ci.yml:L27` invokes `pnpm turbo run lint typecheck build`, which **fails** whenever run cleanly against `dev`/`17f6bd8`.

---

## Phase 3 — Database & Concurrency Verification (`CPM-003`, `CPM-004`, `CPM-005`)

### 1. `CPM-003` — Order-Number Allocation Concurrency: **CONFIRMED**

#### Complete Path Inventory on `app.orders`

Two separate numeric columns exist on `app.orders` (`apps/api/src/database/schema/ordering.ts:L115-116`):

| Column | DB Constraint | Current Allocator | Advisory Lock? |
|---|---|---|---|
| `orders.number` (Request No., `NOT NULL`) | `uniqueIndex('orders_company_number_idx').on(t.companyId, t.number)` (`L115`) | Unlocked `select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${companyId}` | **NO (0 of 4 production paths locked)** |
| `orders.orderNumber` (Order No., nullable) | `uniqueIndex('orders_company_order_number_idx').on(t.companyId, t.orderNumber).where(orderNumber is not null)` (`L116`) | `nextOrderNumber(tx, companyId)` in `apps/api/src/modules/orders/order-numbers.ts:L6-10` | **YES** (`pg_advisory_xact_lock(hashtext(companyId))`) |

All 4 production `.insert(orders)` paths allocate `orders.number` **without** an advisory lock or sequence:
1. `apps/api/src/modules/orders/orders.service.ts:L434-437` (`uploadOffline`)
2. `apps/api/src/modules/orders/orders.service.ts:L1342-1345` (`insert`)
3. `apps/api/src/modules/tally/tally-ingest.service.ts:L1416-1420` (`createTallyBookOrder`)
4. `apps/api/src/modules/tally/tally-ingest.service.ts:L1779-1780` (`salesOrder`)

Additional observations:
- `app.order_seq` sequence (`supabase/migrations/20260927220801_phase3_ordering.sql:L5`, `ordering.ts:L15`) is initialized by `seed.ts:651` and asserted unchanged by `order-flow.e2e-spec.ts:2087`, so no allocator uses it.
- In `tally-ingest.service.ts:L1782-1791` (`salesOrder`), `nextOrderNumber(tx, companyId)` acquires the per-company advisory lock *before* checking whether Tally's `orderNum` is free, which serializes it against other `nextOrderNumber` callers (`orders.service.ts:1244`). However, its `orders.number` allocation at `L1779` (`requestNum`) runs *before* `nextOrderNumber`, leaving it unprotected against concurrent `orders.service.ts` (`insert`/`uploadOffline`) or `createTallyBookOrder` transactions!

#### Actual Failure Scenario
- Under PostgreSQL default `READ COMMITTED` isolation, two concurrent transactions for the same `company_id` (e.g., two agents submitting orders simultaneously, an agent offline upload alongside a web order, or Tally ingest running concurrently with an app order) both execute `SELECT coalesce(max(number), 0) + 1` before either inserts and commits.
- Both obtain the same `number`. Transaction 1 inserts and commits; Transaction 2 fails on commit/insert with PostgreSQL `23505 unique_violation` on `orders_company_number_idx`, producing an unhandled `500` error to the customer/agent or aborting the Tally voucher batch item.

---

### 2. `CPM-004` — Tally Outbox & Order Update Atomicity: **CONFIRMED**

#### Claiming vs. Settlement Asymmetry

- **Claiming Side (`supabase/migrations/20261125190000_fix_claim_outbox_order_filter.sql:L3-80`):** Atomic inside PL/pgSQL `app.claim_outbox`, using `FOR UPDATE SKIP LOCKED`, sequential `event_seq` gating (`prior.status NOT IN ('synced', 'done')`), and `UPDATE app.tally_outbox SET status = 'syncing', claimed_until = now() + INTERVAL '5 minutes'`.
- **Result Settlement Side (`apps/api/src/modules/tally/tally-push.service.ts:L1137-1270`):** **Not wrapped in `this.db.transaction(...)` and holds no `FOR UPDATE` row lock.**
  1. `reportResult` (`L1234`) reads `tallyOutbox` using a plain autocommit `SELECT`:
     `const [row] = await this.db.select().from(tallyOutbox).where(eq(tallyOutbox.id, input.outboxId));`
  2. `L1243-1245` returns early if `row.status === 'synced' && input.status === 'synced'` (`alreadySettled: true`).
  3. `handleReportSynced` (`L1191-1215`) performs separate autocommit queries:
     - `L1199-1211`: Updates `tally_outbox.status = 'synced'`, clears `claimedBy`/`claimedUntil`.
     - `L1213` -> `syncOrderAfterOutbox` (`L1137-1189`): Queries remaining non-`'synced'` outbox rows (`L1146-1149`, note: checks `ne(tallyOutbox.status, 'synced')`, missing legacy `'done'` unlike `claim_outbox` SQL), queries `orders` (`L1151-1162`), and executes `await this.db.update(orders).set(patch).where(eq(orders.id, row.orderId))` (`L1184`).

#### Actual Failure Scenarios
1. **Permanent Split-Brain on Transient Error / Crash:** If `tally_outbox` commits `'synced'` at `L1211` and the process restarts, times out, hits DB pool exhaustion, or fails a constraint check on `orders` (e.g., `orders_company_voucher_no_idx` / `orders_company_order_number_idx` collision) before `L1184`, `tally_outbox` remains `'synced'` while `orders` retains stale `syncStatus = 'pending'`/`'syncing'` and missing `tallySoGuid`/`tallySoNumber`. Subsequent connector retries trigger `L1243-1244` (`alreadySettled: true`) and never repair `orders`.
2. **Concurrent Lease / Stale Overwrite Race:** Without `.transaction()` + `.for('update')` around `L1234` and `orders` update (`L1184`), an in-flight delayed `create` settlement can overwrite `orders.tallySoAlterId` / `tallySoNumber` after a subsequent `alter` event has already synced, or two simultaneous callbacks for the same row can interleave between `L1234` and `L1211`/`L1184`.

---

### 3. `CPM-005` — Optimistic Locking Bypass in `OrderDetailScreen.tsx`: **CONFIRMED**

#### End-to-End Trace (Frontend -> Backend)

- **Backend Guard (`apps/api/src/modules/orders/orders.service.ts:L92, L1515-1528, L1564-1573`):**
  - `lock(tx, id, version, companyId)` acquires `FOR UPDATE` on `orders` and enforces `if (version !== undefined && order.version !== version) throw stale()` (`409 version_conflict`: `'This order changed since you opened it. Reload to see the latest.'`).
  - `editLines` (`L746-776`) allows editing quantities/rates/items on `Pending Approval` orders, recalculates totals, keeps status as `Pending Approval`, and increments `order.version` (`L1482`/`L1498`).
- **Frontend Bypass (`apps/admin/src/features/orders/OrderDetailScreen.tsx:L102-140`):**
  - `useOrderActionRunner` executes right before sending the mutation (`L116-128`):
    ```ts
    const currentVersion = 'version' in input.body && typeof input.body.version === 'number' ? input.body.version : order.version;
    let freshVersion = currentVersion;
    try {
      const fresh = await api.get<OrderDetail>(`/v1/orders/${order.id}`);
      freshVersion = fresh.version;
    } catch {
      // fallback to currentVersion
    }
    const updatedBody = { ...input.body, version: freshVersion };
    ```
  - Every action routed through `run(...)` silently replaces the rendered UI's `order.version` with the server's latest `fresh.version`: `resume` (`L344`), `close` (`L393`), `re-request` (`L410`), `approve` (`L586`), `reject` (`L930`), `hold` (`L941`), `partial-approve` (`L950`), `tags` (`L963`), `dispatch` (`L1002`), and `proforma` / `invoice-copies`.
  - Meanwhile `EditLinesDialog` (`L974-978`), `ProformaVerifyDialog` (`L985-989`), and `RequestsScreen.tsx:L84` call `command.mutateAsync` / `command.mutate` directly with `order.version`, creating inconsistent locking behavior across the portal.

#### Actual Failure Scenario
- Manager A opens Order #1042 (`Pending Approval`, ₹50,000, `version = 1`).
- Manager B opens `EditLinesDialog` on Order #1042, increases quantity/rate to ₹85,000 (`PUT /v1/orders/:id/lines`), keeping status `Pending Approval` and incrementing DB `version` to `2`.
- Manager A—still viewing ₹50,000 on screen—clicks **Approve**.
- `useOrderActionRunner` fetches `fresh.version = 2` silently (`L119-120`), strips `version = 1`, and sends `POST /v1/orders/:id/approve` with `version: 2`. Backend `lock()` sees `2 === 2` and approves the unseen ₹85,000 order instead of returning `409 version_conflict`.
- *(Existing safeguard note: If Manager B had changed the order's `status`—e.g., Rejected or Put on Hold—the backend state-machine check `!from.includes(order.status)` at `L1525` blocks the invalid transition, though the user sees a wrong state error rather than a clean `version_conflict` reload prompt.)*

---

## Phase 4 — Test, Typecheck, Lint & Coverage Verification

### Executed Baseline Commands (2026-12-02)

| Package / Command | Result | Exact Counts |
|---|---|---|
| `pnpm --filter @cz/domain test` | **PASS** | 5 files, 68/68 tests passed |
| `pnpm --filter @cz/admin test` | **PASS** | 8 files, 22/22 tests passed |
| `packages/cz_ui && flutter test` | **PASS** | 13/13 tests passed (`flutter analyze`: 0 issues) |
| `pnpm --filter @cz/{domain,contracts,documents,ui,admin} lint` | **PASS** | 0 errors |
| `pnpm --filter @cz/{domain,contracts,documents,ui} typecheck` | **PASS** | 0 errors |
| `cd apps/api && npx tsc --noEmit -p tsconfig.build.json` | **PASS** | 0 errors (production `src/` excluding tests) |
| `cd apps/api && npx vitest run src/modules/orders/ src/modules/documents/ src/modules/tally/` | **FAIL** | 14 files passed, 1 failed (`tally-brake-confirm.test.ts:L145`), 84/85 tests passed |
| `cd apps/tally-connector && node --test --test-reporter=tap src/verify-tally.test.ts` | **FAIL** | 2/4 subtests passed; 2 failed (`verifyRequiredLedgers is not defined`) |
| `cd apps/tally-connector && node --test src/e2e-crash-recovery.test.ts` | **FAIL** | 5/6 tests passed; Scenario `(f)` failed at `L737` |
| `cd apps/mobile && flutter test` | **FAIL** | 88 passed, 2 failed (`golden_ui_test.dart` Login Customer & Agent) |
| `pnpm --filter @cz/api typecheck` | **FAIL** | Exit 2 — **275 TS errors** across 15 files |
| `pnpm --filter @cz/tally-connector typecheck` | **FAIL** | Exit 2 — **17 TS errors** across 7 files |
| `pnpm --filter @cz/tally-connector lint` | **FAIL** | Exit 1 — **107 ESLint errors** (0 warnings) |

---

### Root-Cause Classification (1–5 Scale)

> Classification key: **1.** Existing code defect · **2.** Test defect · **3.** Environment/configuration issue · **4.** Dependency or tooling issue · **5.** Unverified

#### A. API Unit Test Failure (`tally-brake-confirm.test.ts:L145`)
- **Error:** `TypeError: invoicedRows.map is not a function` in `'refuses if any order is Packed with documents (e.g. LR)'`.
- **Root Cause:** Commit `108d0d7` refactored `TallyService.assertBrakeOrdersCancellable` (`apps/api/src/modules/tally/tally.service.ts:L459-463`) to run `tx.select(...).from(invoices).where(inArray(...))` directly without `.limit(1)`. The test mock at `tally-brake-confirm.test.ts:L112-120` still returns `{ limit: vi.fn().mockResolvedValue([]) }` from `.where(...)`, so `invoicedRows` resolves to `{ limit: [Function] }` instead of `[]`.
- **Classification:** **2. Test defect** (stale mock chain after production batch-query refactor in `108d0d7`).

#### B. Tally Connector `verify-tally.test.ts` Failures (2 Subtests)
- **Error:** `ReferenceError: verifyRequiredLedgers is not defined` at `apps/tally-connector/src/verify-tally.ts:294:3`.
- **Root Cause:** Refactoring commits `c884cd7` and `29bc4c7` removed/omitted `verifyRequiredLedgers`, dropped `TallyV2Mapping`, and stranded `openCompany`.
- **Classification:** **1. Existing code defect** (`CPM-002`).

#### C. Tally Connector Crash-Recovery Test Scenario `(f)` (`e2e-crash-recovery.test.ts:L736-737`)
- **Error:** `AssertionError [ERR_ASSERTION]: XML must contain web voucher number`.
- **Root Cause:** After `importXml` sends the Sales Order XML with `<VOUCHERNUMBER>${webVoucherNo}</VOUCHERNUMBER>`, `sync-v2.ts:L509` calls `readBackCreatedVoucher(...)` to send a `CzSingleVoucher` Export lookup XML to mock Tally *before* reporting `status = 'synced'`. Once `rows[0].status === 'synced'` triggers at `L725`, `mockTally.getLastRequestBody()` holds the read-back Export request rather than the preceding Import XML (whereas assertions `L739-745` show the voucher WAS stored in mock Tally with `voucherNo === webVoucherNo`).
- **Classification:** **2. Test defect** (test asserts single `lastRequestBody` slot after read-back request was added to `settleSyncedEvent`).

#### D. Mobile Golden UI Test Failures (`apps/mobile/test/golden_ui_test.dart`)
- **Failures:** `Login screen - Customer role` (`goldens/login_screen_customer.phone.png`: `0.50%, 1431px diff`) and `Login screen - Agent role` (`goldens/login_screen_agent.tablet.png`: `0.18%, 1430px diff`); all 7 other screen goldens passed on local Flutter `3.47.0`.
- **Visual & Code Evidence:** `apps/mobile/test/failures/login_screen_customer.phone_maskedDiff.png` shows the pixel diff sits solely on the date badge beneath `"B2B Ordering"`. `packages/cz_ui/lib/src/shell/cz_auth_shell.dart:L67` renders `todayLine(DateTime.now())` dynamically using wall-clock time (`Wednesday, 2 December 2026` vs the October 2026 date frozen when goldens were committed in `326f152`). Note: earlier audit text hypothesized macOS vs Ubuntu font rasterization; visual diff inspection proves it is deterministic clock drift.
- **Classification:** **2. Test defect** (and UI testability gap: `CzAuthShell` reads `DateTime.now()` directly without an injectable clock/date parameter or test clock override).

#### E. TypeScript `typecheck` Failures
1. **`@cz/api typecheck` (275 errors across 15 files; `tsconfig.build.json` = 0 errors):**
   - **256 errors in 7 API test files** (`test/phase1b-real-services.e2e-spec.ts` 188, `src/modules/orders/web-voucher-numbering.test.ts` 28, `test/connector-crash-recovery.e2e-spec.ts` 24, `src/modules/orders/approve-order.test.ts` 8, `test/present-real-postgres.e2e-spec.ts` 4, `test/real-legacy-connector.e2e-spec.ts` 2, `src/modules/documents/documents.service.test.ts` 2): broken `AuthUser` imports (`decorators.js` instead of `tokens.service.js`), missing `companyIds` in test actors, and missing undefined/null guards (`TS18047`/`TS18048`/`TS2531` = 130 errors).  
     -> **Classification:** **2. Test defect**.
   - **19 errors in 8 cross-imported `../tally-connector/src/*.ts` files** (`tally-client.ts` 4, `sync.ts` 4, `v2-xml.ts` 2, `tally-xml.ts` 2, `mock-tally.ts` 2, `item-labels.ts` 2, `api-client.ts` 2, `item-prices.ts` 1): API tests import `.ts` files from `apps/tally-connector/src/` (`TS5097` x16 because `apps/api/tsconfig.json` lacks `allowImportingTsExtensions: true`).  
     -> **Classification:** **3. Environment/configuration issue** (cross-workspace source import violating package boundaries / mismatched `tsconfig` flags).
2. **`@cz/tally-connector typecheck` (17 errors across 7 files):**
   - **4 errors in `src/verify-tally.ts` (`CPM-002`)** + **4 production null-narrowing errors (`src/api-client.ts:93` `string | undefined` -> `PathLike`, `src/sync.ts:451` 2x `undefined`, `src/sync.ts:578` `string | null` -> `string`)**:  
     -> **Classification:** **1. Existing code defect**.
   - **9 errors in tests (`delivery-note.test.ts` 1, `e2e-crash-recovery.test.ts` 5, `preflight-enable-v2.test.ts` 1, `sync-v2.test.ts` 2)**: missing `pg` namespace types (`@types/pg`), untyped `.cjs` script import, stale fixture shape, unguarded array accesses.  
     -> **Classification:** **2. Test defect** & **3. Configuration issue**.

#### F. Tally Connector `lint` Failures (107 ESLint errors, 0 warnings)
- Breakdown: `81 @typescript-eslint/no-explicit-any`, `9 no-empty`, `8 @typescript-eslint/no-unused-vars`, `5 no-control-regex`, `2 prefer-const`, `2 @typescript-eslint/no-unused-expressions`.
- Root Cause: Recent SonarQube cleanup commits (`c884cd7`, `9d52fc2`, `17f6bd8`) left `apps/tally-connector` with pervasive `any`, empty catch blocks, unused vars, and control regexes that fail ESLint (`pnpm --filter @cz/tally-connector lint`).
- **Classification:** **1. Existing code defect / technical debt** (and **3. CI enforcement gap**, as failing lint did not block branch state).

#### G. SonarQube `Coverage: Unavailable` (`CPM-013`)
- Verified in `sonar-project.properties:L5`: `sonar.coverage.exclusions=**/*` explicitly tells SonarScanner to exclude 100% of files from coverage calculation.
- Verified in `pnpm-workspace.yaml`, `.github/workflows/ci.yml`, `.github/workflows/ci-mobile.yml`, and `sonar-project.properties`: no `@vitest/coverage-v8` dependency is installed, neither CI workflow generates `lcov.info`, and no `sonar.*.lcov.reportPaths` properties exist.
- **Classification:** **3. Environment/configuration issue**.

#### H. DB-Dependent Vitest E2E Suites (`apps/api/vitest.config.ts`)
- Suites `access`, `dashboard-reports`, `order-flow`, `present-real-postgres`, `phase1b-real-services`, `real-legacy-connector`, `connector-crash-recovery`, `connector-secret-leak` were not executed because they require live local Supabase/Postgres + seed/mutation state.
- **Classification:** **5. Unverified**.

---

## Phase 5 — Business-Risk-Ranked Remediation Plan

### Priority 1 (P0) — `CPM-001`: Enforce Tenant Isolation on Connector Routes & Token Minting

- **Verification Result:** Confirmed.
- **Exact Evidence:** `auth.guard.ts:L35-41`; `connector-auth.service.ts:L21-28, L64, L76-78`; `connector.controller.ts:L53-201` (no `@CurrentConnector()`, especially `issueAutoV2Token` at `L193-201`); `tally.service.ts:L616-649, L1026-1051`.
- **Root Cause:** `@Access(CONNECTOR)` accepts both global legacy keys (`companyId === undefined`) and company-scoped V2 JWTs (`companyId !== undefined`), while 19 routes in `ConnectorController` read target `companyId` or `runId` from the request payload without validating `conn.companyId`.
- **Business Impact:** Any compromised/rogue per-company connector token can exfiltrate another mill/company's pending Tally outbox orders, mint 30-day V2 JWTs for any company, inject fake invoices/receipts/stock/ledgers, or poison sync runs.
- **Recommended Solution:**
  1. Create a small shared assertion helper (or `ConnectorContext` guard check) invoked by legacy/shared `ConnectorController` handlers & `issueAutoV2Token`:
     - If `conn.companyId` is present (scoped V2 JWT), require `targetCompanyId === conn.companyId` (or forbid cross-company `v2-token` minting with `403 Forbidden`: a company-scoped V2 JWT can only rotate its own company's token, or must not call `issueAutoV2Token` for another company).
     - Preserve multi-company support **only** when `conn.connectorId === 'legacy_connector'` and `conn.companyId === undefined` (static `TALLY_CONNECTOR_KEY`), or plan deprecation of the static global key in favor of per-connector credentials configured per host.
  2. For `runId`-based routes (`runs/:id`, `invoices`, `sales-orders`, `delivery-notes`, `receipts`, `present`, `stock`, `ledgers`, `lists`, `stock-*`, `outbox/pick`, `outbox/ack`, `errors`), validate inside `tally.ensureRun(runId, conn.companyId)` / `openRun(id, conn.companyId)` / `push.pick` / `push.ack` that `run.companyId === conn.companyId` whenever `conn.companyId` is defined.
- **Files Needing Modification:**
  - `apps/api/src/modules/tally/connector.controller.ts`
  - `apps/api/src/modules/tally/tally.service.ts` (`ensureRun`, `openRun`, `heartbeat`, `startRun`, `connectorError`, `issueAutoV2Token`)
  - `apps/api/src/modules/tally/tally-push.service.ts` (`pick`, `ack`)
- **Regression Risks:** Single connector instances serving multiple companies using a single **V2 JWT** instead of the static legacy `TALLY_CONNECTOR_KEY` will receive `403` when polling another company. Verify production connector deployment config before enforcing strict V2 JWT scoping on `v2-token` (multi-company loop must authenticate `v2-token` with `TALLY_CONNECTOR_KEY`, then use each company's returned V2 JWT for that company's calls).
- **Required Tests:**
  - Unit / integration tests verifying: (a) Company A V2 JWT calling `POST /v1/connector/tally/v2-token` with `{ companyId: companyB }` returns `403`; (b) Company A V2 JWT calling `POST /runs`, `outbox/pick`, `outbox/ack`, `invoices`, `present`, `heartbeat` for Company B returns `403`; (c) Company A V2 JWT operating on Company A succeeds (`200`/`201`/`204`); (d) Static `legacy_connector` key calling `v2-token` for Company A & B succeeds (`200`).
- **Verification Commands:**
  - `pnpm --filter @cz/api test -- test/phase1b-real-services.e2e-spec.ts test/real-legacy-connector.e2e-spec.ts test/connector-secret-leak.e2e-spec.ts`

---

### Priority 2 (P0) — `CPM-004`: Make `TallyPushService.reportResult` Transactional & Row-Locked

- **Verification Result:** Confirmed.
- **Exact Evidence:** `apps/api/src/modules/tally/tally-push.service.ts:L1137-1270` (`L1234` unlocked `SELECT`, `L1243` idempotency early return, `L1199-1214` autocommit outbox update followed by autocommit `orders` update at `L1184`, `L1149` missing `'done'` check vs `supabase/migrations/20261125190000_fix_claim_outbox_order_filter.sql:L42`).
- **Root Cause:** `reportResult`, `handleReportSynced`, and `syncOrderAfterOutbox` perform multi-table read-modify-write sequences outside a single PostgreSQL transaction and without `.for('update')`.
- **Business Impact:** Mid-flight failures or unique constraint collisions during order sync leave `tally_outbox` permanently `'synced'` while `orders` stays `'pending'`/`'syncing'` forever (retries become no-ops via `alreadySettled: true`), causing lost Tally GUID/Voucher numbers or stale order states in admin & mobile apps.
- **Recommended Solution:**
  1. Wrap `reportResult` inside `this.db.transaction(async (tx) => { ... })`.
  2. Lock the target outbox row with `.for('update')` (`L1234`), and pass `tx` into `handleReportSynced` and `syncOrderAfterOutbox` (plus `ingest.log` or run notification logging after/inside `tx` cleanly without holding long locks on non-critical logging if external, or inside `tx` on `tally_errors`).
  3. Lock the parent order row (`FOR UPDATE`) in `syncOrderAfterOutbox` before applying the `patch` so concurrent `editLines` / `alter` / `create` settlements serialize cleanly.
  4. Align `L1149` pending-event check with `claim_outbox` (`notInArray(tallyOutbox.status, ['synced', 'done'])`).
- **Files Needing Modification:**
  - `apps/api/src/modules/tally/tally-push.service.ts` (`reportResult`, `handleReportSynced`, `syncOrderAfterOutbox`, and failure/needs_review helpers called by `reportResult`)
- **Regression Risks:** Lock ordering between `tally_outbox` (`FOR UPDATE`) and `orders` (`FOR UPDATE`): order-placement/edit paths lock `orders` first then insert into `tally_outbox` (append-only, no update of locked row), while `claim_outbox` reads `orders` via `LEFT JOIN` without `FOR UPDATE`. Keep lock acquisition concise (`reportResult` only updates the single settled row + single order) to avoid deadlocks and verify under concurrent crash-recovery E2E tests.
- **Required Tests:**
  - Unit / integration test injecting a failure on `orders` update inside `handleReportSynced`: assert `tally_outbox.status` rolls back to `'syncing'` (not `'synced'`) so retry succeeds.
  - Concurrent `reportResult` test verifying duplicate/racing callbacks serialize on `FOR UPDATE` and second returns `{ alreadySettled: true }` once.
- **Verification Commands:**
  - `cd apps/api && npx vitest run src/modules/tally/ test/connector-crash-recovery.e2e-spec.ts test/phase1b-real-services.e2e-spec.ts`

---

### Priority 3 (P1) — `CPM-003`: Serialize `orders.number` Allocation Under Per-Company Advisory Lock

- **Verification Result:** Confirmed.
- **Exact Evidence:** `apps/api/src/modules/orders/order-numbers.ts:L6-10`; `orders.service.ts:L434-437, L1342-1345`; `tally-ingest.service.ts:L1416-1420, L1779-1780`; `ordering.ts:L115`.
- **Root Cause:** `nextOrderNumber` only guards `orders.orderNumber` with `pg_advisory_xact_lock(hashtext(companyId))`, while all 4 `orders.number` allocators compute unlocked `coalesce(max(number), 0) + 1` inside concurrent `READ COMMITTED` transactions backed by unique index `orders_company_number_idx`.
- **Business Impact:** Concurrent order submissions (app, admin, offline upload, Tally pull) for the same company collide on `orders_company_number_idx` (`23505 unique_violation`), causing HTTP 500 request failures or failed Tally voucher ingestion.
- **Recommended Solution:**
  1. Add `nextRequestNumber(tx: Tx, companyId: string): Promise<number>` in `apps/api/src/modules/orders/order-numbers.ts` (or extract a shared locked `nextCompanyCounter(tx, companyId, lockNamespace, column)` helper using two distinct advisory-lock keys, e.g., `hashtext('order_req:' || companyId)` vs `hashtext(companyId)`, so request numbering and approval order numbering do not unnecessarily block each other if decoupled—or share the same per-company lock namespace when a single transaction calls both).
  2. Replace all 4 raw `MAX(number) + 1` queries in `orders.service.ts` (`L434`, `L1342`) and `tally-ingest.service.ts` (`L1416`, `L1779`) with the locked helper.
  3. Also review `tally-ingest.service.ts:L1991` (`resolveHeaderOrderNumber`) for `orderNumber` uniqueness safety under concurrency.
- **Files Needing Modification:**
  - `apps/api/src/modules/orders/order-numbers.ts`
  - `apps/api/src/modules/orders/orders.service.ts`
  - `apps/api/src/modules/tally/tally-ingest.service.ts`
- **Regression Risks:** Lock contention or deadlock if callers hold `orders` row locks *after* allocating `number` vs *before* allocating `number`. Keep consistent lock order (acquire company numbering advisory lock cleanly inside the insert transaction; when both `requestNum` and `targetNum` are allocated in `salesOrder`, acquire in consistent order or reuse the per-company advisory lock). Verify seeded/sequential numbering tests (`web-voucher-numbering.test.ts`, `approve-order.test.ts`, `order-flow.e2e-spec.ts`) preserve exact numbering parity.
- **Required Tests:**
  - Concurrency integration test firing parallel `Promise.all` `insert()` + `uploadOffline()` calls for the same company and asserting `N` distinct contiguous `number` values with zero `23505` errors.
- **Verification Commands:**
  - `cd apps/api && npx vitest run src/modules/orders/ test/order-flow.e2e-spec.ts`

---

### Priority 4 (P1) — `CPM-005`: Restore Optimistic Locking (`version`) Enforcement in Admin UI

- **Verification Result:** Confirmed.
- **Exact Evidence:** `apps/admin/src/features/orders/OrderDetailScreen.tsx:L102-140` (`L119-124`), `L344, L393, L410, L586, L930, L941, L950, L963, L1002`; `orders.service.ts:L92, L746-776, L1564-1573`.
- **Root Cause:** `useOrderActionRunner` pre-fetches `/v1/orders/${order.id}` (`fresh.version`) and overwrites the UI state's `order.version` right before calling `command.mutateAsync`, intentionally masking concurrent modifications from backend `OrdersService.lock()`.
- **Business Impact:** Staff can silently approve, partial-approve, hold, reject, tag, or dispatch an order after another admin modified its lines/amounts/prices while it remained in `Pending Approval` or another active state, bypassing the backend `409 version_conflict` safeguard.
- **Recommended Solution:**
  1. Remove the `api.get('/v1/orders/${order.id}')` pre-fetch and `freshVersion` overwrite from `useOrderActionRunner` (`OrderDetailScreen.tsx:L116-124`), so mutations submit the exact `version` currently displayed to the user (`input.body` / `order.version`).
  2. Handle `409 version_conflict` gracefully in `useOrderActionRunner`'s `catch` block: invalidate `['orders', 'detail', order.id]` (already done at `L132`), close stale action dialog if appropriate, and surface the backend conflict message clearly (`"This order changed since you opened it. Reload to see the latest."`).
  3. Ensure `EditLinesDialog`, `ProformaVerifyDialog`, `OrderDetailScreen`, and `RequestsScreen` follow the exact same `version` + `409` handling path.
- **Files Needing Modification:**
  - `apps/admin/src/features/orders/OrderDetailScreen.tsx`
- **Regression Risks:** Admins with stale open tabs will now see expected `409 version_conflict` errors when another user or Tally sync updated the order in the background (intentional data safety behavior); UI must refresh the order detail query immediately so retrying after reviewing the updated order succeeds.
- **Required Tests:**
  - Unit/component test for `useOrderActionRunner` / `OrderDetailScreen` proving `command.mutateAsync` receives the rendered `order.version` without issuing an intermediate `GET /v1/orders/:id`, and invalidates cache on `409`.
- **Verification Commands:**
  - `pnpm --filter @cz/admin test && pnpm --filter @cz/admin typecheck && pnpm --filter @cz/admin lint`

---

### Priority 5 (P1) — `CPM-002`: Fix `verify-tally.ts` Crashes & Gate Build on Typecheck

- **Verification Result:** Confirmed.
- **Exact Evidence:** `apps/tally-connector/src/verify-tally.ts:L7, L76, L280, L294, L357`; `apps/tally-connector/package.json:L7, L10`; `node --test src/verify-tally.test.ts` runtime `ReferenceError`.
- **Root Cause:** Incomplete SonarQube refactorings (`c884cd7`, `29bc4c7`) left `TallyV2Mapping`, `openCompany`, and `verifyRequiredLedgers` undefined; `esbuild` strips types and ignores unbound runtime identifiers during `build`.
- **Business Impact:** Customer onboarding/pre-flight verification (`centuary-tally-connector verify-tally`) crashes unconditionally with `ReferenceError` on field deployment machines.
- **Recommended Solution:**
  1. Restore `import { loadMapping, type TallyV2Mapping } from '../config/tally-mapping.ts';` at `verify-tally.ts:L7`.
  2. Have `verifyCompanyReadiness` return `openCompany` (e.g., `{ ok: true; companyName: string; openCompany: string }`) and pass/use `openCompany` at `L280` and `L357`.
  3. Restore the `verifyRequiredLedgers(tally, config, items)` helper (removed in `c884cd7`) cleanly.
  4. Update `apps/tally-connector/package.json` `"build"` (or `turbo.json` `"build": { "dependsOn": ["^build", "typecheck"] }` + workspace script ordering) so releases cannot bundle when `tsc --noEmit` fails.
- **Files Needing Modification:**
  - `apps/tally-connector/src/verify-tally.ts`
  - `apps/tally-connector/package.json` and/or `turbo.json`
- **Regression Risks:** Low for runtime behavior once `verify-tally.test.ts` passes; gating `turbo run build` on `typecheck` will block `pnpm build` across workspaces until `@cz/api` and `@cz/tally-connector` `typecheck` errors (`CPM-006`) are also fixed, so sequence or run `@cz/tally-connector` `typecheck` first in `apps/tally-connector/package.json`.
- **Required Tests:**
  - Run existing `apps/tally-connector/src/verify-tally.test.ts` (all 4 subtests passing, including mock missing-voucher-type path exercising `L280` & `L357`).
- **Verification Commands:**
  - `cd apps/tally-connector && pnpm typecheck && pnpm build && node --test src/verify-tally.test.ts`

---

### Priority 6 (P2) — `CPM-006` & `CPM-013`: Repair Broken Tests, Typecheck/Lint Gates, and SonarQube Coverage

#### 6A. Repair 3 Broken Automated Test Suites (`CPM-006` Tests)
- **Verification Result:** Confirmed (`tally-brake-confirm.test.ts`, `e2e-crash-recovery.test.ts` Scenario `(f)`, `golden_ui_test.dart`).
- **Exact Evidence & Root Causes:** See Phase 4 Sections A, C, D.
- **Recommended Solution:**
  1. `apps/api/src/modules/tally/tally-brake-confirm.test.ts:L112-120`: Update `mockTx` `invoices` query mock so `.where(...)` returns `Promise.resolve([])` (matching refactored `tally.service.ts:L459-462`), and add a test case covering `Packed` order with an existing `invoices` row.
  2. `apps/tally-connector/src/e2e-crash-recovery.test.ts:L736-737` (and `src/mock-tally.ts` if needed): Have `mockTally` retain received request bodies in an array (or `getImportRequests()`) and assert the Import Sales Order XML payload directly instead of `getLastRequestBody()` which gets overwritten by `readBackCreatedVoucher` (`sync-v2.ts:L509`).
  3. `packages/cz_ui/lib/src/shell/cz_auth_shell.dart` + `cz_login_shell.dart` + `apps/mobile/test/golden_ui_test.dart`: Inject an optional `DateTime? currentDate` / clock override into `CzAuthShell` / `CzLoginShell` (defaulting to `DateTime.now()` in production) and pin a fixed test date in `golden_ui_test.dart` (matching the reference date in the committed `login_screen_*.png` goldens or cleanly updating the goldens with a deterministic pinned date across OS/CI).
- **Files Needing Modification:**
  - `apps/api/src/modules/tally/tally-brake-confirm.test.ts`
  - `apps/tally-connector/src/e2e-crash-recovery.test.ts` (and `apps/tally-connector/src/mock-tally.ts` if request history array is needed)
  - `packages/cz_ui/lib/src/shell/cz_auth_shell.dart`, `packages/cz_ui/lib/src/shell/cz_login_shell.dart`, `apps/mobile/test/golden_ui_test.dart` (+ regenerated PNG goldens if date updated)
- **Regression Risks:** Ensure pinned golden date changes keep zero visual regression on `CzAuthShell` layout; check `ci-mobile.yml` Ubuntu rendering parity.
- **Verification Commands:**
  - `cd apps/api && npx vitest run src/modules/tally/tally-brake-confirm.test.ts`
  - `cd apps/tally-connector && node --test src/e2e-crash-recovery.test.ts`
  - `cd apps/mobile && flutter test`

#### 6B. Resolve `@cz/tally-connector` & `@cz/api` Typecheck & ESLint Failures (`CPM-006` / `CPM-007`)
- **Verification Result:** Confirmed (`@cz/tally-connector` 17 TS errors + 107 ESLint errors; `@cz/api` 275 TS errors in tests & cross-imported connector sources).
- **Recommended Solution:**
  1. Fix genuine production TS null-narrowing bugs in `apps/tally-connector/src/api-client.ts:L93` and `apps/tally-connector/src/sync.ts:L451, L578`, plus the 9 test TS errors (add `@types/pg` or typed query helper, fix `delivery-note.test.ts` / `sync-v2.test.ts` / `preflight-enable-v2.test.ts`).
  2. Eliminate the 107 ESLint errors in `apps/tally-connector` (replace `any` with XML/TDL interfaces, log or intentionally annotate caught errors instead of silent `no-empty`, remove unused vars, replace control regexes or disable per-line with justification if intentional binary/XML stripping).
  3. Fix the 256 stale TS errors across the 7 `@cz/api` test/e2e files (`AuthUser` import from `tokens.service.js`, `companyIds` fixture helper, strict null/index checks), and resolve the 19 cross-workspace `.ts` import errors (`TS5097`) either by exporting needed test helpers cleanly from a compiled workspace sub-path or configuring a separate `tsconfig.test.json` / workspace boundary.
- **Files Needing Modification:**
  - `apps/tally-connector/src/*.ts` (`api-client.ts`, `sync.ts`, `sync-v2.ts`, `tally-client.ts`, `tally-xml.ts`, `v2-xml.ts`, `mock-tally.ts`, test files) & `apps/tally-connector/package.json`
  - `apps/api/src/modules/orders/{approve-order,web-voucher-numbering}.test.ts`, `apps/api/src/modules/documents/documents.service.test.ts`, `apps/api/test/{phase1b-real-services,connector-crash-recovery,present-real-postgres,real-legacy-connector}.e2e-spec.ts`, `apps/api/tsconfig.json`
- **Regression Risks:** Replacing `any` and silent `catch {}` blocks in `apps/tally-connector` must be carefully tested against mock/real Tally XML shapes so behavior on malformed Tally fields does not unexpectedly throw.
- **Verification Commands:**
  - `pnpm turbo run lint typecheck`

#### 6C. Enable Real Test Coverage Reporting & Verify E2E DB Suites (`CPM-013`)
- **Verification Result:** Confirmed (`sonar.coverage.exclusions=**/*` disables SonarQube coverage; E2E DB suites unverified locally without running Postgres).
- **Recommended Solution:**
  1. Install `@vitest/coverage-v8` in workspace catalog (`pnpm-workspace.yaml`) & `apps/api` / `@cz/domain` / `@cz/admin`.
  2. Add LCOV generation scripts (`vitest run --coverage`, `flutter test --coverage`, `c8`/Node test LCOV for `apps/tally-connector`), run CI jobs uploading/exposing `coverage/lcov.info` artifacts before SonarScanner.
  3. Remove `sonar.coverage.exclusions=**/*` from `sonar-project.properties:L5` and configure `sonar.javascript.lcov.reportPaths` / `sonar.typescript.lcov.reportPaths` / `sonar.dart.lcov.reportPaths`.
  4. Run the full DB-backed E2E test suite against an ephemeral local Supabase instance (`supabase start` + `db:seed`) in verification.
- **Files Needing Modification:**
  - `sonar-project.properties`, `pnpm-workspace.yaml`, `.github/workflows/ci.yml`, `.github/workflows/ci-mobile.yml`, `apps/*/vitest.config.ts`, `package.json`
- **Regression Risks:** Enabling real coverage in SonarQube may cause Quality Gate failures if existing New Code coverage thresholds (`>= 80%`) are active on recent untested commits; add missing tests alongside removing the exclusion.
- **Verification Commands:**
  - `supabase start && pnpm --filter @cz/api db:seed && pnpm turbo run test`
  - `cd apps/mobile && flutter test --coverage`

---

## Stop & Approval Notice

Per Phase 2 instructions, all verification and remediation planning is complete and documented in `docs/CPM_CRITICAL_FINDINGS_VERIFICATION.md`. **No application source code, database schemas, existing tests, dependencies, CI configs, or SonarQube configs have been altered.** Awaiting explicit user approval before implementing any remediation step.
