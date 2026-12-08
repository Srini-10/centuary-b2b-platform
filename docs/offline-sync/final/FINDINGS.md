# Offline Sync V2 & Crash Recovery: Self-Review Findings

This document provides a comprehensive audit of the production code across `apps/tally-connector/src` and `apps/api/src` on branch `offline-sync-work` against `origin/main`.

---

## (a) `process.env` Reads in Production Code

All environment variable reads in `apps/tally-connector/src` were audited for fallback safety and production behavior:

1. `apps/tally-connector/src/config.ts:6`: `process.env.CZ_CONNECTOR_HOME`
   - **Behavior**: Overrides the base installation folder if set; otherwise falls back to the directory containing the running executable/script (`dirname(isSea() ? process.execPath : (process.argv[1] ?? process.cwd()))`).
2. `apps/tally-connector/src/config.ts:24`: `process.env.CZ_CONNECTOR_DATA_DIR || process.env.CZ_CONNECTOR_HOME`
   - **Behavior**: Checked during `resolveDataDir(config)` to locate persistent state (such as `pending-results.json`). Falls back to Windows standard `%ProgramData%\Centuary` or `home`.
3. `apps/tally-connector/src/config.ts:30, 54`: `process.env.ProgramData || process.env.ALLUSERSPROFILE || String.raw\`C:\ProgramData\``
   - **Behavior**: Locates Windows machine-wide persistent app data directory on Windows (`win32`) for data directory resolution and fallback configuration lookup.
4. `apps/tally-connector/src/config.ts:56`: `process.env.LOCALAPPDATA`
   - **Behavior**: Locates `%LOCALAPPDATA%\Centuary\connector.json` as an optional fallback config location on Windows.
5. `apps/tally-connector/src/config.ts:58`: `process.env.APPDATA`
   - **Behavior**: Locates `%APPDATA%\Centuary\connector.json` as an optional fallback config location on Windows.
6. `apps/tally-connector/src/config.ts:131`: `process.env.CONNECTOR_CONFIG`
   - **Behavior**: Specifies an explicit configuration file path if `--config` CLI option is omitted.
7. `apps/tally-connector/src/config.ts:164`: `process.env.CZ_API_URL`
   - **Behavior**: Overrides `config.apiUrl` if specified in environment.
8. `apps/tally-connector/src/config.ts:165`: `process.env.CZ_CONNECTOR_KEY`
   - **Behavior**: Overrides `config.key` (bearer authentication token) if specified in environment.
9. `apps/tally-connector/src/config.ts:166`: `process.env.TALLY_URL`
   - **Behavior**: Overrides `config.tallyUrl` if specified in environment.
10. `apps/tally-connector/src/main.ts:42`: `process.env.SystemRoot || process.env.windir || 'C:\\Windows'`
    - **Behavior**: Used in `runSchtasks` to locate Windows `System32\schtasks.exe` safely and construct an isolated `PATH` without shell injection risks.
11. `apps/tally-connector/src/tally-xml.ts:17` & `apps/tally-connector/src/v2-xml.ts:7`: `process.env.TALLY_EDU_MODE === 'true'`
    - **Behavior**: When set to `'true'`, restricts date output to educational mode valid dates (1st, 2nd, or last day of month) for development and testing against free Tally Prime Educational mode.

---

## (b) Verification of Zero Test-Only Hooks in Shipped Bundle

- Executed audit command:
  ```bash
  grep -rn "CRASH\|KILL_AFTER\|TEST_HOOK\|x-connector-pid" apps/tally-connector/src apps/api/src | grep -v "\.test\.ts"
  ```
- **Result**: Exactly 0 matches found (`docs/offline-sync/final/01-hooks.txt` is empty).
- **Verification**: No test simulation branches, crash-inducing environment flags, test headers (e.g. `x-connector-pid`), or debug backdoors exist in production application code.

---

## (c) Legacy Mode Selection, Default Proof, and Shared Functions Diff

1. **Default Mode Proof**:
   - `apps/tally-connector/src/config.ts:105`:
     ```typescript
     export const DEFAULTS: ConnectorConfig = {
       ...
       mode: 'legacy',
     };
     ```
   - In `apps/tally-connector/src/config.ts:153-157`, `loadConfig` merges saved config on top of `DEFAULTS`. If `connector.json` does not specify `mode`, `cfg.mode` evaluates to `'legacy'`.
   - Verified by unit tests in `apps/tally-connector/src/config.test.ts`:
     - `DEFAULTS has mode set to legacy` (Pass)
     - `with no mode set in config file, loadConfig returns mode: "legacy"` (Pass)
     - `with mode explicitly set to v2, loadConfig returns mode: "v2"` (Pass)
   - In `apps/tally-connector/src/main.ts:536, 549`:
     ```typescript
     if (cfg.mode === 'v2') return runV2(configPath);
     return cfg.key ? run() : done(await setup());
     ```
     Unconfigured or legacy installations continue running the original legacy `run()` sync loop unmodified.
