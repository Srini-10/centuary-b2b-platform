# Centuary Tally Prime Connector - Installation & Operations Guide

This guide is intended for the client IT administrator deploying the Centuary Tally Connector on the local Windows PC or server running Tally Prime.

---

## 1. Architecture & Network Requirements

```
+------------------------------------+                +-------------------------+
|        Client Windows PC           |                |     Centuary Cloud      |
|                                    |                |                         |
|  +-------------+     Local HTTP    |  Outbound 443  |  +-------------------+  |
|  | Tally Prime | <===============> | =============> |  | Centuary CPM API  |  |
|  | (Port 9000) |   127.0.0.1:9000  |     HTTPS      |  |                   |  |
|  +-------------+                   |                +-------------------------+
|         ^                          |
|         |                          |
|  +-------------------------------+ |
|  | Centuary Tally Connector      | |
|  | (Windows Service / CJS Bundle)| |
|  +-------------------------------+ |
+------------------------------------+
```

### Security & Ingress Rules
- **No Inbound Ports:** The connector does NOT open any inbound listening ports on your firewall or router.
- **Outbound HTTPS Only:** The connector connects outbound over standard HTTPS (port 443) to the Centuary platform URL (`https://api.centuary.in` or custom domain).
- **Local Tally Access:** Communication between the connector and Tally Prime occurs locally (`http://127.0.0.1:9000`) or across your private LAN.
- **Scoped Token:** The connector authenticates exclusively with a company-scoped bearer token. It does not store passwords or database credentials.

---

## 2. Prerequisites

1. **Operating System:** Windows 10, Windows 11, or Windows Server 2016 / 2019 / 2022 (x64).
2. **Tally Prime:** Tally Prime 2.0 or higher running on the same PC (or on the local LAN).
   - In Tally Prime, press **F1: Help** > **Settings** > **Connectivity**.
   - Set **"TallyPrime acts as"** to **Both** (or **Server**).
   - Set **Port** to `9000` (default).
   - Keep Tally Prime running with the target company loaded.
3. **Dedicated Voucher Type:**
   - In Tally Prime: **Gateway of Tally** > **Alter** > **Voucher Type**.
   - Create or verify voucher type: `"App Sales Order"`.
   - **Type of Voucher:** `Sales Order`.
   - **Method of Voucher Numbering:** `Manual`.
   - **Prevent Duplicates:** `Yes`.
4. **Node.js Runtime:**
   - Either place `node.exe` (Node.js 20+ or 24+ LTS) in the installation folder, OR install Node.js system-wide.

---

## 3. Installation Steps

### Step 1: Extract the Package
Extract the release zip package to a permanent directory on your system drive, e.g.:
```
C:\Centuary\TallyConnector\
```

### Step 2: Configure `connector.json`
Make a copy of `connector.sample.json` and name it `connector.json`:
```json
{
  "apiUrl": "https://api.centuary.in",
  "key": "cz_conn_YOUR_ISSUED_BEARER_TOKEN",
  "companyId": "c3a1b2c4-0000-0000-0000-000000000001",
  "mode": "v2",
  "tallyUrl": "http://127.0.0.1:9000",
  "expectedCompany": "Centuary Processing Mills Pvt Ltd",
  "mappingPath": "tally-mapping.json",
  "batchSize": 20,
  "pollIntervalMs": 5000,
  "logDir": "logs",
  "ledgers": {
    "cgst": "cgst",
    "sgst": "sgst|utgst",
    "igst": "igst",
    "discount": "discount",
    "roundOff": "round"
  },
  "orderRef": "(?:\\b\\d+\\/\\d{2}-\\d{2}\\b|ORD-?\\d+)"
}
```

Key fields:
- `apiUrl`: Platform API endpoint URL.
- `key`: Company-scoped connector bearer token (issued from the CPM admin portal).
- `companyId`: UUID of the company in CPM.
- `expectedCompany`: Exact name of the active company as shown in Tally Prime's gateway.
- `tallyUrl`: URL where Tally Prime is listening (typically `http://127.0.0.1:9000`).

### Step 3: Run Pre-Flight Verification (`verify.cmd`)
Open a command prompt in the folder and run:
```cmd
verify.cmd
```
The utility performs pre-flight validation:
1. Verifies connectivity to Tally Prime on port 9000.
2. Checks that the active company matches `expectedCompany`.
3. Verifies that voucher type `"App Sales Order"` exists with manual numbering.
4. Checks tax and freight ledger mapping in Tally masters.
5. Generates `verify-report.json` and `verify-report.txt`.

### Step 4: Install and Start Windows Service
Right-click `install-service.cmd` and select **"Run as administrator"**.
- The script registers the Windows Service: `CentuaryTallyConnector`.
- Startup Type is set to **Automatic** (starts with Windows on reboot).
- Starts the service immediately.

---

## 4. Service Management & Operations

### Managing the Windows Service
You can manage the service using the provided batch scripts (run as Administrator) or via `services.msc`:
- **Start Service:** `start-service.cmd` (or `sc.exe start CentuaryTallyConnector`)
- **Stop Service:** `stop-service.cmd` (or `sc.exe stop CentuaryTallyConnector`)
- **Uninstall Service:** `uninstall-service.cmd` (or `sc.exe delete CentuaryTallyConnector`)

### Viewing Logs
Logs are automatically written to the `logs\` subfolder:
- File format: `connector-YYYY-MM-DD.log`
- Daily rotation and automatic 10MB file size rotation.
- Real-time logging of voucher syncs, conflict checks, and master sync heartbeats.

### Single-Instance File Lock
The connector maintains a lockfile `cpm-connector.lock` per configured company. This guarantees that two connector instances never run simultaneously against the same Tally database.

---

## 5. Troubleshooting & FAQ

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **"TallyPrime doesn't answer at 127.0.0.1:9000"** | Tally is closed or Server mode disabled. | Open Tally Prime, press F1 > Settings > Connectivity, enable Server mode on port 9000. |
| **"Expected company ... not open in Tally"** | Tally has a different company open. | Load the matching company in Tally Prime. |
| **"HTTP 401 Unauthorized"** | Connector token is invalid or revoked. | Request a new connector token from the CPM portal and update `connector.json`. |
| **"Token expires in N days"** | The connector token is approaching expiration. | Generate a replacement token before expiration; the platform provides an overlap grace period during rotation. |
| **"Voucher Type ... missing"** | "App Sales Order" is not configured. | Create the voucher type in Tally with manual numbering and Prevent Duplicates enabled. |
