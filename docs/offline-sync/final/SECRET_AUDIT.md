# Secret-Logging Audit Catalog & Real Test Evidence

## 1. Audit of All Logging Calls

Every `log`, `console`, `warn`, and `error` call in `apps/tally-connector/src` (non-test) and in the connector-related API code was audited to verify whether it can include a token, a Bearer header, the configuration object, a request, or an error object carrying headers.

### A. Connector: `apps/tally-connector/src`

| File & Line | Logging Call | Content Logged | Can Include Secret, Bearer, Config, or Request/Error Headers? |
| :--- | :--- | :--- | :--- |
| `api-client.ts:92` | `console.warn(...)` | File path of empty pending results file | **No**. Path string only. |
| `api-client.ts:105` | `console.warn(...)` | File path and JSON parse `err.message` | **No**. JSON parser error string only. |
| `api-client.ts:115` | `console.warn(...)` | File path of non-array JSON | **No**. Path string only. |
| `api-client.ts:131` | `console.warn(...)` | File path and filesystem `err.message` | **No**. Filesystem error string only. |
| `api-client.ts:320` | `logger.warn / console.warn` | Outbox ID, attempt number, `err.message`, elapsed ms | **No**. `err.message` is an `ApiError` message (`problem?.detail ?? problem?.title`); headers and tokens are excluded. |
| `api-client.ts:325` | `logger.warn / console.warn` | Outbox ID, attempt number, `err.message`, retry delay ms | **No**. Same as line 320. |
| `api-client.ts:345` | `logger.warn` | Outbox ID of pruned stale result (>5m old) | **No**. Outbox UUID only. |
| `api-client.ts:352` | `logger.info` | Count of pending results being flushed | **No**. Numeric count only. |
| `api-client.ts:358` | `logger.info` | Outbox ID and reported status | **No**. UUID and status string only. |
| `api-client.ts:361` | `logger.warn` | Outbox ID of dropped 409 result | **No**. UUID only. |
| `api-client.ts:365` | `logger.warn` | Outbox ID and flush error message | **No**. UUID and error message string. |
| `lifecycle.ts:22` | `logger.warn` | Token days remaining and ISO expiration date | **No**. Decodes JWT `exp` timestamp; does NOT print token string or Bearer header. |
| `lifecycle.ts:52, 54` | `logger.info / console.log` | Cycle number, Tally readiness status, claimed/synced counts | **No**. Heartbeat metrics only. |
| `logger.ts:51, 53, 55` | `console.error/warn/log` | Level, timestamp, message string, and `err.stack` if passed | **No**. Formats supplied text; callers do not pass credentials. |
| `logger.ts:64` | `console.error` | Filesystem error writing log file | **No**. Internal fs error only. |
| `main.ts:54` | `console.log` | Formatted timestamp and message string | **No**. Delegated message only. |
| `main.ts:103` | `log(...)` | Company tallyName and pending voucher count | **No**. Company name and count. |
| `main.ts:135` | `console.log` | Setup interactive header | **No**. Static text. |
| `main.ts:146` | `console.log` | Config file path returned by `saveConfig` | **No**. Path string only; does NOT dump `config` object. |
| `main.ts:198` | `console.log` | Check results per company | **No**. Company status string. |
| `main.ts:218, 225` | `log(...)` | Tally reachability and sample voucher counts | **No**. Voucher counts and directory path. |
| `main.ts:328, 332` | `log(...)` | Version string and auto-update error message | **No**. Version numbers and error string. |
| `main.ts:343` | `log(...)` | Connector version and `config.apiUrl` | **No**. Logs API URL, does NOT log `config.key`. |
| `main.ts:353, 359, 370` | `log(...)` | Sync requested, check-in error, companies loaded | **No**. Status messages and error strings. |
| `main.ts:405, 421` | `log(...)` | Windows task scheduled / removed notification | **No**. Static paths. |
| `main.ts:439` | `logger.info` | PID and `config.companyId` | **No**. UUID and PID only. |
| `main.ts:455` | `logger.info` | Shutdown signal received | **No**. Static message. |
| `main.ts:493` | `logger.error` | Cycle number and `err.message` | **No**. Sync cycle error string. |
| `main.ts:566, 568, 576` | `console.log / log` | Version string, help text, top-level fatal error | **No**. Package version / help text. |
| `sync-v2.ts:144, 152, 183` | `log.warn / log.info` | Flush error, readiness reason, claimed count | **No**. Operational metrics only. |
| `sync-v2.ts:211, 230, 242` | `log.warn` | Order event blocking, validation error, 409 lease lost | **No**. Order UUIDs and error descriptions. |
| `sync-v2.ts:253, 258` | `log.info / log.warn` | Proactive voucher lookup, lookup timeout | **No**. Voucher number and timeout message. |
| `sync-v2.ts:279, 298, 317, 321` | `log.info / log.warn` | Voucher exists matching GUID, cancelled, duplicate GUID | **No**. Voucher number and Tally GUID. |
| `sync-v2.ts:354, 366, 388` | `log.error / log.warn` | XML build error, 409 lease drop, network retry lookup | **No**. Error message and voucher number. |
| `sync-v2.ts:394, 405, 422, 425` | `log.info / log.warn` | Lookup matched GUID, transient drop, synced push, 409 drop | **No**. Order ID, sequence number, voucher number. |
| `sync-v2.ts:439, 443, 462, 483, 497`| `log.warn / log.info` | Duplicate number detected, matched GUID, unmatch, Tally error | **No**. Voucher number, GUID, and Tally error codes. |
| `sync-v2.ts:598` | `log.info` | Nightly reconciliation summary counts | **No**. Reconciliation counts only. |
| `sync.ts` (legacy) | `log(...)` | Legacy sync status lines (items, vouchers, ledgers) | **No**. Counts and ledger names. |
| `verify-tally.ts` | `log / console.log` | Diagnostic test outputs and report file paths | **No**. Test status lines and file paths. |

