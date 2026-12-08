# CPM – Ponytail Integration & Comprehensive Codebase Audit Report

**Repository:** Centuary Processing Mills (`cpm_application`)  
**Branch:** `audit/ponytail-integration` (branched from `dev` at commit `17f6bd8`)  
**Date:** 2026-12-02  
**Audit Method:** Ponytail (`ponytail-audit`) evidence-based, read-only codebase audit + targeted static and test verification  
**Assumed Load:** Multi-tenant B2B textile platform serving internal office staff (Admin, Finance, Sales, Packing), external field agents and B2B customers via Next.js + Flutter, plus 1+ Windows `tally-connector` daemons polling every 5–30 seconds against a serverless/pooled NestJS API (`max: 10` DB pool connections).

---

## 1. Executive Summary

Ponytail has been integrated into the CPM workspace on branch `audit/ponytail-integration` using Antigravity's native project-level rules and skills discovery mechanism (`AGENTS.md` + `.agents/skills/ponytail-{audit,review,debt}/SKILL.md`), with zero modifications to application source code, dependencies, database schemas, or Git history.

While the latest local SonarQube baseline (`v1.2.52`) reports **0 Bugs, 0 Vulnerabilities, 0 Code Smells, and 0 Security Hotspots** on the Quality Gate, our deep code audit and direct execution of the repository's own typecheckers, linters, and test suites uncovered **significant gaps that SonarQube did not catch**:

1. **P0 Security Vulnerability (`CPM-001`):** Any company-scoped V2 connector JWT can call `POST /v1/connector/tally/v2-token` (or any legacy connector route) to mint a 30-day JWT for—or read/mutate the outbox and vouchers of—**another company**.
2. **P0 Runtime Crash Bug (`CPM-002`):** `apps/tally-connector/src/verify-tally.ts` contains 4 undefined-symbol / missing-import errors (`openCompany`, `verifyRequiredLedgers`, `TallyV2Mapping`) that break `tsc --noEmit` yet pass `esbuild` bundling silently.
3. **P1 Concurrency & Integrity Risks (`CPM-003`, `CPM-004`, `CPM-005`):** Request numbers (`orders.number`) are allocated without PostgreSQL advisory locks in 4 places (risking `23505` unique-key failures under concurrent orders/sync), `TallyPushService.reportResult` updates `tally_outbox` and `orders` outside a transaction, and `OrderDetailScreen` silently fetches the latest `version` before mutations—defeating optimistic locking (`409 version_conflict`).
4. **Failing Checks & Unavailable Coverage (`CPM-006`, `CPM-013`):** Currently **3 test suites have failing cases** when executed (`tally-brake-confirm.test.ts` in API, `e2e-crash-recovery.test.ts` scenario `(f)` in `tally-connector`, and 2 golden UI tests in `apps/mobile`), `pnpm --filter @cz/api typecheck` fails with **275 TypeScript errors**, `pnpm --filter @cz/tally-connector lint` fails with **107 ESLint errors**, and SonarQube coverage is `Unavailable` because `sonar.coverage.exclusions=**/*` explicitly disables it.

---

## 2. CPM Architecture Observations

CPM is a pnpm + Turborepo TypeScript monorepo paired with a Dart/Flutter workspace (`pubspec.yaml`):

| Workspace | Stack & Role | Observations |
|---|---|---|
| `apps/api` | NestJS 12 on Fastify 5, Drizzle ORM, PostgreSQL (Supabase private `app` schema), `@aws-sdk/client-s3`, `jose`, `@node-rs/argon2` | Single DB-facing tier (`app_api` role with RLS). Runs locally on port `4100` and on Vercel via `apps/api/api/index.js` (`require(esm)` cache shim for `@nestjs/swagger`). |
| `apps/admin` | Next.js 16, React 19, TanStack Query 5, `@cz/ui` | Proxies API calls through `/api/*` rewrite (`next.config.ts`) using `HttpOnly` cookies (`__Host-cz_at`/`cz_at`) + `x-cz-client: admin` + `Origin` validation. `src/proxy.ts` validates JWTs server-side and refreshes expired access tokens before SSR. |
| `apps/mobile` | Flutter (`>=3.47.0`), Riverpod 3, Dio, Retrofit, Freezed, `go_router`, `flutter_secure_storage`, `printing` | Customer + Agent app. Consumes OpenAPI-generated client (`lib/core/api/generated`) and `packages/cz_ui`, with local Dart domain port (`lib/core/domain`). |
| `apps/tally-connector` | Node 24 TypeScript bundled via `esbuild` to `.cjs` | Runs beside TallyPrime (port `9000`) on client Windows PCs. Contains both legacy polling (`src/sync.ts`) and V2 outbox claim/result (`src/sync-v2.ts`) engines, plus CLI tools (`setup`, `check`, `export-samples`, `verify-tally`, `install`). |
| `packages/domain` | Shared TypeScript business rules | Ported from `design/prototype` with golden fixture parity (`golden.json`) verified in both TS and Dart (`apps/mobile/test/domain_parity_test.dart`). |
| `packages/contracts` | Zod schemas | Drives `nestjs-zod` validation/serialization, `apps/api/openapi.json`, and `swagger_parser` Dart client generation. |
| `packages/documents` | Pure HTML document generators | Builds A4 print-ready pads (order forms, invoices, proformas, packing slips, delivery notes, pricelists) with `esc()` escaping and strict `<meta http-equiv="Content-Security-Policy">` (`default-src 'none'`). |
| `packages/ui` & `packages/cz_ui` | Mirrored React & Flutter UI component libraries | Backed by `packages/design-tokens/tokens.json` and strict ESLint/stylelint/grep UI-boundary checks. |