2. **Shared Functions Diff**:
   - `apps/tally-connector/src/tally-client.ts`:
     - Added standard XML declaration `<?xml version="1.0" encoding="utf-8"?>` to `envelope()` (line 185).
     - Added `checkReadiness(expectedCompany, timeoutMs)` (lines 213-270).
     - Added `lookupVoucher(voucherType, voucherNo)` (lines 321-341).
     - Added `importXml(xml)` (lines 344-372).
     - All legacy methods (`post`, `send`, `companiesDetailed`, `vouchersIn`, `toInvoice`, `toLedger`, etc.) remain intact and backward-compatible.
   - `apps/tally-connector/src/tally-xml.ts`:
     - Updated `esc()` (lines 7-15) to safely handle `null`/`undefined` and escape non-ASCII Unicode characters into numeric entities (`&#...;`) to avoid encoding corruption in Tally Prime.
     - Added `<?xml version="1.0" encoding="utf-8"?>` declaration to `importEnvelope()` (line 36).
     - All existing legacy XML generators (`ledgerXml`, `salesOrderXml`, `stockItemXml`, etc.) remain unchanged.

---

## (d) `pending-results.json` Location Resolution, Atomic Write, and Startup Recovery

1. **Location Resolution**:
   - Implemented in `apps/tally-connector/src/config.ts:19-48` via `resolveDataDir(config)`:
     - Priority 1: Explicit `config.dataDir` in `connector.json`.
     - Priority 2: `process.env.CZ_CONNECTOR_DATA_DIR` or `process.env.CZ_CONNECTOR_HOME`.
     - Priority 3 (Windows): `C:\ProgramData\Centuary` (`process.env.ProgramData`).
     - Priority 4 (Fallback): Directory beside executable (`home`).
     - Critical Security & Service Guarantee: It never uses `process.cwd()` (which defaults to `C:\Windows\System32` when running as a Windows Service).
2. **Atomic Write**:
   - Implemented in `apps/tally-connector/src/api-client.ts:166-170`:
     ```typescript
     const tempPath = `${this.storagePath}.tmp.${process.pid}.${Date.now()}`;
     writeFileSync(tempPath, `${JSON.stringify(this.pendingResults, null, 2)}\n`, 'utf8');
     renameSync(tempPath, this.storagePath);
     ```
   - Writes to a unique process/timestamp temporary file before replacing `pending-results.json` via atomic OS rename, preventing file corruption on sudden process termination.
3. **Non-Writable Directory Safety**:
   - In `apps/tally-connector/src/api-client.ts:171-173`, filesystem errors are safely caught:
     ```typescript
     } catch {
       // Ignore write failure
     }
     ```
   - If disk write fails or directory permissions are restricted, the connector does not crash; in-memory results are retained and retried during subsequent cycles.
4. **Startup Corrupt / Missing / Truncated Recovery**:
   - Implemented in `apps/tally-connector/src/api-client.ts:79-136` (`loadPendingResults`):
     - If file does not exist: starts clean with empty list.
     - If file is empty, invalid JSON, truncated, or non-array: logs warning, atomically renames corrupt file to `${storagePath}.corrupt`, and continues clean without crashing.
     - Automatically purges expired entries older than 5 minutes (`apps/tally-connector/src/api-client.ts:124-127`).

---

## (e) Proactive Lookup Before Create / Alter / Cancel on Retried Events

- Implemented in `apps/tally-connector/src/sync-v2.ts:241-324`:
  - Condition: Evaluated whenever `event.retryCount > 0 || event.attempts > 1`.
  - Action: Invokes `tally.lookupVoucher(mapping.voucherType, voucherNo)`.
  - **Timeout / Network Error Handling**:
    - Lines 248-261: If `lookupVoucher` times out or throws a connection error, logs warning and reports `status: 'not_ready'` (`apps/tally-connector/src/sync-v2.ts:251-260`).
    - The order is blocked for the cycle; the lease expires cleanly; it does NOT report `failed` and does NOT push duplicate vouchers.
  - **Found with Matching GUID**:
    - On `create`: Recognizes voucher already exists from an earlier unacknowledged push; logs info and reports `status: 'synced'` with existing `tallyAlterid` without creating duplicate (lines 269-286).
    - On `cancel`: If `isCancelled === true`, reports `status: 'synced'` without duplicate cancel (lines 287-304).
    - On `alter`: Confirms existence and proceeds to alter.
  - **Found with Different GUID**:
    - Detects voucher number collision with another voucher (e.g. manually typed in Tally).
    - Blocks order and reports `status: 'needs_review'` with `errorCode: 'DUPLICATE_NUMBER'` (lines 308-323).

