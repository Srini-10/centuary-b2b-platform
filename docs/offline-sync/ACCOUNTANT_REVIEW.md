# Accountant Review & Financial Alignment Guide

This guide is prepared for the client's Head of Finance / Chief Accountant. It explains how sales order figures from the Centuary Web Portal map into Tally Prime, how Indian GST round-off mechanics are handled, and requests formal sign-off on four specific configuration items.

---

## 1. Executive Summary for Finance
- **Non-Accounting Sales Orders:** Sales Orders synced into Tally Prime are entered as commitments under the dedicated voucher type `"App Sales Order"`. They reflect under **Sales Orders Outstanding** and **Sales Order Book**, but **do not post financial debit/credit entries to the General Ledger or Trial Balance** until the accountant generates the final Sales Invoice against them.
- **Authoritative Voucher Numbers:** Every sales order approved in CPM is assigned a unique, sequential voucher number (e.g., `APP/26-27/WEB-001`) that matches the printed order confirmation sent to customers.
- **Zero-Sum Balance Guarantee:** The total voucher value, item taxable line amounts, GST amounts (CGST/SGST or IGST), and round-off ledgers balance to the exact rupee.

---

## 2. Indian GST Round-Off & Odd-Rupee Split Mechanics

### The Intra-State 50/50 Split Rule
Under Indian GST Law (CGST and SGST Acts), intra-state taxable transactions require equal division between Central Tax (CGST) and State Tax (SGST). When total GST results in an odd number of paise or whole rupees:
- For example, on a taxable subtotal with 5% GST where the total calculated GST is ₹159.00:
  - Exact 50% split: ₹79.50 CGST and ₹79.50 SGST.
  - If whole-rupee rounding is applied: CGST is booked as ₹80.00 and SGST is booked as ₹79.00 (or vice versa).
  - Combined total: ₹80.00 + ₹79.00 = ₹159.00. Zero variance against the order total.

### Zero-Sum Balancing with Round-Off Ledger
If the sum of line item calculations results in fractional paise (e.g. ₹24,000.40):
1. **Taxable Amount:** ₹24,000.40
2. **Round-Off Ledger:** -₹0.40
3. **Net Total:** ₹24,000.00
In Tally, a dedicated ledger (default: `Round Off`) absorbs any fractional differences, ensuring that the voucher total displayed on screen and printed matches the customer's agreed order total exactly.

---

## 3. Order Alterations & Cancellations in Tally

### Order Alterations
When an approved order is modified in CPM (e.g., line item quantity adjusted or remarks updated):
- The connector submits an `Alter` instruction to Tally matching on the exact voucher number.
- Tally updates the existing voucher in-place and increments its internal `ALTERID`.
- No duplicate voucher is created.

### Order Cancellations
When an approved order is cancelled in CPM:
- The connector submits a `Cancel` instruction (`ACTION="Cancel"`).
- The voucher status in Tally changes to **Cancelled**.
- The voucher remains visible in the Sales Order Register with status "Cancelled", preserving the audit trail and preventing reuse of the sequential voucher number.

---

## 4. Accountant Sign-Off Checklist (4 Key Decisions)

Please review and confirm the following 4 configuration settings before production activation:

### Decision 1: Voucher Type Name
- **Default:** `App Sales Order`
- **Options:**
  - [ ] Use `App Sales Order` (Recommended: isolates app orders from manual desk orders).
  - [ ] Use existing `Sales Order` (All orders share the default Sales Order register).
- *Accountant Sign-Off:* ___________________________

### Decision 2: Numbering Method
- **Requirement:** For CPM-assigned numbers (`APP/YY-YY/WEB-NNN`) to be accepted by Tally without conflicts:
  - **Method of Voucher Numbering:** `Manual`
  - **Prevent Duplicates:** `Yes`
- *Accountant Sign-Off:* ___________________________

### Decision 3: Tax Ledger Names in Tally
Please verify the exact ledger names used in your Tally Chart of Accounts:
- **Central GST (CGST):** `Output CGST A/C` (or specify: ___________________________)
- **State GST (SGST):** `Output SGST A/C` (or specify: ___________________________)
- **Integrated GST (IGST):** `Output IGST A/C` (or specify: ___________________________)
- **Round-Off Ledger:** `Round Off` (or specify: ___________________________)
- *Accountant Sign-Off:* ___________________________

### Decision 4: Cancellation Treatment
- **Default:** Retain as Cancelled Voucher in Tally Day Book (`<ACTION>Cancel</ACTION>`).
- **Alternative:** Hard-delete cancelled orders from Tally.
- [ ] Retain as Cancelled (Recommended: preserves sequential audit trail).
- [ ] Hard Delete.
- *Accountant Sign-Off:* ___________________________
