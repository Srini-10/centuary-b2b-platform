# Client PC Diagnostic & Reconcile Guide

## 1. Safety Rules & Separation of Environments
- **Client PC (TeamViewer Session)**:
  - Runs TallyPrime with company **Century Clothing Demo**.
  - Runs **ONLY** `scripts/tally-diagnose.cjs`.
  - Has **NO database access** and **NO database credentials**.
  - Performs **zero writes**: strictly read-only XML queries against Tally's local HTTP server.
  - All output files are generated locally in a timestamped folder (e.g. `diagnostics-check-<timestamp>/` or `diagnostics-full-<timestamp>/`).

- **Developer Machine**:
  - Holds `DATABASE_URL` for PostgreSQL.
  - Runs **`scripts/reconcile-vouchers.cjs`**.
  - `reconcile-vouchers.cjs` **MUST NEVER BE RUN ON THE CLIENT PC**.

---

## 2. Prerequisites on Client PC
1. Node.js (v18 or higher) installed on the Windows PC.
2. TallyPrime running with **Century Clothing Demo** loaded as the active company.
3. TallyPrime configured with ODBC/HTTP enabled on port 9000 (or as configured in `connector.json`).
4. Copy `scripts/tally-diagnose.cjs` to the Client PC (or access it from the cloned repository).

---

## 3. Step-by-Step Execution on Client PC

### Step A: Initial Check (Ledger Audit & Tag Verification)
Before running a full export, verify that Tally responds and inspect the exact XML tags used for Delivery Place, Transport, and Mailing Details:

```bash
# Basic check (exports Tirupur Knit Fashions)
node scripts/tally-diagnose.cjs

# Check with additional test ledgers (e.g. after editing on Tally)
node scripts/tally-diagnose.cjs --ledger "Agent party" --ledger "Sakthi Apparels"
```

**What this does**:
1. Checks the active company name in Tally. If not "Century Clothing Demo", it exits immediately with code 1 (`[REFUSAL]`).
2. Fetches raw XML for `Tirupur Knit Fashions` plus any ledgers passed via `--ledger`.
3. Filters and prints all tag names and values containing `DELIVER`, `TRANSPORT`, or `MAILING`.
4. Saves raw XML and address hex dumps into a local folder: `diagnostics-check-<timestamp>/`.

### Step B: Full FY 2026-27 Export
Once the initial check passes:

```bash
node scripts/tally-diagnose.cjs --full
```

**What this does**:
1. Prompts for explicit confirmation: `Type 'yes' to proceed with full diagnostic dump`.
2. Queries all Sales Order and Invoice vouchers for FY 2026-27 (2026-04-01 to 2027-03-31).
3. Produces:
   - `all_vouchers_summary.json`: JSON summary of all vouchers with GUID, Voucher No, Order Ref, Date, Party, Amount, IsCancelled, IsOptional.
   - `all_vouchers_raw.xml`: Raw collection export.
   - `raw_voucher_<number>.xml`: Full raw XML for key vouchers (e.g. 16, 17, 22, 28) and their associated invoices/receipts.
4. Output is saved to `diagnostics-full-<timestamp>/`.

---

## 4. Voucher Reconciliation (Dev Machine ONLY)

**DO NOT RUN THIS ON THE CLIENT PC.**

1. Transfer `all_vouchers_summary.json` from the Client PC to your developer machine.
2. On your developer machine, run:

```bash
# Using live DATABASE_URL (READ-ONLY queries against PostgreSQL)
DATABASE_URL="<connection_string>" node scripts/reconcile-vouchers.cjs path/to/all_vouchers_summary.json

# Or using an exported db_orders.json file:
node scripts/reconcile-vouchers.cjs path/to/all_vouchers_summary.json path/to/db_orders.json
```

**Output**:
- Cross-matches cancelled and unlinked platform orders against real Tally vouchers by:
  - Exact order number / reference match
  - Exact party name match
  - Exact total amount / date match
- Assigns strict confidence levels (`High` or `None`).
- Zero database writes are performed.
