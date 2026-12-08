# Human Actions Checklist: Pre- & Post-Deployment Operations

Follow these actionable, sequential steps when promoting and operating the Offline Sync V2 changes.

---

## 1. Pre-Deployment (Preparation & Migrations)

- [ ] **Verify Working Branch**:
  - Run `git branch --show-current` and ensure you are on `offline-sync-work` or your designated release branch.
- [ ] **Apply Supabase Migrations**:
  - Run all pending migrations through your CI/CD pipeline or Supabase CLI:
    ```bash
    pnpm supabase db push
    ```
  - Verify migrations up to `20261120240000_web_voucher_counters.sql` are active.
- [ ] **Verify Compatibility Index Exists**:
  - Check that `tally_outbox_pending_status_idx` is present to safeguard any older API instances during rollout:
    ```sql
    SELECT indexname FROM pg_indexes WHERE tablename = 'tally_outbox' AND indexname = 'tally_outbox_pending_status_idx';
    ```

---

## 2. API Service Deployment

- [ ] **Deploy API Backend**:
  - Trigger deployment of `apps/api` to production (Vercel / cloud host).
- [ ] **Verify API Health & Outbox Endpoints**:
  - Check health endpoint: `GET /v1/health`
  - Ensure API answers properly without errors.
- [ ] **CRITICAL BLOCKER REMOVAL**:
  - Execute the following SQL statement in the Supabase SQL editor:
    ```sql
    DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
    ```
  - Verify the index is gone:
    ```sql
    SELECT count(*) FROM pg_indexes WHERE indexname = 'tally_outbox_pending_status_idx';
    -- Must return 0
    ```

---

## 3. Client Connector Packaging & Deployment

- [ ] **Build Connector Bundle**:
  - On your build machine, run:
    ```bash
    pnpm --filter @cz/tally-connector build
    ```
  - Verify `apps/tally-connector/dist/centuary-tally-connector.cjs` is generated.
- [ ] **Copy Release to Client Machine**:
  - Transfer `dist/centuary-tally-connector.cjs`, `centuary-tally-connector.cmd`, and `package.json` to the target Windows machine directory (e.g., `C:\Centuary\Connector`).
- [ ] **Run Pre-flight Diagnostics on Client Machine**:
  - Open Command Prompt as Administrator on the client machine:
    ```cmd
    cd C:\Centuary\Connector
    node centuary-tally-connector.cjs verify-tally
    ```
  - Ensure all read checks pass and Tally Prime responds within acceptable latency (<200ms).
- [ ] **Configure V2 Mode in `connector.json`**:
  - Ensure `C:\ProgramData\Centuary\connector.json` (or `connector.json` beside executable) has:
    ```json
    {
      "apiUrl": "https://api.centuary.in",
      "key": "<CONNECTOR_KEY>",
      "mode": "v2",
      "companyId": "<COMPANY_UUID>",
      "expectedCompany": "<COMPANY_NAME_IN_TALLY>",
      "pollIntervalMs": 10000
    }
    ```
- [ ] **Restart Connector Service**:
  - Restart the Windows Scheduled Task or Service:
    ```cmd
    schtasks /run /tn "Centuary Tally Connector"
    ```
- [ ] **Inspect Live Logs**:
  - Check `C:\ProgramData\Centuary\logs\` or the connector's log directory.
  - Look for heartbeat log lines:
    `[Heartbeat] Cycle #1 | Status: Tally OK | Claimed: X | Synced: Y | NeedsReview: 0 | Retryable: 0`

---

## 4. Enabling V2 per Company in CPM

- [ ] **Enable Feature Flag for Target Company**:
  ```sql
  UPDATE app.companies
  SET offline_sync_v2 = true
  WHERE id = '<COMPANY_UUID>';
  ```
- [ ] **Test Order End-to-End**:
  - Place or approve a test order in CPM Admin.
  - Verify outbox row transitions from `pending` -> `syncing` -> `synced`.
  - In Tally Prime, confirm the Sales Order voucher is created with correct voucher number and line items.
- [ ] **Test Edit & Cancel (Idempotency)**:
  - Edit or cancel the test order and verify subsequent events sync smoothly.

---

## 5. Rollback (Emergency Fallback Only)

If unexpected blockers occur during initial live trial:
- [ ] **Set Connector to Legacy Mode**:
  - Change `"mode": "legacy"` in `connector.json` on client machine and restart task.
- [ ] **Disable Company Feature Flag**:
  ```sql
  UPDATE app.companies SET offline_sync_v2 = false WHERE id = '<COMPANY_UUID>';
  ```
- [ ] **Re-apply Down-Migration (if rolling back schema)**:
  - Run `supabase/down_migrations/20261120_phase1_down.sql` in Supabase SQL editor.