**Architectural Strengths:**
- Clear DB isolation (`apps/api` is the sole database accessor; `anon`/`authenticated` Supabase roles are locked down).
- Strong parity testing for financial/GST calculations (`packages/domain` + `golden.json` + Dart parity).
- Transactional audit logging (`AuditService.record` writes `audit_log` on the caller's `tx`).
- Solid XSS/CSP defense in `packages/documents` and CSV formula-injection neutralization (`csvCell`) in CSV exports.

---

## 3. Ponytail Integration Details

### Existing AI Configuration Inspected (Phase 1)
Before integration, the repository contained **no** `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.agents/`, `.gemini/`, or `.github/copilot-instructions.md` files. Project guidelines live in `README.md`, `docs/architecture.md`, `docs/spec/`, and `VERIFY_ON_CLIENT_TALLY.md`.

### Compatibility & Integration Method (Phase 2 & 3)
Per the official Ponytail repository (`https://github.com/DietrichGebert/ponytail`, specifically `README.md`, `INSTALL.md`, and `docs/agent-portability.md`) and official Antigravity documentation (`https://antigravity.google/docs/rules.md`, `https://antigravity.google/docs/skills.md`, and the local `agy-customizations` skill):

1. **Always-On Workspace Rules (`AGENTS.md`):**
   - Both Ponytail (`docs/agent-portability.md`) and Antigravity (`rules.md`) specify placing `AGENTS.md` at the repository root as plain Markdown **without YAML frontmatter** for `always_on` workspace rules across Antigravity IDE / VS Code extension.
   - **Important compatibility pitfall avoided:** Ponytail's `.agents/rules/ponytail.md` omits YAML frontmatter. Per Antigravity's `rules.md`, any `.md` file inside `.agents/rules/` **without** a valid `trigger` YAML frontmatter is **silently discarded** by Antigravity. Using root `AGENTS.md` avoids this failure and eliminates rule duplication.
   - The Ponytail-repo-only trailing line (`(Yes, this file also applies to agents working on the ponytail repo itself...)`) was omitted.

2. **Project-Level Skills (`.agents/skills/`):**
   - Antigravity IDE/VS Code automatically discovers `.agents/skills/<name>/SKILL.md` (with `name` and `description` YAML frontmatter) and exposes them on demand and as slash commands.
   - Only relevant workflow skills were brought in:
     - `ponytail-audit`: Whole-repo quality audit (`/ponytail-audit`).
     - `ponytail-review`: Diff/branch/PR code review (`/ponytail-review`).
     - `ponytail-debt`: Harvests `shortcut:` deferral markers (`/ponytail-debt`).
   - **Intentionally omitted skills:**
     - `ponytail/SKILL.md` (duplicates `AGENTS.md` and documents `/ponytail band` and persistent `lite`/`full`/`ultra`/`off` flags that Antigravity IDE does not support).
     - `ponytail-gain/SKILL.md` (static external benchmark card from Ponytail's repo).
     - `ponytail-help/SKILL.md` (documents Claude Code `band`, Codex `$ponytail:`, and OpenCode commands).

3. **Integration Limitations:**
   - **Instruction-tier only (no lifecycle hooks):** Antigravity IDE in VS Code does not run Ponytail's Node.js Claude/Codex/Cursor lifecycle hooks (`hooks/ponytail-*.js`). Therefore, persistent `/ponytail lite|full|ultra|off` mode state across turns/sessions, Claude Code's statusline `band`, and automatic hook-based subagent injection are not active.
   - **No CLI switch required:** Works natively in Antigravity inside VS Code without switching to Gemini CLI or Codex.

---

## 4. Files Created or Updated During Integration

| File | Purpose | Size / Lines | Status |
|---|---|---|---|
| [AGENTS.md](file:///Users/srini/Desktop/cpm_application/AGENTS.md) | Ponytail compact always-on ruleset (plain Markdown, no frontmatter) | 2,623 bytes / 30 lines | Created |
| [.agents/skills/ponytail-audit/SKILL.md](file:///Users/srini/Desktop/cpm_application/.agents/skills/ponytail-audit/SKILL.md) | Official `/ponytail-audit` skill | 5,417 bytes / 103 lines | Created |
| [.agents/skills/ponytail-review/SKILL.md](file:///Users/srini/Desktop/cpm_application/.agents/skills/ponytail-review/SKILL.md) | Official `/ponytail-review` skill | 5,143 bytes / 101 lines | Created |
| [.agents/skills/ponytail-debt/SKILL.md](file:///Users/srini/Desktop/cpm_application/.agents/skills/ponytail-debt/SKILL.md) | Official `/ponytail-debt` skill | 1,769 bytes / 44 lines | Created |
| [docs/CPM_PONYTAIL_AUDIT_REPORT.md](file:///Users/srini/Desktop/cpm_application/docs/CPM_PONYTAIL_AUDIT_REPORT.md) | This comprehensive audit report | — | Created |

No existing files, source files, schemas, dependencies, or Git commits were altered.

---

## 5. Antigravity Compatibility Verification

Verified against [rules.md](https://antigravity.google/docs/rules.md), [skills.md](https://antigravity.google/docs/skills.md), and `agy-customizations`:

- **Discovery paths:** Root `AGENTS.md` and `.agents/skills/*/SKILL.md` sit in the exact workspace discovery locations for Antigravity IDE / VS Code.
- **Format compliance:** `AGENTS.md` contains no YAML frontmatter (required for `AGENTS.md`). Each `SKILL.md` starts with valid YAML frontmatter containing lowercase hyphenated `name` and concise `description`.
- **Size & budget compliance:**
  - `AGENTS.md` is `2,623` bytes (well below Antigravity's `24,000`-byte per-file ceiling and `20,000`-token aggregate rules budget).
  - Each `SKILL.md` is 44–103 lines and 1.7–5.4 KB (well below the `24,000`-byte preloaded body limit and 500-line recommendation).
- **Existing CPM rules preserved:** No existing rule files existed; `docs/architecture.md`, `README.md`, and `docs/spec/` remain completely untouched.

---

## 6. Critical Issues (P0)

### `CPM-001` — Cross-Tenant Privilege Escalation on Connector Endpoints (`Confirmed`)
- **Severity:** P0 – Critical (Security)
- **Location:** [connector.controller.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/connector.controller.ts#L53-L201), [connector-auth.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/connector-auth.service.ts#L21-L69), [tally.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L1026-L1051)
- **Evidence:** `ConnectorAuthService.verify()` authenticates either a company-scoped V2 JWT (`{ connectorId, companyId }`) or the global legacy key (`{ connectorId: 'legacy_connector' }`). While the 4 V2 endpoints at `L204-245` (`outbox/claim`, `outbox/result`, `master-cache`, `reconciliation`) enforce `conn.companyId`, `issueAutoV2Token` (`@Post('v2-token')`, `L193-201`) and all legacy routes (`L53-191`, including `runs`, `outbox/pick`, `outbox/ack`, `invoices`, `receipts`, `sales-orders`, `ledgers`, `present`) never inspect `@CurrentConnector()`.
- **Why it is a problem:** A single-company connector JWT issued for Company A can call `POST /v1/connector/tally/v2-token` with Company B's `companyId`, causing `TallyService.issueAutoV2Token` to rotate `tally-v2-auto`'s active token for Company B and hand a valid 30-day Company B JWT back to Company A (simultaneously DoS-ing Company B's legitimate auto-connector once its grace window expires). The same Company A token can also call `POST /runs`, `POST /outbox/pick`, `POST /outbox/ack`, and `POST /invoices` to read or corrupt Company B's sync state.
- **Recommended improvement:**
  - Restrict `POST /v1/connector/tally/v2-token` so only `conn.connectorId === 'legacy_connector'` (or `conn.companyId === body.companyId`) is accepted; reject mismatched scoped tokens with `403`.
  - In `ConnectorController` (`L53-191`), reject any call where `conn.companyId` is set and the target `body.companyId` or `ensureRun(runId)` / `pushRun(runId)` belongs to a different company.
- **Expected benefit:** Enforces strict tenant isolation across all connector endpoints and prevents cross-company token minting.
- **Potential regression risk:** Low. Legacy single-key connectors have `conn.companyId === undefined`, so they remain unaffected; scoped V2 connectors only legitimately act on their own `conn.companyId`.
- **How to test:** Add e2e cases in `apps/api/test/access.e2e-spec.ts` (or `connector-crash-recovery.e2e-spec.ts`) authenticating with Company A's scoped JWT and asserting `403` on `/v1/connector/tally/v2-token`, `/runs`, `/outbox/pick`, `/outbox/ack`, and `/invoices` targeting Company B.

### `CPM-002` — `verify-tally.ts` Contains Undefined Symbols Masked by `esbuild` (`Confirmed`)
- **Severity:** P0 – Critical (Reliability / Broken Tooling)
- **Location:** [verify-tally.ts](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/verify-tally.ts#L76-L357), [package.json](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/package.json#L6)
- **Evidence:** Running `pnpm --filter @cz/tally-connector typecheck` fails with 4 errors in `verify-tally.ts`:
  - `L76`: `Cannot find name 'TallyV2Mapping'` (not imported from `tally-mapping.ts`).
  - `L280` & `L357`: `Cannot find name 'openCompany'` (`openCompany` is local to `verifyCompanyReadiness` at `L208`, not in `runVerifyTally` scope).
  - `L294`: `Cannot find name 'verifyRequiredLedgers'` (function does not exist anywhere in `verify-tally.ts`).
  Because `apps/tally-connector/package.json` `build` runs `esbuild` directly without `tsc --noEmit`, the broken file compiles into `centuary-tally-connector.cjs`.
- **Why it is a problem:** Running `centuary-tally-connector verify-tally` against a client's Tally test company will crash at runtime with `ReferenceError: verifyRequiredLedgers is not defined` (or `openCompany is not defined`).
- **Recommended improvement:** Import `TallyV2Mapping`, pass `readinessCheck.companyName` for `openCompany`, restore or remove `verifyRequiredLedgers`, and run `tsc --noEmit` in CI/build before bundling.
- **Expected benefit:** Eliminates guaranteed runtime crashes in `verify-tally` and catches future type errors before bundling `centuary-tally-connector.cjs`.
- **Potential regression risk:** Very low (fixes broken code paths).
- **How to test:** Run `pnpm --filter @cz/tally-connector typecheck` and execute `verify-tally.test.ts` covering `runVerifyTally` end-to-end against `MockTallyServer`.

---

## 7. High-Priority Improvements (P1)

### `CPM-003` — Race Condition in Request `orders.number` Allocation (`Confirmed`)
- **Severity:** P1 – High (Concurrency / Data Integrity)
- **Location:** [orders.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/orders.service.ts#L434-L437) (`uploadOffline`), [orders.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/orders.service.ts#L1342-L1345) (`insert`), [tally-ingest.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L1416-L1420) (`createTallyBookOrder`), [tally-ingest.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L1779-L1780) (`salesOrder`), vs [order-numbers.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/order-numbers.ts#L6-L10) and [ordering.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/database/schema/ordering.ts#L115)
- **Evidence:** `nextOrderNumber` acquires `pg_advisory_xact_lock(hashtext(companyId))` before computing `max(order_number) + 1`. By contrast, all 4 `orders.number` insert paths run `select coalesce(max(number), 0) + 1 as n from app.orders where company_id = ${companyId}` without any lock, despite `orders_company_number_idx` enforcing `UNIQUE (company_id, number)`.
- **Why it is a problem:** Two concurrent order placements (`placeFromCart`, `placeDirect`, `uploadOffline`) or a placement racing with Tally invoice/sales-order ingestion in the same company read the same `max(number)` and collide on `orders_company_number_idx`, throwing an unhandled `500 Internal Server Error` (`23505` unique violation).
- **Recommended improvement:** Add `nextRequestNumber(tx, companyId)` in `order-numbers.ts` using `pg_advisory_xact_lock(hashtext(companyId || ':req'))` and replace all 4 inline queries.
- **Expected benefit:** Eliminates concurrency-induced 500s on order placement and removes 4x duplicated SQL.
- **Potential regression risk:** Low. A separate `:req` lock key prevents blocking order approvals (`nextOrderNumber`).
- **How to test:** Run two concurrent `Promise.all` `placeDirect` / `placeFromCart` calls for the same company in an e2e test and assert both succeed with distinct `REQ-` numbers.

### `CPM-004` — Non-Atomic Outbox Settlement Can Desynchronize `tally_outbox` and `orders` (`Confirmed`)
- **Severity:** P1 – High (Reliability / Data Consistency)
- **Location:** [tally-push.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L1137-L1270) (`syncOrderAfterOutbox`, `handleReportSynced`, `reportResult`)
- **Evidence:** `reportResult` reads `tallyOutbox` outside a transaction without `FOR UPDATE`. When `input.status === 'synced'`, `handleReportSynced` (`L1199-1214`) updates `tally_outbox` to `'synced'` first, then calls `syncOrderAfterOutbox` (`L1137-1189`) in separate queries. Any failure between the two leaves `tally_outbox.status = 'synced'` while `orders.syncStatus` / `orders.tallySoGuid` / `orders.tallySoNumber` stay stale; retries return early at `L1243` (`if (row.status === 'synced' && input.status === 'synced') return { ..., alreadySettled: true }`). Additionally, `L1149` checks `ne(tallyOutbox.status, 'synced')`, so legacy `'done'` rows prevent `orders.syncStatus` from ever becoming `'synced'`.
- **Why it is a problem:** Transient DB errors or Vercel function timeouts mid-settlement permanently strand an order in `syncStatus = 'pending'` despite being synced in Tally and marked `'synced'` in `tally_outbox`.
- **Recommended improvement:** Execute `reportResult` inside `this.db.transaction` locking the `tally_outbox` row with `.for('update')`, update `tally_outbox` and `orders` atomically, and check `notInArray(tallyOutbox.status, ['synced', 'done'])` for remaining work.
- **Expected benefit:** Atomic outbox-to-order state transitions and race-free lease checks under concurrent workers.
- **Potential regression risk:** Low; transaction duration is a few indexed updates.
- **How to test:** Unit test in `apps/api/src/modules/tally/` simulating failure during `orders` update and verifying `tally_outbox` rolls back to `pending`/`claimed` so the connector retry succeeds.

### `CPM-005` — Admin `useOrderActionRunner` Silently Defeats Optimistic Locking (`Confirmed`)
- **Severity:** P1 – High (Data Integrity / Business Logic)
- **Location:** [OrderDetailScreen.tsx](file:///Users/srini/Desktop/cpm_application/apps/admin/src/features/orders/OrderDetailScreen.tsx#L115-L128) vs [orders.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/orders.service.ts#L1564-L1572) & [docs/architecture.md](file:///Users/srini/Desktop/cpm_application/docs/architecture.md#L199)
- **Evidence:** `useOrderActionRunner` performs `const fresh = await api.get<OrderDetail>('/v1/orders/' + order.id); freshVersion = fresh.version;` and overwrites `input.body.version` before calling `command.mutateAsync`.
- **Why it is a problem:** If User A opens an order and User B edits its lines, prices, or status, User A's screen still displays stale totals/items. Clicking Approve/Reject/Hold silently fetches User B's `fresh.version` and overwrites/approves the unseen changes instead of returning `409 version_conflict` as designed. It also doubles HTTP round-trips for every order action.
- **Recommended improvement:** Delete the pre-mutation `api.get` call in `useOrderActionRunner` and send the `order.version` rendered on screen (`input.body.version ?? order.version`). The existing `catch` block (`L132`) already invalidates `['orders', 'detail', order.id]` and shows the conflict error toast.
- **Expected benefit:** Restores optimistic concurrency safety and cuts order-action latency in half.
- **Potential regression risk:** Staff with a genuinely stale tab will now see the intended "This order changed since you opened it. Reload to see the latest." message instead of silently overwriting.
- **How to test:** Vitest test or manual two-tab test: edit lines in Tab B, then click Approve in Tab A and verify `409` is returned and displayed.

### `CPM-006` — Existing Automated Tests & Typecheck/Lint Failures (`Confirmed`)
- **Severity:** P1 – High (Verification & Release Quality)
- **Locations & Observed Failures:**
  1. [tally-brake-confirm.test.ts:L108-L146](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-brake-confirm.test.ts#L108-L146): Fails with `invoicedRows.map is not a function` because [tally.service.ts:L459-L462](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally.service.ts#L459-L462) added a query on `invoices` without `.limit()`, breaking the test's mock chain.
  2. [e2e-crash-recovery.test.ts:L736-L737](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/e2e-crash-recovery.test.ts#L736-L737): Scenario `(f)` fails (`XML must contain web voucher number`) because [sync-v2.ts:L509](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/sync-v2.ts#L509) runs `readBackCreatedVoucher` (`lookupVoucher`) after `importXml`, overwriting `mockTally.getLastRequestBody()`.
  3. [golden_ui_test.dart:L28-L66](file:///Users/srini/Desktop/cpm_application/apps/mobile/test/golden_ui_test.dart#L28-L66): Fails on `Login screen - Customer role` and `Login screen - Agent role` (0.50% / ~1,430 px diff on phone; 0.18% on tablet).
  4. `pnpm --filter @cz/api typecheck`: Fails with **275 TypeScript errors across 15 files** (stale `AuthUser` mocks in `documents.service.test.ts`, `approve-order.test.ts`, `web-voucher-numbering.test.ts`, `phase1b-real-services.e2e-spec.ts`, etc., plus cross-package `../tally-connector/src/*.ts` imports lacking `allowImportingTsExtensions`).
  5. `pnpm --filter @cz/tally-connector lint`: Fails with **107 ESLint errors** (including `no-unused-expressions` in [api-client.ts:L320,L325](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/api-client.ts#L320-L325), `no-control-regex` in [tally-xml.ts:L14](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/tally-xml.ts#L14), and pervasive `@typescript-eslint/no-explicit-any`).
- **Why it is a problem:** Broken tests and ignored typecheck/lint failures mask real regressions (such as `CPM-002`) and cause local/CI verification to lose trustworthiness.
- **Recommended improvement:** Fix `tally-brake-confirm.test.ts` mock, assert on `mockTally.getRequestLog()` in `e2e-crash-recovery.test.ts:L736`, update/verify macOS vs Linux golden baselines, align `apps/api/tsconfig.json` & test fixtures, and resolve `apps/tally-connector` lint/type errors.
- **How to test:** Run `pnpm turbo run lint typecheck test` and `cd apps/mobile && flutter test` until all exit `0`.

### `CPM-007` — Type-Safety Bug in `ApiClient.renameCorruptPendingFile` & `sync.ts` (`Confirmed`)
- **Severity:** P1 – High (Reliability)
- **Location:** [api-client.ts](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/api-client.ts#L72-L97), [sync.ts](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/sync.ts#L451-L578)
- **Evidence:** `tsc --noEmit` flags `this.storagePath` (`string | undefined`) passed to `renameSync(this.storagePath, ...)` (`api-client.ts:L93`), `sync.ts:L451` passing `item | undefined`, and `sync.ts:L578` passing `string | null` to `createSingleMissingLedger`.
- **Recommended improvement:** Make `storagePath: string` non-optional on `ApiClient` (constructor always initializes it at `L86`), and add explicit null/undefined guards in `sync.ts:L451,L578`.
- **How to test:** `pnpm --filter @cz/tally-connector typecheck` and `pending-results.test.ts`.

### `CPM-008` — Process-Local Rate Limiting & Company-Access Cache on Vercel Serverless (`Potential Risk`)
- **Severity:** P1 – High (Security / Multi-Instance Consistency)
- **Location:** [app.setup.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/app.setup.ts#L14-L15), [company-access.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/company-access.service.ts#L14-L31), [api/index.js](file:///Users/srini/Desktop/cpm_application/apps/api/api/index.js)
- **Evidence:** `@fastify/rate-limit` uses default in-memory storage, and `CompanyAccessService` caches allowed company IDs in a process-local `Map` (`CACHE_MS = 15_000`) with `clear()` clearing only the local instance.
- **Why it is a problem:** On Vercel serverless (`apps/api/api/index.js`), multiple warm lambda instances do not share memory: `CompanyAccessService.clear()` on one instance leaves other warm instances serving revoked company access for up to 15s, and `@fastify/rate-limit` limits per-instance rather than globally. (Note: login credential brute-force is still backed by DB `loginEvents` in `AuthService.login`, mitigating password guessing.)
- **Recommended improvement:** Document the 15s propagation bound clearly or back rate-limiting / cache invalidation with shared Redis/DB if strict immediate revocation or global rate limiting is required on serverless.
- **How to test:** Verify warm-instance behavior or load-test rate-limit headers across concurrent requests.

---

## 8. Performance Optimization Opportunities

### `CPM-009` — Synchronous `UPDATE connectors` Write on Every V2 Connector Request (`Confirmed`)
- **Severity:** P2 – Medium
- **Location:** [connector-auth.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/connector-auth.service.ts#L63)
- **Evidence:** `verifyScopedJwt` runs `await this.db.update(connectors).set({ lastSeenAt: now }).where(eq(connectors.id, connector.id))` inside `AuthGuard.canActivate()` on every authenticated request.
- **Why it is a problem:** Every `outbox/claim`, `outbox/result`, `master-cache`, and `reconciliation` call incurs an extra sequential DB write round-trip before the route handler even starts.
- **Recommended improvement:** Only update `lastSeenAt` if `connector.lastSeenAt` is `null` or older than 60 seconds (or move it to `heartbeat` / `claimOutbox`).
- **Expected benefit:** Removes 1 DB write round-trip from every outbox result and sync batch request.
- **Potential regression risk:** `lastSeenAt` shown in admin (`listConnectors`) lags by up to 60s instead of per-request.
- **How to test:** Unit test `ConnectorAuthService.verify` checking `update` is skipped when `lastSeenAt` is < 60s old.

### `CPM-010` — N+1 Query Fan-Out Exceeding DB Pool (`max: 10`) in `TallyPushService` (`Confirmed`)
- **Severity:** P2 – Medium
- **Location:** [tally-push.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L128-L152) (`enqueueMissingSalesOrders`), [L931-L952](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L931-L952) (`claimOutbox`), [L986-L1105](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-push.service.ts#L986-L1105) (`buildV2OrderPayload`), [client.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/database/client.ts#L15)
- **Evidence:** `claimOutbox` claims up to `batchSize` (20) events and runs `Promise.all` invoking `buildV2OrderPayload` for each, issuing 2 sequential queries per event (40+ queries competing for a `max: 10` pool, and under Supavisor transaction pooler). `enqueueMissingSalesOrders` similarly fans out 4+ queries per order.
- **Why it is a problem:** Under a full batch of 20 orders, `claimOutbox` generates 40+ round-trips instead of 2 batch queries, queuing against the `max: 10` pool and risking `connectionTimeoutMillis` (10s) under load.
- **Recommended improvement:** Preload all `orders` (with `customers`, `agents`, `customerCompanies`) and all `orderItems` (with `products`) for `[...new Set(rows.map(r => r.orderId))]` in 2 `inArray` queries before mapping payloads.
- **Expected benefit:** Reduces `claimOutbox` DB queries from `2N + 2` (42 for batch=20) to constant `4` queries.
- **Potential regression risk:** Low if `cancel` vs non-`cancel` order payloads match existing shape; verify against `connector-crash-recovery.e2e-spec.ts`.
- **How to test:** Compare query count / `claimOutbox` timing with a 20-order batch in `connector-crash-recovery.e2e-spec.ts`.

### `CPM-011` — Unbounded Company-Wide Reads into Node.js Memory (`Confirmed`)
- **Severity:** P2 – Medium
- **Location:** [tally-ingest.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L124-L145) (`ordered`), [figures.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/figures/figures.service.ts#L175-L206) (`ledger`), [customers.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/customers/customers.service.ts#L146-L151) (`exportCsv`)
- **Evidence:**
  - `TallyIngestService.ordered()` reads **every order** in `app.orders` for `companyId` on every `sales-orders` batch of >= 2 vouchers just to prioritize party-matching vouchers.
  - `FiguresService.ledger()` loads all non-app `invoices` and all `payments` for the company into JS arrays (`DashboardService.get`, `CustomersService.exportCsv`), iterating them in Node.js instead of computing SQL aggregates.
- **Why it is a problem:** Memory footprint and query payload grow linearly with multi-year order/invoice history; on Vercel serverless functions this risks slow responses and memory pressure as historical books accumulate.
- **Recommended improvement:** In `ordered()`, extract the parsed voucher numbers first and add `inArray(orders.orderNumber, nums)` / `inArray(orders.number, nums)`. In `FiguresService`, compute `salesSummary` and `agentSales` via SQL `SUM`/`GROUP BY` when full per-invoice receipt arrays aren't needed.
- **Expected benefit:** Bounds `sales-orders` ingest sorting to batch size instead of full company history; cuts memory and bandwidth on dashboard/CSV exports.
- **Potential regression risk:** Moderate in `FiguresService` (fiscal-year IST boundary logic and `avgPaymentDays` must remain exact); cover with unit/e2e comparisons against existing `dashboard-reports.e2e-spec.ts`.

### `CPM-012` — Correlated Per-Row Subqueries (Including Double `jsonb_array_elements`) in List Queries (`Confirmed`)
- **Severity:** P2 – Medium
- **Location:** [orders.repository.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/orders/orders.repository.ts#L15-L18) (`itemCount`, `packedMetres`, `orderedMetres`), [customers.service.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/customers/customers.service.ts#L54-L56) (`transportName`)
- **Evidence:** Every `OrdersRepository.page` / `myPage` query executes 3 correlated subqueries per row, including `packedMetres` unnesting `jsonb_array_elements(s.qualities)` and `jsonb_array_elements(q->'pieces')` across every non-cancelled packing slip of each order. Every `CustomersService.list` / `exportCsv` executes a correlated `SELECT o.transport ... LIMIT 1` per customer.
- **Recommended improvement:** Fetch the paged `orderIds` / `customerIds` first and aggregate `orderItems`, `packingSlips`, and latest non-empty `transport` in batched grouped queries (or `DISTINCT ON`).
- **Expected benefit:** Eliminates nested per-row JSONB scans on `GET /v1/orders` and `GET /v1/customers`.
- **Potential regression risk:** Low; verify identical values on `order-flow.e2e-spec.ts`.

---

## 9. Security and Reliability Findings

In addition to `CPM-001` (P0 cross-tenant connector escalation), `CPM-003`/`CPM-004`/`CPM-005`/`CPM-007`/`CPM-008` (P1):

### `CPM-014` — Cookie Mutation Origin Check Skipped When `Origin` Header Is Absent (`Potential Risk`)
- **Severity:** P2 – Medium
- **Location:** [auth.guard.ts](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/auth/auth.guard.ts#L59-L63)
- **Evidence:** `assertAdminOrigin` enforces `request.headers['x-cz-client'] !== 'admin' || (origin && origin !== this.adminOrigin)`.
- **Why it is a problem:** If a request omits `Origin` completely (`origin === undefined`), `(origin && ...)` evaluates falsy and passes. While modern browsers attach `Origin` on cross-origin `POST`/`PUT`/`DELETE` and `x-cz-client: admin` blocks simple HTML `<form>` CSRF, explicitly requiring `origin === this.adminOrigin` (or `referer` fallback when `Origin` is stripped by a proxy) provides defense-in-depth.
- **Recommended improvement:** Reject cookie mutations when neither `Origin` nor `Referer` matches `this.adminOrigin` (verifying `apps/admin/src/proxy.ts` and Next.js `/api/*` rewrite always forward `Origin`).
- **How to test:** `apps/api/test/access.e2e-spec.ts` cookie CSRF tests with missing vs mismatched `Origin`.

### Validated Security Controls (Non-Issues / False Positives Ruled Out in Phase 6)
- **CSV Formula Injection:** Checked `CustomersService.exportCsv` (`customers.service.ts:L638-641`) and `ReportsService.exportCsv` (`reports.service.ts:L940-943`) — both neutralize leading `= + - @ \t \r` characters with `'`.
- **HTML XSS in `packages/documents`:** Checked all document builders (`invoice.ts`, `delivery-note.ts`, `packing-slip.ts`, `order-form.ts`, `proforma.ts`, `pricelist.ts`, `pad.ts`) — all user/Tally strings pass through `esc()` and `pad.ts:L45` injects `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">`.
- **`x-cz-session` Header Spoofing in Next.js Admin:** Checked `apps/admin/src/proxy.ts:L78` — explicitly deletes incoming `x-cz-session` before setting the verified session header.
- **Connector Secret Logging:** Checked `apps/tally-connector/src/secret-logging-audit.test.ts` (7/7 tests passed) — token strings are not leaked in logs or error messages.
- **Android Debug Cleartext Traffic:** `apps/mobile/android/app/src/debug/AndroidManifest.xml` enables `usesCleartextTraffic="true"` for debug builds only (matching SonarQube's explicit ignore rule in `sonar-project.properties:L7-8`).

---

## 10. Testing and Coverage Gaps

### Observed Test & Check Execution Results (Run During Audit, 2026-12-02)

| Suite / Command | Observed Result | Details |
|---|---|---|
| `pnpm --filter @cz/domain test` | **PASS** (5 files, 68/68) | `format`, `order-approval`, `money`, `tally-xml`, `parity` |
| `pnpm --filter @cz/admin test` | **PASS** (8 files, 22/22) | Utility/state/draft unit tests; no React component rendering tests |
| `pnpm --filter @cz/tally-connector test` | **FAIL** (1 failure) | `src/e2e-crash-recovery.test.ts:737` Scenario `(f)` failed |
| `cd apps/api && npx vitest run src/` | **FAIL** (14/15 files, 84 pass, 1 fail) | `src/modules/tally/tally-brake-confirm.test.ts:145` failed |
| `apps/api/test/*.e2e-spec.ts` (8 files) | **Not run** | Requires live local Supabase Postgres + Storage stack |
| `cd packages/cz_ui && flutter test` | **PASS** (13/13) | Widget & formatting checks |
| `cd apps/mobile && flutter test` | **FAIL** (88 pass, 2 fail) | `test/golden_ui_test.dart`: Login customer & agent goldens failed |
| `flutter analyze` | **PASS** (0 issues) | Across Dart workspace |
| `pnpm --filter @cz/{domain,contracts,documents,ui,admin} lint` | **PASS** | ESLint + stylelint clean |
| `pnpm --filter @cz/tally-connector lint` | **FAIL** (107 errors) | `no-unused-expressions`, `no-control-regex`, `no-explicit-any`, etc. |
| `pnpm --filter @cz/{domain,contracts,documents,ui} typecheck` | **PASS** | Clean |
| `pnpm --filter @cz/api typecheck` | **FAIL** (275 errors / 15 files) | Test fixture drift + cross-workspace `.ts` imports |
| `pnpm --filter @cz/tally-connector typecheck` | **FAIL** (17 errors / 7 files) | Includes 4 crash bugs in `verify-tally.ts` |

### `CPM-013` — Coverage & Test Isolation Gaps (`Confirmed`)
- **Severity:** P2 – Medium
- **Location:** [sonar-project.properties:L5](file:///Users/srini/Desktop/cpm_application/sonar-project.properties#L5), [.github/workflows/ci.yml](file:///Users/srini/Desktop/cpm_application/.github/workflows/ci.yml), `apps/api/src/modules/*`, `apps/admin/src/features/*`
- **Evidence:**
  1. **18 of 22 `apps/api/src/modules/*` modules have 0 unit tests** (`account`, `agents`, `auth`, `carts`, `catalog`, `companies`, `customers`, `dashboard`, `devices`, `figures`, `health`, `invoices`, `notifications`, `offers`, `packing`, `reports`, `requests`, `settings`, `staff` — only `documents`, `orders`, `tally` have unit tests).
  2. `apps/admin` has 8 small helper unit tests (22 tests) and **zero React screen/dialog tests** for complex interactive screens (`OrderDetailScreen.tsx`, `PackingSlipEditor.tsx`, `TallyScreen.tsx`).
  3. Coverage tooling (`@vitest/coverage-v8`) is not installed, CI does not run `--coverage`, and `sonar.coverage.exclusions=**/*` suppresses SonarQube coverage calculation altogether.
- **Recommended improvement:** Install `@vitest/coverage-v8` in devDependencies, emit LCOV reports in CI, replace `sonar.coverage.exclusions=**/*` with exclusions only for generated/test files, and add unit tests for `AuthService`, `FiguresService`, `InvoicesService`, and `TallyPushService.reportResult`.

---

## 11. Unnecessary Complexity and Technical Debt

### `CPM-015` — Duplication, Oversized Modules, and Dual Sync Engines (`Confirmed`)
- **Severity:** P2 – Medium (Maintainability)
- **Evidence:**
  1. **Duplicated helpers:**
     - `csvCell()` is duplicated verbatim in [customers.service.ts:L638-641](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/customers/customers.service.ts#L638-L641) and [reports.service.ts:L940-943](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/reports/reports.service.ts#L940-L943).
     - Delivery-note line/terms building is duplicated between [PackingSlipEditor.tsx:L125-154](file:///Users/srini/Desktop/cpm_application/apps/admin/src/features/packing/PackingSlipEditor.tsx#L125-L154) and [documents.service.ts:L167-187](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/documents/documents.service.ts#L167-L187).
     - Duplicate logging (`console.*` + `Logger`) in [problem.filter.ts:L40,67](file:///Users/srini/Desktop/cpm_application/apps/api/src/common/errors/problem.filter.ts#L40-L68) and [tally-ingest.service.ts:L102-109](file:///Users/srini/Desktop/cpm_application/apps/api/src/modules/tally/tally-ingest.service.ts#L102-L109).
  2. **Duplicate 206 KB bundled deliverable in Git:** `apps/admin/public/centuary-tally-connector.cjs` and `apps/tally-connector/deliverable/centuary-tally-connector.cjs` are byte-identical (`diff -q` returned 0).
  3. **Oversized files (>1,000 lines):** `tally-ingest.service.ts` (2,228), `orders.service.ts` (1,648), `tally-client.ts` (1,450), `tally-push.service.ts` (1,335), `OrderDetailScreen.tsx` (1,323), `tally.service.ts` (1,126), `reports.service.ts` (1,026), `tally-masters.service.ts` (1,001).
  4. **Dual V1 + V2 sync engines:** `apps/tally-connector` maintains both legacy `sync.ts` (761 lines) and `sync-v2.ts` (775 lines), with `tally-push.service.ts` branching on `offlineSyncV2` across `pick()`, `claimOutbox()`, and `heartbeat()`.
- **Recommended improvement (lean, zero behavior change):** Consolidate `csvCell` into `@cz/domain` (or a shared API util), extract `buildDeliveryNoteData` into `@cz/domain` if shared by admin & API, remove duplicate `console.*` calls in `ProblemFilter`/`diag`, and split `tally-ingest.service.ts` by voucher domain (`sales-orders`, `delivery-notes`, `invoices`, `receipts`) only when modifying those flows.

### `CPM-016` — Minor Technical Debt & Potential Config Fallback (`Optional / P3`)
- **Severity:** P3 – Low
- **Locations:**
  - [OrderDetailScreen.tsx:L143-144](file:///Users/srini/Desktop/cpm_application/apps/admin/src/features/orders/OrderDetailScreen.tsx#L143-L144) & [PackingSlipEditor.tsx:L49](file:///Users/srini/Desktop/cpm_application/apps/admin/src/features/packing/PackingSlipEditor.tsx#L49): Hardcoded `ALLOW_APP_INVOICE_ACTIONS = false` and `ALLOW_APP_SLIP_ACTIONS = false` flags keeping unreachable JSX branches compiled.
  - [proxy.ts:L16](file:///Users/srini/Desktop/cpm_application/apps/admin/src/proxy.ts#L16): Uses `${process.env.API_URL}/v1/auth/web/refresh` without the `?? 'http://localhost:4100'` fallback present in [next.config.ts:L3](file:///Users/srini/Desktop/cpm_application/apps/admin/next.config.ts#L3).
  - [sync-v2.ts:L115-L116](file:///Users/srini/Desktop/cpm_application/apps/tally-connector/src/sync-v2.ts#L115-L116): `resolvedVoucherTypeCache` persists for the daemon's lifetime, so creating `'App Sales Order'` in Tally requires restarting the connector to stop falling back to `'Sales Order'`.
  - **Ponytail `shortcut:` markers:** `git grep` found **0** `shortcut:`/`ponytail:` markers and **0** `TODO`/`FIXME`/`HACK`/`XXX` comments across `apps/`, `packages/`, and `scripts/`.

---

## 12. SonarQube Baseline Comparison

| Metric | Existing SonarQube Baseline | Audit Reality & Root Cause Analysis |
|---|---|---|
| **Quality Gate** | Passed (2 New Code conditions) | New-code gate passed after commits `9d52fc2` & `17f6bd8` resolved 78 previously open SonarQube issues (`audit/sonarqube-issues.csv` held 597 historical entries). |
| **Bugs** | 0 | Static rules missed **P0 runtime crash bugs** in `verify-tally.ts` (`CPM-002`), **3 failing tests** (`CPM-006`), **4 unlocked request-number race conditions** (`CPM-003`), and **non-atomic outbox settlement** (`CPM-004`). |
| **Vulnerabilities** | 0 | Static taint rules missed **P0 cross-tenant connector token minting & route authorization bypass** (`CPM-001`) and **per-instance serverless cache/rate-limit gaps** (`CPM-008`). |
| **Code Smells** | 0 | Recent commits (`9d52fc2`, `17f6bd8`) resolved lint/complexity smells (e.g., replacing `for..await` loops with `.reduce()` promise chains), yet 8 core files remain 1,001–2,228 lines (`CPM-015`), `apps/tally-connector` has **107 ESLint errors**, and `apps/api` has **275 `tsc` errors** (`CPM-006`). |
| **Security Hotspots** | 0 | `sonar.issue.ignore.multicriteria` ignores `xml:S5332` (`AndroidManifest.xml` debug cleartext) and `typescript:S7785`. |
| **Duplicated Lines** | 2.0% | `sonar.cpd.exclusions` excludes `centuary-tally-connector.cjs` and `tokens.gen.ts`. Real semantic duplication exists in `csvCell`, delivery-note mapping, and `nextRequestNumber`. |
| **Lines of Code** | 70,829 | Consistent with large NestJS + Next.js + Flutter + Connector monorepo (`apps/` + `packages/`). |
| **Coverage** | **Unavailable** | **Root cause confirmed:** [sonar-project.properties:L5](file:///Users/srini/Desktop/cpm_application/sonar-project.properties#L5) sets `sonar.coverage.exclusions=**/*`, excluding 100% of files; no `lcov.reportPaths` is configured and CI does not generate coverage reports. |

---

## 13. Recommended Implementation Priority

1. **Immediate (P0 — before any production/client deployment):**
   - `CPM-001`: Enforce `@CurrentConnector()` company scoping on `POST /v1/connector/tally/v2-token` and all legacy `ConnectorController` routes.
   - `CPM-002`: Fix undefined symbols in `apps/tally-connector/src/verify-tally.ts` and gate `build` on `tsc --noEmit`.
2. **Short-Term (P1 — reliability & CI integrity):**
   - `CPM-003`: Add `nextRequestNumber(tx, companyId)` with `pg_advisory_xact_lock` across all 4 `orders.number` insert sites.
   - `CPM-004`: Wrap `TallyPushService.reportResult` in a transaction with `.for('update')` and include `'done'` in settled status checks.
   - `CPM-005`: Remove the pre-mutation `api.get` version override in `OrderDetailScreen.tsx` so `409 version_conflict` works as designed.
   - `CPM-006` & `CPM-007`: Fix the 3 failing tests (`tally-brake-confirm.test.ts`, `e2e-crash-recovery.test.ts`, `golden_ui_test.dart`), `ApiClient.renameCorruptPendingFile` / `sync.ts` types, `apps/api` `tsc` errors, and `apps/tally-connector` ESLint errors.
3. **Medium-Term (P2 — performance, observability, debt):**
   - `CPM-009` & `CPM-010`: Throttle `lastSeenAt` writes in `ConnectorAuthService` and batch-load orders/items in `TallyPushService.claimOutbox`.
   - `CPM-011` & `CPM-012`: Scope `TallyIngestService.ordered()` to batch order numbers; replace correlated per-row JSONB/transport subqueries and full-ledger loads with SQL aggregations.
   - `CPM-013`: Enable Vitest/Flutter LCOV generation and remove `sonar.coverage.exclusions=**/*` to make SonarQube coverage real.
   - `CPM-014` & `CPM-015`: Tighten `assertAdminOrigin` missing-`Origin` handling; consolidate `csvCell`, delivery-note mapping, and duplicate logging.
4. **Optional Cleanup (P3):**
   - `CPM-016`: Remove dead `ALLOW_APP_*` UI toggles or document them, align `proxy.ts` `API_URL` fallback, and add TTL to `resolvedVoucherTypeCache`.

---

## 14. Risks and Potential Regressions

- **Optimistic locking fix (`CPM-005`):** Staff keeping an order tab open while another user edits it will start seeing `409 version_conflict` errors (intended safety behavior) and will need to reload before re-approving.
- **Connector route scoping (`CPM-001`):** Any multi-company legacy connector must authenticate with the legacy connector key (not a single-company V2 JWT) when calling `/v1/connector/tally/v2-token` or legacy endpoints.
- **`FiguresService` SQL aggregation (`CPM-011`):** Must preserve exact `jsRound` / IST financial-year boundaries and `latePaymentCount` semantics checked by `packages/domain/test/parity.test.ts` and `apps/api/test/dashboard-reports.e2e-spec.ts`.
- **Golden test updates (`CPM-006`):** `apps/mobile/test/golden_ui_test.dart` pixel diffs (0.50% / 0.18%) may reflect macOS vs Ubuntu CI font rasterization (`ci-mobile.yml` runs `ubuntu-latest`); verify in CI before regenerating goldens on macOS.

---

## 15. Areas Not Inspected or Not Verified

- **DB-backed E2E suites (`apps/api/test/*.e2e-spec.ts` — 8 files):** Not executed because local Supabase Postgres/Storage was not started during this read-only audit.
- **Admin Next.js `typecheck` & production `build` (`next typegen`, `next build`, `nest build`):** Skipped to avoid mutating build/typegen directories (`.next/`, `dist/`).
- **Supabase SQL migrations (`supabase/migrations/*`, 50+ files) & `apps/api/src/database/seed.ts`:** Not audited line-by-line; schema indexes and RLS architecture were verified via `apps/api/src/database/schema/ordering.ts` and `docs/architecture.md`.
- **All Flutter feature screens (`apps/mobile/lib/features/*`):** Spot-checked core API/auth/session layers (`auth_interceptor.dart`, `session.dart`, `api.dart`, `AndroidManifest.xml`, `pubspec.yaml`) and ran `flutter analyze` + `flutter test`; individual mobile feature screens and `apps/admin/src/features/*` dialogs were not read line-by-line.
- **Local SonarQube server (`http://localhost:9000`):** Not queried over HTTP; baseline figures were taken from the prompt and cross-checked against `sonar-project.properties`, `.scannerwork/report-task.txt`, `audit/sonarqube-issues.csv`, and commits `9d52fc2`/`17f6bd8`.
