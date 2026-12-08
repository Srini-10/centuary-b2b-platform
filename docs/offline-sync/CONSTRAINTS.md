# Offline Sync & Tally Connector Architecture Constraints

## 1. Hard Constraints (Non-Negotiable)

1. **Client PC Outbound HTTPS Only:**
   - The connector runs on the client PC inside the client's local network where Tally is running.
   - It makes outbound HTTPS requests exclusively to the central CPM API.
   - Tally's HTTP/XML port (default 9000) is NEVER exposed to the internet or public network.

2. **Scoped Authentication:**
   - The connector authenticates exclusively using a company-scoped connector bearer token (`app.connectors`).
   - The connector NEVER holds a Supabase service-role key, database connection string, or user login token.
   - The legacy static connector key (`tallySettings.connectorKey`) is strictly isolated to flag-OFF companies on legacy endpoints. It is rejected with 401 on all `/v1/connector/tally/...` v2 endpoints.

3. **Legacy Connector Parity:**
   - Existing companies with `offline_sync_v2 = false` use the legacy connector synchronization (`/tally/pick`, `/tally/ack`, `/tally/error`).
   - The legacy flow and data structures remain 100% intact and operational.
   - Companies with `offline_sync_v2 = true` use the v2 outbox claim flow (`/v1/connector/tally/outbox/claim`).

4. **Single Source of Truth for Numbering:**
   - Voucher Type in Tally is dedicated: `"App Sales Order"` with **Manual Numbering** and **Prevent Duplicates = Yes**.
   - The CPM application owns voucher number generation (`APP/YY-YY/CODE-COUNTER`).
   - No global unique constraint on voucher number; uniqueness is strictly per-company: `UNIQUE (company_id, voucher_no)` and `UNIQUE (device_id, fy, counter)`.

5. **No Auto-Creation of Masters & Strict Ledger Naming:**
   - The connector and backend NEVER auto-create ledger masters, stock items, units, or taxes.
   - Orders referencing unknown parties, unmapped items, or missing ledgers transition to `needs_review` with an explicit error code (`LEDGER_MISSING`, `ITEM_MISSING`).
   - The platform never falls back to arbitrary default ledger names. All ledgers must be explicitly configured in `company.tally_ledgers`.

6. **Uncertain Tally Behaviors Isolated:**
   - Any Tally Prime behavior where client configuration may diverge (e.g. action verbs, voucher alteration matching, cancellation tags, error strings) must be isolated in `config/tally-mapping.ts`.
   - Every uncertain behavior must be documented with verification steps in the `VERIFY ON CLIENT TALLY` checklist.

7. **Environment Safety:**
   - No remote database writes during local testing or development. Staging is strictly read-only.
   - Never print secrets, keys, hashes, or `.env` file contents.

8. **Compatibility Index Blocker (`tally_outbox_pending_status_idx`):**
   - The index `tally_outbox_pending_status_idx ON app.tally_outbox (company_id, kind, ref_id) WHERE (status = 'pending')` exists as a compatibility shim so that the deployed `origin/main` API on Vercel can approve orders without throwing 42P10 `ON CONFLICT` errors.
   - **CRITICAL BLOCKER:** This index MUST be dropped before `offline_sync_v2` is enabled for ANY company.
   - **Reason:** In v2, an order may have multiple pending events in `app.tally_outbox` (e.g. event_seq 1 'create', event_seq 2 'alter'). Because `tally_outbox_pending_status_idx` indexes `(company_id, kind, ref_id) WHERE status = 'pending'` without `order_id IS NULL`, event_seq 2 will trigger a unique constraint violation (`23505`) and crash order operations.
   - **Action:** Drop command before flipping any company flag to v2:
     `DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;`

---

## 2. Status Checklist

- [x] **Phase 1: Backend Foundation & Schema**
  - [x] In-place upgrade of `app.tally_outbox` (event_seq, event_type, leases, error codes).
  - [x] Per-company voucher uniqueness and per-FY device counters.
  - [x] Scoped NestJS connector endpoints under `/v1/connector/tally/...`.
  - [x] Clock skew validation at upload time with `server_received_at` / `corrected_created_at`.
  - [x] Connector token registration, issuance, rotation grace period, and revocation.
  - [x] Admin audit logging for order reviews and flag flips.
  - [x] Mutual exclusivity of legacy pick vs claim_outbox by `offline_sync_v2` flag.
  - [x] Double-entry tax calculation (intra-state CGST+SGST, inter-state IGST) with zero-sum ledger balance.
  - [x] Full index parity verified on fresh local DB and staging.
- [x] **Phase 3: Connector v2 (`apps/tally-connector`)**
  - [x] **B1. Readiness check before every batch** (tiny XML ping, 10s timeout, expected company verification, error rejection).
  - [x] **B2. Claim & Push Loop** (sequential `event_seq` processing per order, lease management, 409 drop/re-claim).
  - [x] **B3. App Sales Order XML Builders** (create, alter, cancel with manual voucher number, `tally_guid`, XML escaping).
  - [x] **B4. Result Handling & Targeted Conflict Lookup** (targeted single-voucher lookup on duplicate number or connection drops).
  - [x] **B5. Master Data Cache Sync & Validation** (pre-flight ledger/item validation, `POST /v1/connector/tally/master-cache`).
  - [x] **B6. Nightly Reconciliation** (`POST /v1/connector/tally/reconciliation`, amount mismatch, missing in tally / app).
  - [x] **B7. Pre-flight Verification CLI (`verify-tally`)** (safety guards, read-only and `--write` modes, report generation).
  - [x] **B8. Windows Service Packaging & Resilient Lifecycle** (install/start/stop/uninstall scripts, 10MB rolling logs, lockfile per company, SIGINT/SIGTERM graceful shutdown, token expiry warning).
  - [x] **B9. Client IT Install Guide & Deliverable Folder** (`apps/tally-connector/deliverable/`, `docs/offline-sync/INSTALL_GUIDE.md`, sample configs).
  - [x] **B10. End-to-End Child Process Crash-Recovery Test** (spawn bundled connector child process, kill mid-batch, restart, zero duplicates and zero lost orders).