---

## (f) Reported Result Statuses and Failure Conditions

Audit of all reported outbox statuses in `apps/tally-connector/src/sync-v2.ts` and `apps/tally-connector/src/api-client.ts`:

1. `synced`:
   - Reported when Tally responds with 0 errors (`sync-v2.ts:420-435`).
   - Reported when proactive lookup detects matching GUID on retry (`sync-v2.ts:269-304`).
   - Reported when duplicate number conflict check discovers voucher already created with identical GUID (`sync-v2.ts:449-467`).
2. `needs_review`:
   - Pre-flight cache validation fails (missing party ledger, sales ledger, tax ledger, stock item, or unit) (`sync-v2.ts:219-236`).
   - XML serialization error (`sync-v2.ts:340-357`).
   - Voucher number collision with different GUID (`sync-v2.ts:315-322`, `469-482`).
   - Business rule / accounting errors returned by Tally Prime (e.g. `LOCKED_PERIOD`, `LEDGER_MISSING`, `ITEM_MISSING`) (`sync-v2.ts:488-504`).
3. `not_ready`:
   - Tally voucher lookup fails or times out during proactive retry verification (`sync-v2.ts:251-260`).
4. **Transient Failure / Unreachability Handling**:
   - When Tally connection drops or times out during XML import (`sync-v2.ts:400-418`):
     - Connector runs targeted lookup for `voucherNo`.
     - If not found in Tally: logs warning, marks order blocked, increments `transientFailureCount`, and leaves outbox item alone for next cycle.
     - **Verification**: "failed" is NEVER reported for network unreachability, connection refusal, or Tally timeouts.
5. `failed`:
   - Terminal unrecoverable error status. Reserved for irrecoverable database states; never emitted for connectivity hiccups or offline Tally instances.

---

## (g) Token & Key Logging Security Audit

- Audited all occurrences of `key`, `token`, `authorization`, and credentials across `apps/tally-connector/src`:
  - `apps/tally-connector/src/lifecycle.ts:3-37` (`checkTokenExpiry`): Parses standard JWT base64url payload to inspect `exp` claim. Only the expiration timestamp and remaining days are logged. The raw key/token is never printed.
  - `apps/tally-connector/src/api-client.ts:446`: Bearer token is passed directly in HTTPS request header; headers are never serialized to stdout or log files.
  - Grep check for `logger.` and `console.` referencing `key` or `token` yielded 0 leakages.

---

## (h) Items Marked UNKNOWN

The following operational, physical, and environmental behaviors cannot be proven locally and are explicitly recorded as UNKNOWN:

1. **Behavior of Real Tally Prime**:
   - Duplicate `Create` requests when voucher already exists with identical or different number/GUID.
   - Resending `Alter` or `Cancel` against vouchers already altered or cancelled.
   - TDL lookup behavior on cancelled vouchers (`$IsCancelled`).
   - Unicode encoding handling on real Tally ODBC/XML server when receiving Tamil script (`தமிழ்`) or emojis in party names, narration, or item names.
   - Exact physical GUID formats generated by diverse Tally Prime releases (e.g. Master ID vs Remote ID vs GUID string casing).
2. **Windows Service Runtime**:
   - The connector service has not yet been executed on an actual Microsoft Windows host (tested on macOS Unix environment with simulated child processes). Windows Service Control Manager / Task Scheduler interactions, user session separation, and `%ProgramData%` filesystem permissions remain to be validated on client hardware.
3. **Production Database Constraints**:
   - Whether the production Supabase database currently has the legacy global `orders_number_unique` constraint active, or whether per-company uniqueness (`orders_company_number_unique`) has already been applied.
4. **Accounting Acceptance of GST Rounding**:
   - Whether the client's accountant accepts the whole-rupee GST rounding algorithm used by the app or requires paise-exact ledger posting in Tally.
5. **Cause of Retry Gaps Between Connector Backoff and Proxy Log**:
   - The observed timing discrepancies between the connector's internal retry backoff timers (e.g. 0.5s, 1s, 2s) and the HTTP proxy arrival timestamps (gaps of ~2.5s to 3s). The earlier conjecture of socket turnaround delay was an unproven guess; the root cause is UNKNOWN. However, automated tests prove that regardless of the gap origin, outbox results are delivered successfully either way without duplicate records.

---

## (i) How the Retry Timing Was Measured

The retry timings were captured verbatim during end-to-end crash-recovery execution (`docs/offline-sync/evidence/04e-real-crash-recovery.txt`), comparing connector-side retry lines against the test proxy request log.

### Scenario (d1): Proxy returns 503 for first 3 requests -> retries and syncs