### B. API Connector Code: `apps/api/src`

| File & Line | Logging Call | Content Logged | Can Include Secret, Bearer, Config, or Request/Error Headers? |
| :--- | :--- | :--- | :--- |
| `apps/api/src/modules/tally/tally.service.ts:705` | `await this.ingest.log(...)` | Connector error reported to database audit log | **No**. Contains `ref` and `message` from connector error payload. |
| `apps/api/src/modules/tally/connector.controller.ts` | None | No logging calls exist | **No**. Controller delegates directly to services. |
| `apps/api/src/common/auth/connector-auth.service.ts` | None | No logging calls exist | **No**. Throws `AppError('unauthorized', 401, ...)` without logging token. |
| `apps/api/src/common/auth/tokens.service.ts` | None | No logging calls exist | **No**. Pure crypto / token generation & verification. |
| `apps/api/src/modules/tally/tally.service.ts` (token methods) | Audit log record at line 982 | `changed(MODULE, ..., { tokenId }, 'Connector token issued')` | **No**. Records UUID `tokenId` in audit log, NEVER the raw token string. |

---

## 2. Real Automated Test Proof

1. **Connector Test Suite (`apps/tally-connector/src/secret-logging-audit.test.ts`)**:
   - Distinctive fake secret: `CZ-TEST-SECRET-9f3a1c`.
   - Exercised code paths:
     1. Token-expiry warning with expiring JWT.
     2. Normal sync cycle.
     3. 401 Unauthorized API response.
     4. 500 Internal Server Error API response.
     5. Network failure / connection refused (`ECONNREFUSED`).
     6. Startup with bad/custom configuration file.
     7. Startup recovery with a corrupted, truncated `pending-results.json` containing the fake secret.
   - Assertions: Captured stdout, stderr, and every log file written to disk were asserted to NOT contain `CZ-TEST-SECRET-9f3a1c`, `Authorization: Bearer`, or `Bearer <secret>`.
   - **Result: 7/7 tests passed. Zero secret leaks.**

2. **API Test Suite (`apps/api/src/modules/tally/connector-secret-leak.test.ts`)**:
   - Distinctive fake secrets: `API-SECRET-FAILED-AUTH-9a1b2c` and `API-SECRET-REVOKED-TOKEN-8d7e6f`.
   - Exercised scenarios:
     1. Failed connector authentication with an invalid signature token.
     2. Revoked connector token request against a registered connector marked `status: 'revoked'`.
   - Assertions: Intercepted stdout and stderr streams during 401 challenge responses. Confirmed neither secret string nor authorization headers appeared in server output.
   - **Result: 2/2 tests passed. Zero secret leaks.**
