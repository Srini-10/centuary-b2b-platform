# Executive Summary: Centuary Tally Integration & Offline Sync

**Prepared for:** Leadership & Management  
**System:** Centuary Processing Mills (CPM) Order Platform & Tally Prime Integration  
**Status:** Engineering Complete, Fully Rehearsed, Ready for Controlled Go-Live  

---

### What Was the Problem?
Previously, when orders were approved or modified in the web portal, the system relied on real-time internet connectivity to push data into Tally. If the client’s factory PC went offline, if the internet dropped momentarily, or if Tally was closed during lunch or end-of-day:
1. **Uncertain Status:** Orders could remain in limbo with unclear synchronization states.
2. **Duplicate Voucher Risk:** If an order was pushed to Tally but the network dropped before the server received the confirmation, retrying could generate a second, duplicate sales order with an altered number in Tally.
3. **Manual Numbering Mismatches:** Printed customer confirmations and Tally sales orders occasionally carried differing voucher numbers.

---

### What Has Been Built & Fixed?

#### 1. Server-Assigned Voucher Numbers (Zero Duplication Guarantee)
When an order is approved on the web portal, the server assigns a permanent, sequential voucher number (e.g. `APP/26-27/WEB-001`). 
- This exact number is printed on the customer's order confirmation and sent to Tally Prime.
- Even if the network disconnects halfway through transmission, the connector checks Tally for the exact voucher number and matching unique ID before retrying. **Zero duplicate vouchers can ever be created.**

#### 2. Guaranteed Offline Resilience
The connector now operates asynchronously with transactional leases:
- If Tally is closed or the factory internet goes offline for hours or days, orders queue safely in the cloud database.
- Nothing is marked failed. The moment Tally is reopened or internet is restored, the connector automatically picks up where it left off in strict chronological sequence.

#### 3. Automatic Error Isolation ("Needs Review" Quarantine)
If an order references an item or ledger not yet created in Tally (e.g., a new fabric quality or ledger name typo):
- That single order is flagged for accountant review (`needs_review`) with an exact, human-readable reason in the CPM dashboard.
- Crucially, other valid orders are **not blocked**; they continue synchronizing to Tally automatically. Subsequent edits to the quarantined order stay safely held until the accountant resolves the missing item.

#### 4. Hardened Windows Service
The connector now runs as a native, background Windows Service (`CentuaryTallyConnector`):
- It starts automatically when Windows boots—no user needs to be logged in.
- If interrupted or stopped, it restarts automatically within 10 seconds.
- It features automatic log rotation (capped at 10MB per file) so it can never fill up the factory PC's hard drive.

---

### Verification & Safety Measures
- **100% Local Validation:** All code, migration scripts, and crash scenarios have been thoroughly tested on local isolated databases.
- **Flawless Crash Recovery:** Rehearsed real-process crash scenarios: killing processes mid-transmission, database restarts, and simulated network timeouts all recovered with 0 lost orders and 0 duplicates.
- **Zero Disruption to Existing Operations:** Legacy synchronization remains active and untouched by default (`offline_sync_v2 = false`).

---

### Next Steps for Controlled Go-Live
1. **Accountant Sign-Off:** Confirm standard tax ledger names (`Output CGST`, `Output SGST`) and voucher type preference (`App Sales Order`).
2. **One-Time Setup:** Run the pre-flight verification tool (`verify-tally`) on the factory PC.
3. **Single-Company Pilot:** Activate the new sync for just ONE pilot mill or company, monitor the first live orders, and confirm zero discrepancies before rolling out to remaining mills.