**Proxy Request Log:**
| Attempt | Method | Path | Status | Timestamp |
| :--- | :--- | :--- | :--- | :--- |
| 1 | POST | `/v1/connector/tally/outbox/result` | 503 | `2026-11-22T17:08:42.524Z` |
| 2 | POST | `/v1/connector/tally/outbox/result` | 503 | `2026-11-22T17:08:43.005Z` |
| 3 | POST | `/v1/connector/tally/outbox/result` | 503 | `2026-11-22T17:08:45.511Z` |
| 4 | POST | `/v1/connector/tally/outbox/result` | 200 | `2026-11-22T17:08:48.528Z` |

**Connector Retry Lines:**
```text
2026-11-22T17:08:42.524Z [WARN] [ApiClient] Transient error reporting result for outbox d6b13e1b-9efb-4a04-af64-cb7356a58703 (attempt 1: The platform answered 503). Retrying in 476ms...
2026-11-22T17:08:43.006Z [WARN] [ApiClient] Transient error reporting result for outbox d6b13e1b-9efb-4a04-af64-cb7356a58703 (attempt 2: The platform answered 503). Retrying in 837ms...
2026-11-22T17:08:45.511Z [WARN] [ApiClient] Transient error reporting result for outbox d6b13e1b-9efb-4a04-af64-cb7356a58703 (attempt 3: The platform answered 503). Retrying in 2033ms...
```

### Scenario (d, 5s): API unavailable for 5 seconds -> retries and syncs

**Proxy Request Log:**
| Attempt | Method | Path | Status | Elapsed (ms) | Timestamp |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | POST | `/v1/connector/tally/outbox/result` | 503 | 92 | `2026-11-22T17:08:50.721Z` |
| 2 | POST | `/v1/connector/tally/outbox/result` | 503 | 578 | `2026-11-22T17:08:51.207Z` |
| 3 | POST | `/v1/connector/tally/outbox/result` | 503 | 3086 | `2026-11-22T17:08:53.715Z` |
| 4 | POST | `/v1/connector/tally/outbox/result` | 200 | 6106 | `2026-11-22T17:08:56.735Z` |

**Connector Retry Lines:**
```text
[PID 22760 ERR] 2026-11-22T17:08:50.721Z [WARN] [ApiClient] Transient error reporting result for outbox ba28a194-155c-4125-8a5a-1bd0dc31d5f2 (attempt 1: The platform answered 503). Retrying in 448ms...
[PID 22760 ERR] 2026-11-22T17:08:51.209Z [WARN] [ApiClient] Transient error reporting result for outbox ba28a194-155c-4125-8a5a-1bd0dc31d5f2 (attempt 2: The platform answered 503). Retrying in 1092ms...
[PID 22760 ERR] 2026-11-22T17:08:53.716Z [WARN] [ApiClient] Transient error reporting result for outbox ba28a194-155c-4125-8a5a-1bd0dc31d5f2 (attempt 3: The platform answered 503). Retrying in 1795ms...
```

### Scenario (d2): Low retry budget (3000ms), 503 for 8s -> flushed in next cycle

**Proxy Request Log:**
| Attempt | Method | Path | Status | Elapsed (ms) | Timestamp |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | POST | `/v1/connector/tally/outbox/result` | 503 | 105 | `2026-11-22T17:08:58.945Z` |
| 2 | POST | `/v1/connector/tally/outbox/result` | 503 | 3099 | `2026-11-22T17:09:01.939Z` |
| 3 | POST | `/v1/connector/tally/outbox/result` | 503 | 6107 | `2026-11-22T17:09:04.947Z` |
| 4 | POST | `/v1/connector/tally/outbox/result` | 503 | 6607 | `2026-11-22T17:09:05.447Z` |
| 5 | POST | `/v1/connector/tally/outbox/result` | 200 | 9127 | `2026-11-22T17:09:07.967Z` |

**Connector Retry Lines:**
```text
[PID 22819 ERR] 2026-11-22T17:09:04.948Z [WARN] [ApiClient] Transient error reporting result for outbox d4c0f7ba-5a7d-421d-a28e-b548cc51af22 (attempt 1: The platform answered 503). Retrying in 429ms...
[PID 22819 ERR] 2026-11-22T17:09:05.449Z [WARN] [ApiClient] Result report failed for outbox d4c0f7ba-5a7d-421d-a28e-b548cc51af22 (attempt 2: The platform answered 503). Retry budget (3000ms) exhausted (elapsed 3003ms). Queued for next cycle.
[PID 22819 ERR] 2026-11-22T17:09:05.450Z [WARN] [ApiClient] Could not flush pending result for d4c0f7ba-5a7d-421d-a28e-b548cc51af22: The platform answered 503
[PID 22819 OUT] 2026-11-22T17:09:07.969Z [INFO] [ApiClient] Successfully flushed pending result for outbox d4c0f7ba-5a7d-421d-a28e-b548cc51af22 (status=synced)
```
