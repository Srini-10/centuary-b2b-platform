# Windows Test Checklist: Centuary Tally Connector

This checklist outlines the verification steps required on a Windows test machine before promoting the connector to production.

---

## 1. WinSW Service Configuration & Auto-Start at Boot
- **Component:** `CentuaryTallyConnector.xml`, `install-service.cmd`
- **Verify:**
  - [ ] Run `install-service.cmd` as Administrator. Confirm the command completes with code `0`.
  - [ ] Open `services.msc` and locate `Centuary Tally Connector` (`CentuaryTallyConnector`).
  - [ ] Confirm **Startup type** is set to `Automatic`.
  - [ ] Reboot the Windows machine.
  - [ ] After reboot (without logging in as any user), verify via `sc query CentuaryTallyConnector` from another machine or after login that the service state is `RUNNING`.

---

## 2. Service Recovery on Unexpected Exit
- **Component:** `<onfailure action="restart" delay="10 sec"/>` in WinSW configuration
- **Verify:**
  - [ ] Open Task Manager or PowerShell as Administrator.
  - [ ] Locate the child `node.exe` process spawned by `CentuaryTallyConnector.exe`.
  - [ ] Kill the process forcefully (`Stop-Process -Id <pid> -Force` or `taskkill /F /PID <pid>`).
  - [ ] Monitor Windows Event Viewer (`Applications and Services Logs` -> `CentuaryTallyConnector`) or service status.
  - [ ] Confirm that WinSW restarts the process within 10 seconds.
  - [ ] Check `logs/connector-YYYY-MM-DD.log` to confirm the new process acquired the lock and resumed syncing cleanly.

---

## 3. Log Rotation & File Limits
- **Component:** `<logmode>roll-by-size</logmode>`, `<sizeThreshold>10240</sizeThreshold>`, `<keepFiles>5</keepFiles>`
- **Verify:**
  - [ ] The service directory logs folder (`logs\`) contains active service logs.
  - [ ] Daily application logs rotate with timestamp format: `connector-YYYY-MM-DD.log`.
  - [ ] WinSW output logs (`CentuaryTallyConnector.out.log` / `.err.log`) roll when exceeding 10MB (10,240 KB).
  - [ ] At most 5 rotated log archives are retained; older archives are automatically pruned to prevent disk exhaustion.

---

## 4. Single-Instance File Lock Protection
- **Component:** `lock.ts` / `connector.lock`
- **Verify:**
  - [ ] While the Windows service is running, open a Command Prompt and attempt to run manually:
    ```cmd
    node dist\centuary-tally-connector.cjs run-v2 --config connector.json
    ```
  - [ ] Confirm the second process immediately logs:
    `[Lock] Another instance of Centuary Tally Connector is already running (PID: ...). Exiting.`
  - [ ] Confirm the second process exits with code `1` without interfering with the active service.
  - [ ] Stop the service via `stop-service.cmd`. Confirm `connector.lock` is cleanly released and deleted.

---

## 5. Token Lifecycle & Expiration Warnings
- **Component:** `lifecycle.ts:checkTokenExpiry`, `api-client.ts`
- **Verify:**
  - [ ] **Healthy Token (> 7 days):** Startup logs do not produce expiration warnings.
  - [ ] **Expiring Token (< 7 days):** When tested with a token expiring in 5 days, startup logs:
    `[WARN] [Lifecycle] Connector token will expire in 5 day(s) on <ISO Date>. Please request a renewed token from CPM Admin.`
  - [ ] **Expired Token (401 Unauthorized):** When an expired or revoked token is provided, connector logs:
    `[ERROR] Authentication failed (401 Unauthorized): The connector token is invalid or expired. Please request a new connector token from CPM Admin.`
  - [ ] The service does not enter a crash-loop on 401; it logs the clear instruction for the IT administrator and waits for configuration update.

---

## 6. Reboot Survival & Automatic Reconnection to Tally
- **Scenario:** Tally Prime is restarted, or the host machine is rebooted while Tally is closed.
- **Verify:**
  - [ ] While the connector service is running, close Tally Prime.
  - [ ] Confirm the connector logs:
    `[SyncV2] Readiness check failed: Tally is offline at 127.0.0.1:9000`
  - [ ] Confirm the connector remains running without crashing, claiming 0 rows from the server while Tally is closed.
  - [ ] Start Tally Prime and open the company.
  - [ ] Within one polling interval (default: 5-10s), confirm the connector logs:
    `[Heartbeat] Status: Tally OK` and resumes synchronization automatically.
