# Admin portal spec (from the prototype)

Source of truth: `design/prototype/src/admin.jsx` (A), `app.jsx` (P), `tokens-and-data.js` (K), `shared.jsx` (S).
Line numbers refer to those files. Items marked **(fix)** are prototype defects we correct — see `deviations.md`.

## 1. Shell and navigation

Production adds a company switcher in the sidebar, directly above the profile card (A11): "COMPANY" and a select of
the enabled companies (fixed while there is only one). Switching keeps the menu, reopens its list screen and clears
every list, filter and open record of the other company.

### 1.1 NAV (A:16-34) and NAV_GROUPS (A:36-44)

| key | label | icon | group |
|---|---|---|---|
| dashboard | Dashboard | LayoutDashboard | dashboard |
| products | Products | Package | catalog |
| categories | Categories | FolderTree | catalog |
| agents | Agents | UserCog | parties |
| customers | Customers | Users | parties |
| requests | Order requests | Inbox | sales |
| orders | Orders | ClipboardList | sales |
| packing | Packing slips | PackageOpen | sales |
| invoices | Invoices | ReceiptIndianRupee | finance |
| payments | Payments | Wallet | finance |
| samples | Sample requests | FlaskConical | sales |
| pricelists | Pricelist requests | FileSpreadsheet | sales |
| offers | Offers & reminders | BadgePercent | finance |
| notifications | Notifications | BellRing | comms |
| reports | Reports | ChartColumnIncreasing | system |
| audit | Audit logs | ScrollText | system |
| tally | Tally Integration | RefreshCcwDot | system |

| Group | Label | Icon | Items |
|---|---|---|---|
| dashboard | Dashboard | LayoutDashboard | dashboard |
| catalog | Catalog | Package | products, categories |
| parties | Parties | Users | agents, customers |
| sales | Sales | ClipboardList | requests, orders, packing, samples, pricelists |
| finance | Finance | Wallet | invoices, payments, offers |
| comms | Communication | BellRing | notifications |
| system | Insights & system | ChartColumnIncreasing | reports, audit, tally |

Production adds `staff` (Staff users, admin only) to the system group.

### 1.2 Sidebar (A:110-185)
- Width 232, `sideBg`. Top to bottom: `CentuaryLogo` (38, or 30 when `isShort`), close X on narrow screens, `Woven` motif (hidden when `isShort`), `SidebarProfile` (avatar, greeting + hand icon, first name, role label in brand colour, date · time refreshed every 30 s, LogOut).
- Items = NAV filtered by the role's `nav`, bucketed by group in NAV order. Empty groups hidden; a group with exactly one item renders flat with its own icon (A:151-153).
- Multi-item groups collapse; default open when they contain the current screen; navigating force-opens the group (A:66). Children indented (margin-left 19, left border `borderStrong`) without icons.
- Badges (A:75-78, 128-134): requests = orders in Pending Approval; samples = samples in Requested; pricelists = pricelists in Requested. A collapsed group shows the sum. Pill min-width 19, height 18, 10.5 px/800, brand red (white-alpha on the active item).
- Footer "SIGNED IN AS" role switcher is demo-only (not shipped). Role description shows under it (hidden when `isShort`).
- Unknown/forbidden screen → `EmptyState icon="Lock" title="No access" body="The {R.label} role cannot open this module."` (A:82).

### 1.3 Header (A:187-207)
- Min height 56, `headerBg`, `shadow.header`. Hamburger (Menu, 44×44) on narrow screens.
- Title = current nav label (h2). Subtitle: desktop/tablet `{greeting()}, {firstName} · {todayLine()} · <HeaderClock/>`; phone `{firstName} · <HeaderClock/>`.
- Right side (not narrow): "Centuary B2B Ordering Platform".
- `HeaderClock` (A:47-51) re-renders every 30 000 ms, `toLocaleTimeString("en-IN", {hour:"numeric", minute:"2-digit"})`.
- `greeting()` (S:1327): <12 "Good morning", <17 "Good afternoon", <21 "Good evening", else "Working late".

### 1.4 Responsive (S:1233-1248)
- `isPhone` <720, `isTablet` 720–1023, `isNarrow`/`isTouch` <1024, `isWide` ≥1280, `isShort` h<820, `isVeryShort` h<700.
- Narrow: sidebar becomes an off-canvas drawer (absolute, z 46, `translateX(-104%)` → 0 over .22s `cubic-bezier(.3,.7,.3,1)`, backdrop `rgba(27,25,23,.45)`); closes on backdrop, item click, and when widening (A:64).
- Touch: nav items padY 13, min-height 46; controls 44 px.
- Phone: header/main padding 12; `Tbl` renders rows as cards; `Modal` becomes a bottom sheet; `Drawer` full width; `FilterBar` stacks.

### 1.5 AdminLogin (A:219-233)
- `LoginShell` portal "Centuary Admin Portal", sub "Orders, catalog, payments and reports", username label "Email".
- Production: email + password against the API; role comes from the account (the prototype's "Sign in as" select is demo-only).
- Shell also shows `todayLine`, a large "Sign in" button with ArrowRight, the Woven motif and the seller footer.

### 1.6 Roles (K:202-229)

| Key | Label | Demo login / name | Description | nav | can |
|---|---|---|---|---|---|
| admin | Admin | admin@centuary.in / Suresh Balan | Full access to every module | all 17 | edit, approve, verifyPayment, dispatch, manageMasters, placeOrder |
| finance | Finance Admin | finance@centuary.in / Lakshmi Narayan | Payments, invoices and finance reports | dashboard, customers, invoices, payments, offers, tally, reports | verifyPayment |
| sales | Salesperson | sales@centuary.in / Vignesh Raj | Field sales — places orders for agents and parties; no sales or revenue figures | dashboard, requests, orders, packing, payments, samples, pricelists, products, customers | placeOrder |
| packing | Package Management | packing@centuary.in / Dinesh Kumar | Order processing, packing and dispatch | dashboard, requests, orders, packing, invoices, products, customers | dispatch |

Permission checks found in the UI:

| Capability | Check | admin | finance | sales | packing |
|---|---|---|---|---|---|
| Products add/edit/delete/toggle | `manageMasters` (A:345,361,380-391) | ✓ | – | view only | view only |
| Categories add/edit/delete | `manageMasters` (A:474-509) | ✓ | – | – | – |
| Customers add, edit, reset, transfer, (de)activate | `manageMasters` (A:749,783,903) | ✓ | view only | view only | view only |
| Agents module | nav | ✓ | – | – | – |
| Approve / Partial / Hold / Reject; Resume / Reject from hold | `approve` (A:1301,1375) | ✓ | – | – | – |
| Edit order lines | `approve` + status ∉ Closed/Cancelled/Rejected (A:1439) | ✓ | – | – | – |
| Re-request a rejected request | `approve` | ✓ | – | – | – |
| Add/edit tags | `approve` or `dispatch`, status ∉ Pending Approval/On Hold/Rejected/Cancelled (A:1250) | ✓ | – | – | ✓ |
| Packing slips | `dispatch` (A:1255,1304,1959) | ✓ | – | – | ✓ |
| Generate / open invoice copy | `dispatch` or `verifyPayment` (A:1325,1344) | ✓ | ✓ | – | ✓ |
| Raise proforma, record proforma receipt | `verifyPayment` (A:1316,1335) | ✓ | ✓ | – | – |
| Enter LR number | `dispatch` (A:1356) | ✓ | – | – | ✓ |
| Close order (Dispatched) | `verifyPayment` (A:1366) | ✓ | ✓ | – | – |
| Place order for a party | `placeOrder` (A:1056) | ✓ | – | ✓ | – |
| "Sync with Tally now" in OrderDetail | nav includes tally (A:1279) | ✓ | ✓ | – | – |
| Dashboard sales/revenue KPIs, revenue trend, sparklines | role ∉ sales, packing (A:253) | ✓ | ✓ | – | – |
| Active agents KPI, Top agents | role ≠ sales (A:254) | ✓ | ✓ | – | ✓ |

- Lock note on Order requests when `!can.approve`: "The {label} role can raise and track requests, but only an admin approves them." (A:1023).
- OrderDetail "no rights" messages: "The {R.label} role cannot {approve|progress|invoice|confirm payment on|dispatch|close} orders." (A:1290).
- **(fix)** Payments, invoice edit, samples, pricelists, offers, notifications, reports, audit and Tally have no in-screen checks in the prototype; production enforces the matrix server-side on every endpoint.

## 2. Screens

Conventions: `FilterBar` shows "{n} filter(s) on" + "Reset"; `DateRange` popover has From/To, presets Last 7d/30d/90d/1y, Clear, Done; `MultiSelect` is searchable. Every "Export" becomes a real CSV export **(fix)**.

### 2.1 Dashboard (A:236-336)
- Boot skeleton `useBoot(600)`: SkeletonGrid(6), two SkeletonCards h296, SkeletonGrid(3).
- Derived: `pending` = # Pending Approval; `outOrders` = orders in Approved/Packed/Proforma Invoice/Payment Confirmed/Invoice Generated and their value; `dispatched` = # Dispatched + Closed; active customers/agents; `out` = total outstanding; `debtors` = customers with outstanding > 0, desc.
- KPI grid (phone 2 columns, else auto-fit minmax 170); each navigates:

| Icon | Label | Value | Sub | Goes to | Condition |
|---|---|---|---|---|---|
| TrendingUp | Sales — YTD | INRc(total sales FY) | "MTD " + INRc(month) | reports | sees sales |
| IndianRupee | Revenue collected | INRc(revenue FY) | Verified receipts | payments | sees sales |
| Clock4 | Pending approval | pending | Awaiting your approval | requests | |
| PackageOpen | Awaiting packing | # Approved | Approved, slip not raised | packing | |
| Truck | Outstanding orders | outOrders.length | "{value} in the pipeline" | orders | |
| Wallet | Outstanding payments | INRc(out) | "{n} parties to collect from" | payments | |
| Truck | Dispatched orders | dispatched | LR entered in Tally | orders | |
| Users | Active customers | active | "{n} total" | customers | |
| UserCog | Active agents | active | "{n} territories" | agents | sees agents |

- Row 2 (sees sales; grid 1.7fr/1fr): "Monthly revenue trend" (TrendLine area h230) + "Outstanding summary" (big INR, "Receivable across N customers", top 4 debtors with "agent · city", click → payments). Otherwise one card "Outstanding to collect" with badge `R_LABEL[role]` ("Salesperson view" / "Package management view"), big INR, "Receivable across N parties", top 5 debtors.
- Row 3 (auto-fit minmax 260): "Top products" (name, shortNo, units badge; → products), "Top customers" (Spark when sees sales, else chevron; → customers), "Top agents" (sees agents; territory, INRc sales; → agents).
- **(fix)** All figures come from real data instead of the seeded `STATS`.

### 2.2 Products (A:338-394), ProductModal (A:395-446)
- Filters: search "Search name or short no."; category ("All categories"); stock (in/low/out, "Any stock status"); active ("Active & inactive" / "Active only" / "Inactive only").
- Header: "Add product" (manageMasters) else a "View only" lock badge.
- Table (minW 860): Product (name; "shortNo" plus " · Batch {batch}" only when batch is on) · Category · Wth · Units · Price ("₹x/m" or "/kg") · GST ("n%") · Benchmark · Stock (admin only: In stock ok / Low stock warn / Out of stock err) · Active toggle · Actions (Pencil, Trash2).
- Empty: "No products match" + "Clear filters".
- Toggle → toast "Product deactivated"/"Product activated". Delete → confirm "Delete product?" (danger, "Delete product", body "{name} ({shortNo}) will be removed from the catalog. Existing orders keep their line items.") → toast "Product deleted" **(fix: soft delete)**. Save → toast "Product updated"/"Product created".
- New defaults: cat CAT1, sortNo "", tallyCat "", wth 2.0, units Meters, price 100, gst 5, batch off (""), benchmark 800, stock in, active true, desc "".
- ProductModal (w 640, 2 cols, 1 on phone), title "Add product"/"Edit product", CTA "Create product"/"Save changes":
  - Product name* ("Product name is required"), **Tally item** (full width, read-only: the stock item in Tally this product is, or "Not in Tally yet" until the first approved order creates it), Short number (ST)* (hint "Used inside the app only — not sent to Tally"; "Short number is required"), **Sort no.** (hint "Written to Tally's Sort No. and read back from it; the accountant's Part No. is left alone"), **Under** (the app category select; label renamed from "Category", values unchanged), **Category** (Tally stock category; dropdown fed by the categories the connector read from Tally, placeholder "Select category", hint "Fetched from Tally — fills the stock item's Category", or "No categories yet — they arrive after the next Tally sync"), Wth (width), Units, Price (₹ per metre|kg)* ("Enter a price above ₹0"), GST % (5/12/18), **Batch** (Yes/No switch, default No; the batch text box appears only while Yes and is then required — "Enter a batch or switch Batch off"; saving with No stores an empty batch), **Stock benchmark** (hint "Tally's Re-order Level: what the books hold comes back as this, and what you type here goes to Tally. Below it the status flips to Low stock."), **Stock status** (read-only select, hint "Read from Tally's closing balance against the benchmark: at or above it In stock, below Low, none Out. A Sales Order doesn't reduce it; a delivery does."), Active toggle, Description (2 rows), Product images (up to 5). **No Variants section.**
  - The Variants section (Colours, Size / width, GSM) and its VariantEditor are removed from the form. Variants are gone from ordering too (see deviation D28): the catalogue filters and badges use the product's own Wth.
- **Tally mapping for products.** Products are the Tally stock items: the connector reads them in and the platform creates new ones (name, group, unit, Part No., Category) when the first order for a product is approved. Short number (ST) is the platform's own and is never sent to Tally. Sort no. is sent to the item's Sort No., Wth to its Dimension and the Stock benchmark to its Re-order Level, and all three are read back from a Tally whose item record carries those fields — TallyPrime's standard item record does not, so on such a Tally the platform's own Sort no., Wth and benchmark are what the product keeps. The accountant's Part No. is never written. Category is the name of an existing Tally stock category. Saving the form leaves a product's stored colours, sizes and GSM alone.
- Data model (`app.products`): `tally_item text`, `sort_no text`, `tally_category text`, `batch_enabled boolean` (migration `product_tally_fields`).

### 2.3 Categories (A:471-512), CategoryModal (A:513-543)
- "Add category" (manageMasters) else "View only". Card grid (auto-fill minmax 300): Tags tile, name, desc, "N product(s)" badge, Pencil/Trash2.
- **Categories in Tally** (Tally stock categories, two-way): the same card grid with "Add category" (modal, Name* only) and Pencil/Trash2 per card. A name added here is written into each enabled company by the connector; a rename reaches Tally and every product filed under it, and a rename or deletion made in Tally comes back. Delete with products → toast "Move its N products to another category first". Below it, **Under groups in Tally** is the app's own group list (written as Tally stock groups).
- Delete with products → error toast "Move its N products to another category first"; else confirm "Delete category?" (body `"{name}" will be removed.`) → "Category deleted".
- Modal (w 520): Name* ("Category name is required"), Description. Edit only: "Mapped products (n)" checklist of all products (max-height 200), hint "Tick a product to keep it here; untick to move it to Uncategorised via the product form." Ticking dispatches immediately (`assignProductCat`) with toasts "{name} mapped to {cat}" / "{name} moved out".

### 2.4 Agents (A:546-628), AgentModal (A:629-655), CredsModal (A:656-678), AgentDetail (A:679-742)
- Filters: search "Search agent or agency" (name, mobile, loginId, territory, agency); agents MultiSelect; territory; status; DateRange on joined. "Add agent".
- Table (minW 900, row → detail): Agent (avatar, "agency · loginId") · Territory · Mobile · GST / PAN (mono) · Customers · MTD sales · YTD sales · Status · Actions (Pencil; KeyRound "Reset password"; Ban/CheckCircle2).
- Reset password: confirm "Reset agent password?" body "{name} will need the new temporary password to sign in." → CredsModal "Password reset" **(fix: really resets + revokes sessions)**.
- Toggle: "Deactivate agent?" (danger; "{name} will lose access to the agent app. Their customers stay assigned.") / "Activate agent?" ("{name} will regain access to the agent app.").
- Create: loginId `AGT-{next}`; CredsModal "Agent login credentials" with generated password `Agt@NNNN` **(fix: stored, forced change)**.
- AgentModal (w 440), all required: Full name ("Name is required"), Agency name (placeholder "e.g. Ramesh Textile Agency"), GST no. / PAN ("33AAGCR4471F1Z9"), Mobile ("+91"), Territory ("e.g. Erode"), Address (2 rows). CTA "Create & generate login" / "Save changes". `commissionPct` isn't edited.
- CredsModal (w 420): "Login ID" and "Temporary password" rows with Copy ("{label} copied"); note "Share these over a secure channel. The user is asked to change the password on first sign-in."; "Done".
- AgentDetail: back "All agents"; header card (avatar 52, name, "agency · loginId · territory · mobile", "GST/PAN … · address", status). KPIs: YTD sales, Orders, Customers, MTD sales, Outstanding orders ("₹… in the pipeline"), Outstanding payments ("N open invoice(s)"), Received value ("of ₹billed billed · ₹pending to collect"). "Order value trend (6 months)" TrendLine area h210. "Customers (n)" list. "Received value working": parties badge, formula text, KVs billed / received / pending (`agentReceived`, Tally invoices only).

### 2.5 Customers (A:745-874), TransferModal (A:875-891), CustomerDrawer (A:892-974)
- Filters: search "Search business or GST no."; category (Direct parties / Agent customers); agents; customer; status. "Export list" — **and nothing that creates a party.**.
- Table (minW 900, row → drawer): Customer (avatar, "city · loginId") · Contact (contact / mobile) · GST no. · Category (Agent mute / Direct info) · Agent · Outstanding · Payment (Late payer err / On time ok) · Status · chevron.
- **No add-customer dialog.** The screen creates no party of its own and there is no form to fill in one: `CustomerCreateDialog` is gone, along with the "Add customer" button. A party reaches the platform only from the books — the callout above the filters reads "{n} party ledger(s) found in Tally (Sundry Debtors) ready to import." with **Import all from Tally**, whose confirm is "Import Tally parties?" / "This will create {n} customer account(s) and logins directly from Tally's Sundry Debtors." → "Import all" → toast "Imported {n} customer(s) from Tally". Each import takes the ledger's business name, contact, mobile, GSTIN and address — none typed, none editable here — plus the city read off that address, issues a `Cust@NNNN` login, and stores the ledger's GUID, alter id and group on the assignment so the next sync updates that ledger instead of offering it as new. The callout clears with the waiting list, and where Tally reports none the screen shows nothing to import. The single-party route `POST /v1/customers` stays on the API for a party the office must onboard one at a time; no screen calls it.
- **No edit modal, and no `PUT /customers/:id`.** A party's name, contact, mobile, GSTIN and address are Tally's to hold; the office corrects the ledger there and syncs. `Tally → app` brings the change onto the customer, and the documents already printed keep the values the order was booked on.
- Drawer actions (manageMasters): Reset credentials ("Reset customer credentials?"), Transfer agent, Deactivate/Activate ("{business} will no longer be able to sign in or place orders." / "…will regain ordering access."); else "View only for your role".
- TransferModal (w 420): KV Customer, KV Current agent, New agent* → confirm "Transfer customer?" ("{business} will move from {old} to {new}. Their orders and outstanding move with them.") → re-points the customer's orders → "Customer transferred to {new}".
- Drawer (w 540), title business, sub "{loginId} · Agent: {name}" or "Direct party": Profile KVs; Analytics KPIs (Orders, Outstanding, Avg. payment days + "Credit period {n} days", Payment behaviour + "{n} late invoice(s)"); "Top 10 products purchased (by metre)"; "Purchases — last 6 months" TrendLine h130; Order history (→ OrderDetail); Invoices & outstanding (Tally only).

### 2.6 Order requests (A:977-1030)
- Orders in Pending Approval only, newest first; number shown is `requestNo` (REQ-####).
- KPIs "Awaiting approval" ("Requests to decide") and "Request value" ("If all approved").
- Filters: search "Search request or party"; agents.
- Table (minW 980, row → OrderDetail): Request no. · Raised · Party · Agent / "Direct" · Placed by · Items · Value · Status · chevron.
- Empty "No open requests" / "Requests from parties, agents and salespersons land here for approval."
- **(add)** A "Rejected requests" section sits below the open list (badge "{n} rejected" / "Nothing rejected"), same columns and filters, with the note "Turned-down requests stay here. Re-requesting one sends it back to the list above with all its lines, ready to approve; open a row for the reason it was rejected." With `approve`, each row's action is "Re-request" → confirm "Re-request this order?" ("{REQ} for {business} goes back to awaiting approval with all its lines.") → "…re-requested — awaiting approval"; without it the row only opens. Empty "No rejected requests" / "Requests the office rejects are set aside here, where they can be re-requested." Neither a rejection nor a re-request writes into Tally.

### 2.7 Orders (A:1033-1097), PlaceOrderModal (A:1098-1229)
- All orders except Pending Approval, newest first. "Place order for a party" (placeOrder).
- Filters: search "Search order or request"; agents; party; status (Approved, Packed, Invoice Generated, Dispatched, Closed, Proforma Invoice, Payment Confirmed, Rejected, On Hold, Cancelled); DateRange.
- Table (minW 1060): Order no. (+ small TagBadges) · Date · Party · Agent / Direct · Type (payMode badge + "Scheduled" info badge) · Items · Value · Packed (metres or "—") · Status (+ "Partial" warn) · chevron. **Date** is the order's own date — the approval that made it (`orderedAt`) — with "raised {placedAt}" underneath in the same cell, so the day the party asked stays visible without becoming the order's date. While a row is still a request it has no order date and the Requests tab keeps counting it by **Raised** (`placedAt`). The screen's `DateRange` filter and the backend's `from`/`to` follow the same split: requests filter on the day they were raised, orders on their order date. Sorting stays by the order-number sequence, which is how the office reads the book.
- PlaceOrderModal (w 660, "Place order for a party", ClipboardList): Salesperson* (from the salesperson list; hint "Who is raising this order") → Party* (active customers "business · city"; sets agent) → Agent (optional, "Direct — no agent") → QUALITIES block (Fabric SearchSelect with shortNo sub; Cut default "4"; Cut piece (m); mill instruction "cut every piece to {cp} m. Example {cut} × {cp} = {qty} m" / "No cut entered — enter a cut piece to compute the metres."; "Add quality"). Line qty = round(cut × cutPiece), price = product price, tan = cut. Payment mode Seg Normal / Proforma (advance); Delivery Seg Ready / Scheduled + Dispatch date*; Transport ("e.g. KPN Travels, Erode"); Delivery place (optional, hint "Leave blank to use the party's address"); Remarks for the mill; TotalsBlock.
- Submit "Submit for approval" → placedBy "{salesperson} ({role label})" → toast "{ORD-id} raised — awaiting admin approval".
- **(fix)** Attach the best proforma offer. Colour, size and GSM are no longer chosen when ordering (see D28); each fabric line is just the quality, cut and metres.

### 2.8 OrderDetail (A:1230-1574)
- Header row: back "All orders", `orderRef`, "LR {lr}", status Chip, "Partially approved" (warn), "Proforma payment"/"Normal payment", "Placed by {placedBy}", TagBadges + "Add tag"/"Edit tags" (canTag); right: "Tally invoice {id}" or "Invoice copy raised".
- Left: line items (struck through when rejected; "{color} · {size} · {gsm} GSM · {shortNo}" + tan/cut; reject reason; "{qty} m × ₹{price}" and amount) with TotalsBlock (proforma applied when relevant; **CGST and SGST rows are not shown on this screen** — Subtotal, discounts, Taxable value, Total only). Actions card (see §3.2), and while the request is open the card carries an error callout when the party's ledger cannot answer for the books: heading "This request waits on the party's ledger in Tally" over one line per outstanding issue, and both **Approve order** and **Partial approval** are disabled until they clear. "DOCUMENTS & EDITS": Print order; Edit order lines; per slip "Edit / print PS-x" or "Open PS-x"; "Add packing slip"; per completed slip "Print proforma · PS-x" / "Download proforma · PS-x"; per invoice "Tally invoice INV-x" + "Print INV-x" or "Review / edit copy · PS-x" + "Print copy · PS-x"; empty text "Invoice documents appear once a copy is raised against a packing slip." Rejection / hold reason boxes.
- Right: "Customer & agent" (contact · mobile, agent · territory, **GST no.** and **Phone** as this order booked them — `bookedGstNo`/`bookedMobile`, the party's Tally values copied at approval, so a later ledger correction never restates a printed document, with "—" while the request is unapproved — Ship to); **"Dates"** (Requested on = `placedAt`; **Order date** = `orderedAt`, or "Set when the request is approved" while it is still a request; the scheduled dispatch day and expected delivery stay under Fulfilment, and Tally's voucher date is its own record on the Sales Order card); "Fulfilment details" (delivery type, scheduled dispatch, expected delivery, transport, delivery place, customer remarks); **"Tally sales order"** (badge "Not sent" / "In Tally"; before approval, or when rejected, cancelled or on hold, the text "Goes to Tally as a Sales Order once Admin approves it. Nothing is sent before approval."; once sent: Voucher "Sales Order", Voucher no. (Tally), Order no. (Tally), Transporter name, Delivery place, Line / Agent name, Sent time and the Narration; badge "Held back" with the reason when a product is not linked to a Tally item); "Packing slips" (badge "Cut {n} m", list, empty "No slip raised yet. Packed metres routinely differ from ordered metres — the invoice follows the slip.", "Fill packing slip", "Add another packing slip", footer "Ordered {n} m · Packed {m} m"); "Order timeline".
- Edit lines modal ("Edit {orderNo}", w 560): info "Quantities and rates can be corrected while the order is live. If an invoice already exists it is restated from the packing slip automatically."; per line Quantity, Rate, Line value; Cut length (hint "Optional — blank means no cut instruction") → timeline note "Order edited" → "Order updated".
- **(fix)** Quantity and rate must be above 0, and a blank cut length clears the instruction as the hint says (the prototype keeps the old one, A:1542).
- LR modal: "Enter LR number from Tally", label "LR / docket number", CTA "Mark dispatched".
- **(fix)** Direct-party orders (no agent) must render (the prototype crashes).

### 2.9 Tags (A:1575-1627)
- TagBadge: `/urgent|hold/i` → err tone; others `kpiIconBg`/`kpiIconFg`; Tag icon.
- TagModal ("Tag {orderNo}", w 440): note "Internal only — tags help the office manage the order and are never shown to the party or agent."; presets Urgent order, Priority party, Hold dispatch, Follow up + custom ("e.g. Export lot"); "Save tags" → "Tags saved — a, b" / "Tags cleared".

### 2.10 ProformaVerifyModal, ReasonModal, PartialModal (A:1628-1709)
- ProformaVerify ("Confirm proforma advance", w 440): KVs Order, Advance expected, Proforma offer; Payment method (default Bank Transfer), Reference no.* ("UTR / UPI ref"), Amount received (₹)*, Notes → order Payment Confirmed, note "{method} {ref} — ₹{amount} received" → "Advance payment confirmed — order moves to packing".
- ReasonModal (w 440): required textarea ("A reason is required"; placeholder "e.g. Requested shade unavailable until next dye lot").
- PartialModal ("Partial approval", w 580): "Approve or reject each line. Rejected lines need a reason the customer will see."; per line Seg Approve/Reject + reason; CTA "Confirm decisions" or "Reject entire order" → "Partially fulfilled — ready items released" / "All lines rejected — order rejected".

### 2.11 Packing (A:1922-1992), PackingSlipEditor (A:1994-2413)
- KPIs: Awaiting packing (# Approved), Draft slips, Metres packed.
- Filters: search "Search slip, serial or order"; party; status (Draft/Completed); DateRange. Dispatch roles: "+ New slip for order…" **(fix: same statuses as OrderDetail)**.
- Table (minW 1020): Slip no. · Serial · Date · Order · Party · Packing · Qualities · Pieces · Total metres · Status (Completed ok / Draft warn) · chevron.
- Editor (w 1080, "Packing slip PS-x" / "New packing slip PS-x"): info strip (order, party, ordered metres, cut length, "Grey cells calculate themselves · sort numbers are internal and never printed").
  - White paper (not themed): masthead (logo 44, "PACKING SLIP" tab, "GST NO : …", seller name/address/phones, "G.K. JAIN" seal).
  - Row 1: Date, Serial No., Shift (A/B/C), Category, Type of Bale (Full/Half/Mini), Type of Packing (Bale/Roll/Than/Loose Pack/Carton), F & R Group.
  - Row 2: Collector No., Excise No., T. Pieces (calc), Total Length in Mtr. (calc), Sq. Mtr. (calc = metres × 1.15), Nett Wt., Gross Wt.
  - Row 3: Contract No. (order no., calc), "Sampel Length in Metres" (as printed), Flags, Fents / Rags, Description.
  - Page bar "Serial No. X · Page [1][2]…", "+ Page n+1", "Qualities a–b of N · max 20". 4 quality columns per page: Sort No. chips (+ sort input), Quality ("Product · shade"; picking an order quality auto-fills its rate), Rate /m, Tot. Mtrs. (+ per-sort breakdown), 20 piece slots (1–10, 11–20) each with sort select + metres.
  - Totals strip and "For {SELLER.name}" / "Prepared by / Verified by / Authorised Signature".
  - Footer: Close; Print slip (N pages); Print proforma / Download proforma; Delete (draft only: "Delete packing slip?"); Save draft; Complete packing (needs ≥1 piece → order Approved → Packed, note "Packing slip PS-x completed", toast "Packing completed — N pieces, M m").

### 2.12 Samples (A:2414-2495)
- KPIs: Open requests, Sent this quarter **(fix: date-filtered)**, Qualities requested.
- Filters: search; agent; status.
- Table (minW 1000): Sample no. · Raised (date + raisedBy) · Requested for ("Self · {agent}" or customer) · Agent / Direct · Fabrics · Remarks (opens "Remarks · {id}") · Status · Actions (Requested→Approved→Dispatched→Closed; Reject while Requested).

### 2.13 Pricelists (A:2496-2592)
- KPIs: Open requests, Sent this quarter, Qualities priced. "Print current pricelist".
- Table: Request no. · Raised · Requested for · Agent · Categories ("All categories" if none) · Remarks · Status · Actions (Requested: "Print for {name}", "Mark sent", "Reject"; Sent: "Close"). Toasts "Pricelist marked sent to {who}" / "Request closed".
- **(fix)** "Mark sent" attaches the generated pricelist PDF for the requester.

### 2.14 Invoices (A:2593-2654), InvoiceDrawer (A:2655-2872)
- Tally-sourced invoices only; badge "N office cop(y/ies) held on their orders"; info "Final GST invoices are fetched from Tally — this book shows nothing the app generated itself."
- Filters: search; customer; agents; payment status; payment mode; DateRange.
- Table (minW 1000): Invoice · Date · Customer · Order · Total · Paid · Payment status · Reminder (ReminderPill or "Off") · chevron. Empty "Invoices appear here once they are raised in Tally and synced."
- Drawer (w 880): title "Invoice {id}" (sub "Order … · date · synced from Tally") or "Invoice copy · {orderId}" (sub "… office copy for drafting — the numbered GST invoice is issued from Tally"). Footer: pay chip, Edit, Download **(fix: real PDF)**, Print. Badges "Built from packing slip"/"Built from order lines", "Proforma N%", "Edited {fmtDT}".
- Yellow paper (`#FBF3C4`, calc `#F3E79A`): tab PROFORMA INVOICE / COPY INVOICE; head grid INVOICE No., DATE, No., Drawee M/s, Transport, Booked to, Address / GST No., LR No., Agent **(fix: Transport / Booked to / LR persist)**; goods table S. No. · L. No. · Metres · Order No. · Description of Goods · Bale No. · Pieces · Total Metres · Rate (Rs./Ps.) · Amount (Rs./Ps.); totals Goods value, Volume discount, Proforma advance, Taxable value, CGST, SGST, GRAND TOTAL, Paid, Balance due, "As ordered (variance)".
- **Narration** (below the totals, on screen and in print): the order's Fulfilment details (delivery type, scheduled dispatch, expected delivery, transport, customer remarks) followed by the volume discount and the proforma advance discount, joined with " | ". It is the same text sent to Tally. Omitted when the order has none of these.
- Edit modal ("Edit {id}", w 420): CGST, SGST, Invoice total, Note → "Invoice updated" **(fix: persisted and shown; restatement flags for review)**.

### 2.15 Payments (A:2873-2996), VerifyModal (A:2997-3030)
- A payment recorded here is posted to Tally as a Receipt voucher and shows "Posted to Tally" on the invoice's payments list; receipts entered in Tally come back into the app (§3.6).
- KPIs: Total outstanding, Awaiting verification, Verified / closed.
- "Pending verification queue" (Tally invoices not Verified/Closed): "Customers pay outside the platform — record and verify the receipt here. No payments are collected in-app."; Fully Paid → "Mark verified" (confirm "Confirms ₹{paid} received against {id}. The customer sees the invoice as Verified."); else "Record payment". Empty "Queue is clear".
- "Verified & closed": Verified → "Close" ("{id} will be marked Closed and archived.") → closes the order.
- "Payment records" table: Invoice · Customer · Agent · Method · Reference · Amount · Received on · Invoice status.
- VerifyModal ("Record payment — {id}", w 460): KVs total and balance; Payment method, Reference no.* ("UTR / cheque / UPI ref"), Amount* (≤ balance: "Amount exceeds balance of ₹X"), Notes → "Marked fully paid — outstanding updated" / "Marked partially paid — outstanding updated".

### 2.16 Notifications (A:3032-3124)
- Compose: Audience (All Customers, All Agents, All Direct Parties, Selected agents, Selected customers, Specific segment: Overdue > 30 days / Erode / Tirupur / Salem / Coimbatore territory); Type (New Product, Offer, Price Update, Order Update, Invoice, Outstanding Reminder); Title* ("e.g. New shades in Rayon Slub"); Message*; "Send notification" → "Notification sent to {audience}".
- History: Export; search; type and audience filters; rows with type icon tile, title, type + audience badges, body, time.
- **(fix)** Recipients are stored and every audience is delivered (push + in-app) with read state.

### 2.17 Reports (A:3126-3187)
Seg tabs, card "{tab} report — FY 2026–27", Export: Sales (TrendLine area h260), Product (BarsC horizontal), Customer (table: Customer, Agent, Orders, Order value), Agent (BarsC), Outstanding (table: Customer, Agent, Invoices, Outstanding), Revenue (BarsC), Order Status (DonutC by status colour), Customer Purchase (customer select + TrendLine). **(fix)** Real data.

### 2.18 Tally (A:3189-3280)
- Connection settings: Tally server URL, Sync user, API key, "Auto-sync every 30 minutes" toggle ("Invoices, payments and ledgers"), **Seller ledger (sales ledger)** select with a "Fetch" button — the options are the ledgers read from Tally, never typed, and the Sales Orders post against the chosen one; a read-only **Seller details** card (company, address, GSTIN, phone, email, badge "Read from Tally") refreshed by the same Fetch button; "Sync now" with step labels "Connecting to Tally server…", "Fetching ledgers and stock categories…", "Exchanging sales orders and receipts…", "Pulling GST invoices for packed orders…", "Pulling ledger balances…", "Updating stock items…", "Last synced {fmtDT}".
- **Data direction** card (above the sync log): Orders, Payments and Stock categories "Two-way ⇄"; Products "App → Tally"; Stock item list, GST invoices, Sales ledger, Stock quantity and ledger balances "Tally → App". See §3.6.
- Sync log table: Time · Type · Records · Duration · Status. Error log: "Payment status syncs automatically; when a voucher fails, retry it or post the value manually here." Time · Reference · Error · Status · Fallback (Retry / Enter manually).
- **(fix)** Real connector commands and status, key rotation, real retry/manual posting, settings saved with a button:
  - URL and sync user save with "Save settings" / "Discard", shown once a field changes (D20).
  - API key: masked, with the issue date and last four in the hint; "Generate key" / "Replace key" (Admin) confirms, then shows the key once in the credentials dialog ("Connector key").
  - "Sync now" queues a command for the connector; the bar reads "Waiting for the Tally PC to pick this up…", then the connector's steps ("Connecting to Tally server…", "Pulling GST invoices for packed orders…", "Pulling receipts and ledger balances…", "Updating stock items…"). The toast: "Tally sync completed — {n} invoice(s) pulled, order(s) moved to Invoice Generated", "Tally sync completed — {n} records updated" or "Tally sync failed — {reason}".
  - Under "Last synced", the connector's status: online (with the company), offline since, or Tally not answering.
  - Error log: "Retry" replays the voucher Tally sent; "Enter manually" opens the invoice form (figures, transport, LR, PDF) for an invoice, "Record payment" on its invoice for a receipt, otherwise "Mark resolved".
  - OrderDetail: "Sync with Tally now" (Tally menu) and "Enter invoice manually" (verify-payment right) beside the Tally note once a slip is completed.

### 2.19 Offers & reminders (A:3282-3374)
- Proforma offers table (label + note, Min order value, "n% off", Active toggle, Edit/Delete) + "How proforma pricing works" card. Offer modal: Offer name*, Minimum order value, Discount %, Note ("Shown to the customer"), Active ("Available at checkout"/"Paused").
- Payment reminders: "Send payment reminders" toggle ("Countdown shown to customers on each invoice"), "Credit period (days after invoice)" (hint 'Customers see "3 days left", "1 day left", then a due notification.'), "Save reminder settings", live preview of 4 open invoices.

### 2.20 Audit (A:3376-3453)
- Seg "Change log" / "Login & location log".
- Change log: filters search/module/action, Export, note "Every create, update, delete and status change in the admin portal is recorded automatically — N entries."; columns When · User · Role · Module · Action · Reference · Old value · New value (action tone: Delete/Reject/Cancel err, Create/Approve/Verify/Confirm ok, else info).
- Login log: filters search/role, note "Sign-in time and location are captured for every agent and customer, so unusual access can be spotted early."; columns When · User · Role · Login ID · Device · IP · Location · Result (flag warn / Success / Failed).

### 2.21 Staff users (production addition, A1)
- Route `/staff`, admin only, in the Insights & system group. Built like Agents from the same components.
- Toolbar note "Office logins for the admin portal. Each role opens only its own modules." + "Add staff user".
- Table: Staff member (avatar, name, email) · Role · Last sign-in ("Never" until the first) · Status (Active/Inactive, plus
  "Password change due" while a temporary password is unused) · Actions (Edit, Reset password, Deactivate/Activate; no
  deactivate on your own row).
- Staff modal (w 440): Full name*, Email* ("Used to sign in to the admin portal"), Role* (the role's description as the
  hint; locked on your own account). "Create & generate login" issues a temporary password in the credentials dialog.
- Salespersons card: the names the office picks when placing an order for a party; add, rename, activate/deactivate.

### 2.22 Companies (production addition, A11)
- Route `/companies`, admin only, in the Insights & system group (icon Landmark), after Tally Integration.
- Note: "Companies appear here once the Tally connector finds them loaded in TallyPrime. Switch on those the platform
  works with; each keeps its own catalogue, orders, invoices and letterhead."
- Table: Tally company (and its printed name) · GSTIN · State · In Tally (Loaded / Not loaded, Default) · Last sync ·
  Waiting for Tally (queued writes) · Actions (Edit; RefreshCw "Read the whole book again" on an enabled company; switch on/off, fixed for the default company).
- A company switched on before its whole book was read sweeps it on its own: its next sync reads invoices, payments and
  parties from the first day of its Tally books. "Read the whole book again" asks for that sweep by hand (confirm: "Read
  the whole book again?", body "{name}'s invoices, payments and parties will be read again from its first day in Tally.
  Nothing is written into Tally."); it queues nothing for Tally.
- Company drawer (w 560): "Work with this company" and "Default company" toggles; Letterhead (name as printed*, office
  line, address, GSTIN, phone, mobile, office mobile, email, jurisdiction line), blank fields starting from Tally's
  company details; Tally ledgers for Sales Orders (sales, discount, CGST, SGST ledgers and the party group).
- Customers drawer: a Companies section (company → agent there or "Direct party", "In Tally" / "Not in Tally yet") and
  "Manage companies" (tick each company, choose the agent there, link a party read from that company's Tally). A
  company the customer has orders or invoices in can't be removed. Add customer can "Start from a Tally party".
- Agent detail: a Companies card choosing the companies the agent works in (at least one; one where the agent still
  has customers can't be removed).
- Tally screen: runs, errors, Sync now and last sync belong to the company being worked in; the connector line adds
  whether that company is loaded in TallyPrime, and "N changes waiting to reach Tally" shows queued writes. Retry on a
  refused write queues it again. A write Tally refused for a master it hasn't got keeps Tally's own words, which name the
  missing group, category, item or party: the platform queues that master and tries the record again behind it, and where
  the platform has no such category to send, the message says to add it on the Categories screen first.

### Routing notes
- Agent detail is its own route, `/agents/[id]`; "All agents" returns to the list.
- The customer drawer follows `?c=<id>`, so a customer can be linked to and survives a reload.
- The admin sidebar profile has a key icon for a voluntary password change (`/account/password`, with a Back button).
- Order requests (`/requests`) and Orders (`/orders`) share the detail route `/orders/[id]`. "All orders" returns to the
  screen the order came from: `?from=requests`, or `?from=customers`, which reopens that customer's drawer and keeps
  Customers highlighted; Finance, with no Orders menu, opens orders only that way.
- Lists keep their search and filters while you visit a detail and come back, as the prototype's mounted lists do; a
  new sign-in starts them afresh.
- The invoice drawer follows `?inv=<id>` and the packing-slip editor `?slip=<id>` (`?slip=new&order=<id>` for a new
  slip), on Invoices and Packing and on the order detail, where `?from=` is kept.
- Documents open in their own tab at `/print/{order|proforma|invoice|packing-slip|pricelist}/<id>` (`?slip=` for a
  proforma, `?categories=` for a pricelist), which prints the API's page; the browser's dialog also saves it as a PDF.

## 3. Lifecycles

### 3.1 Order statuses (K:156-172)
- Normal: Pending Approval → Approved → Packed → Invoice Generated → Dispatched → Closed.
- Proforma: Pending Approval → Approved → Packed → Proforma Invoice → Payment Confirmed → Invoice Generated → Dispatched → Closed.
- Branches: Rejected, On Hold, Cancelled. Every change appends `{state, at, note}` to the timeline.

### 3.2 Transitions (A:1299-1384 + P reducer)

| From | Action | Gate | Result / note |
|---|---|---|---|
| (new) | customer app, agent app, PlaceOrderModal | – | Pending Approval; note "" for customers else "Placed by {placedBy}" |
| Pending Approval | Approve order | approve; the party's Tally ledger must hold a valid GSTIN and a 10-digit phone, and the party must still be assigned to this company | Approved; stamps the order's own date (`orderedAt`, once — a re-approval after a hold keeps the day it began) and snapshots the party's GSTIN and phone on it |
| Pending Approval | Partial approval | approve; the same party gate | Approved + partial (or Rejected when all lines rejected: "All lines rejected: …"); dated and snapshotted the same way |
| Pending Approval | Put on hold (reason) | approve | On Hold |
| Pending Approval | Reject order (reason) | approve | Rejected |
| Rejected | Re-request | approve | back to Pending Approval, whole, as one request ("Request re-requested — awaiting approval"); nothing sent to Tally |
| Pending Approval | customer Cancel | customer | Cancelled ("Cancelled by customer") |
| Pending Approval | customer Edit order | customer | back to cart **(fix: keeps its number)** |
| On Hold | Resume approval | approve | Pending Approval ("Resumed from hold") |
| On Hold | Reject order | approve | Rejected |
| Approved | Complete packing | dispatch | Packed ("Packing slip PS-x completed") |
| Packed (normal) | Generate invoice copy for PS-x | dispatch / verifyPayment | status unchanged ("Invoice copy raised from PS-x (office use)") |
| Packed (proforma) | Raise proforma for PS-x | verifyPayment | Proforma Invoice ("Proforma invoice raised for PS-x — awaiting advance") |
| Proforma Invoice | Record payment receipt | verifyPayment | Payment Confirmed |
| Packed (normal) / Payment Confirmed | Tally invoice synced | – | Invoice Generated ("Invoice INV-x generated in Tally — pulled by sync") **(fix: proforma orders wait for Payment Confirmed)** |
| Invoice Generated | LR entered | dispatch | Dispatched ("LR {lr} entered in Tally") |
| Dispatched | Close order | verifyPayment | Closed |
| Invoice Generated / Dispatched | Invoice closed in Payments | – | Closed ("Payment settled & verified") |

### 3.3 Invoices
- Office copy (`generateInvoice`, P:175-200): source app, priced from one slip, advance copied as a payment, status unchanged, never in the invoice book or outstanding.
- Tally invoice (`tallySyncInvoices`, P:203-227): source tally, all completed slips priced, advance copied, order → Invoice Generated.
- Invoice = packing slip priced at catalogue rates (`invoiceRows`/`invoiceFigures`, K:684-781); lines merge per quality; rate = weighted average.

### 3.4 Payments
Pending Payment → Partially Paid / Fully Paid → Verified (only when Fully Paid) → Closed. Methods: Bank Transfer, UPI, NEFT, RTGS, Cheque, Cash. Modes: Normal, Proforma.

### 3.5 Audit (P:12-76)
Modules Products, Categories, Agents, Customers, Orders, Invoices, Notifications, Offers, Packing slips, Sample requests, Pricelist requests, Tally Integration, Settings. Verbs from `AUDIT_VERB` (e.g. approveOrder "Approve", setLR "LR entered — dispatched"). Production writes audit rows in the same transaction as the change.

### 3.6 Tally hand-off (orders, payments, ledgers)

**Which Tally voucher.** An approved order is created in Tally as a **Sales Order** voucher. It is not posted as a Sales voucher: the numbered GST sales invoice is still raised in Tally later and pulled back (§3.3).

**When.** Only on approval (full or partial). A Pending Approval, On Hold, Rejected or Cancelled order is never sent. After a partial approval only the approved lines go. Editing the lines of an order that is already in Tally re-sends the voucher (the log shows "Sales order (updated)").

**Numbers.** The app's order number (`ORD-1042`) is written to the **Order no.** field in the Sales Order's header. Tally otherwise fills that field with the voucher number (seen on the client's Tally: voucher `No. 1/26-27`, `Order no. 1/26-27`). The voucher number itself is generated by Tally's auto-numbering and stored back on the order as "Voucher no. (Tally)". If a company's Sales Order voucher type has auto-numbering switched off, the app numbers the voucher itself as `{sequence}/{financial year}`, e.g. `1/26-27` (April–March, IST, sequence restarting each year). The setting is `tally.voucherNumbering` (`auto` | `app`).

**Tally screens filled from the app** (the Order Details and Dispatch Details popups of Party details, confirmed against the client's Tally). Filled on every send:

| Tally screen | Field | Source in the app |
|---|---|---|
| Voucher header | Order no. | Order number |
| Dispatch details | Transporter name | Fulfilment details → Transport (blank for "No preference" and "Customer pickup at mill") |
| Dispatch details | Delivery place | The delivery place typed on the order (customer, agent or office checkout); when blank, the party's address |
| Dispatch details | Line / Agent name | The order's agent (blank for a direct party) |

**Missing masters.** An approved order never waits on a product: the connector links the party ledger and writes any stock item Tally does not have yet first, then the Sales Order. If Tally refuses it, the Tally card shows "Held back" with Tally's reason and the order is retried from the Tally screen's error log. A customer's ledger is never a master the platform invents: every customer is linked to a Sundry Debtor Tally reported, so the queue only re-points the order at the ledger the books already hold.

**Narration.** One line, " | " separated: Delivery type, Scheduled dispatch, Expected delivery, Transport, Customer remarks, Volume discount (n%), Proforma advance discount (n%). The fields come from the order's Fulfilment details. The identical text is printed as Narration on the app's invoice.

**Ledgers the voucher books to.** Every amount a Sales Order carries goes to the ledger the office named for it in that company's Tally settings — sales, discount, CGST, SGST, IGST — and the platform never fills a blank with a guessed name. An order that owes money on an amount with no ledger named for it is not sent: the queue holds it, and the Tally screen's error log shows it as "{ORD}: This company's Tally settings name no {discount, CGST and SGST} ledger, and the order owes money on it. Name the … ledger there before the Sales Order can be written.", with Retry once the name is set. A zero amount on a blank ledger is no reason to stop a voucher. So an intrastate order never books tax to a ledger nobody chose, and an interstate order waits until the office names the IGST ledger their Tally actually uses rather than booking it to a guess.

**Which date the voucher carries.** The order's own date (`orderedAt`, the approval) is what the platform lists, filters, prints and reports on. The Sales Order written into Tally still carries the day the request was raised as its voucher `DATE`, since that is what the client's books already hold for the orders synced so far; moving it is a client question (Q14 in deviations), not an assumption.

**Seller ledger and seller details.** The sales ledger for the voucher (the client's Tally shows "Intra State Sales") is read from Tally: the ledger list is fetched and the selection is saved in Tally Integration. The seller's own details printed on every document (company name, address, GSTIN, phone, email) are also read from the Tally company master instead of being hard-coded; only the jurisdiction line and the office mobile numbers stay as app settings. Party ledger = the customer's business name; stock items = product names; rejected lines are never sent.

**Direction.** Orders, payments, stock categories and a product's Tally details (Sort no., Wth, Under, Category, Price, Stock benchmark) are two-way. The rest is one-way:

| Data | Direction |
|---|---|
| Customers (party masters) | Tally → App. The office adds the Sundry Debtor in Tally; the platform links it and gives it a login. Its name, GSTIN, phone and address then follow every sync of that ledger, and there is no route — screen or API — that rewrites them from the app. An order keeps the GSTIN and phone as its approval found them, so a later correction in Tally does not restate what was already printed |
| Orders (Sales Orders) | App ⇄ Tally. App → Tally on approval. Tally → app: voucher number, edits, cancellation. If both sides changed since the last sync, Tally (the book of record) wins and the app's edit is flagged for review |
| Payments (Receipts) | App ⇄ Tally. A receipt is the same receipt when it has the same Tally voucher GUID, or the same invoice, reference and amount, so nothing is posted twice |
| Products (Sort no., Wth, Under, Category, Price, Stock benchmark) | App ⇄ Tally. App → Tally writes Sort no. to the item's Sort No., Wth to its Dimension, the benchmark to its Re-order Level, the Under group to its parent, Category to its Category and the product's price to the rate these books hold for the item — its own selling price, or the price level the platform last wrote it under. A Tally whose item masters showed no rate list gets no rate written, and one with no benchmark field gets none written either. Short number and the accountant's Part No. are never sent. Tally → app reads the same fields back where that Tally's item record carries them; a non-blank Sort No., Dimension, Re-order Level or rate in Tally replaces the catalogue's. TallyPrime's standard item record has neither extra field, so there the platform's values stand |
| Stock item list | Tally → App (Tally's stock items become products) |
| Stock categories | App ⇄ Tally. A category added or renamed in the app becomes a Tally stock category; a rename or deletion in Tally comes back, and products filed under it follow the name |
| GST invoices, Sales ledger, Seller details, Stock quantity and ledger balances | Tally → App. The quantity is Tally's closing balance for the item the product is linked to (its stock GUID, or any of its names where no link was written), and the stock status is read off it: Out at nothing, Low below the product's benchmark, otherwise In. The office's own status select no longer overrides it. A Sales Order does not reduce the balance; a delivery note or invoice raised in Tally does |

Where it lives: the order, payment and product pushes are built in `apps/api/src/modules/tally/tally-push.service.ts` through the Tally outbox, and written by `apps/tally-connector` (`salesOrderXml`, `receiptXml`, `stockItemXml`). The narration and the transporter rule are `tallyNarration` and `tallyTransporter` in `packages/domain/src/tally.ts`, shared by the order screen, the invoice and the push. Payments recorded in the app are queued as Receipts and linked to the receipt Tally sends back by its GUID. Orders edited after they reach Tally are not re-sent: the platform logs a warning for the office to alter the Sales Order in Tally.

## 4. Print documents (A:1714-1921, S:1103-1181)

| Document | Header | Body | Footer |
|---|---|---|---|
| Order form | "ORDER FORM" (jurisdiction, underlined tab) | Buyer / M.D. / M/s / address / GST; Agent / agency / territory / mobile / GST-PAN; Indent No., Transport, Date; grid Sl. No. · DESCRIPTION · Mtrs. · Bale · Ex Mill Rate Rs. · P. · REMARKS; 16 rows | "Buyer's Signature" / "For {SELLER}," |
| Invoice | Yellow pad, "INVOICE" (Tally) / "COPY INVOICE" | INVOICE No., DATE, No., Drawee, Transport, Booked to; grid S. No. · L. No. · Metres · Order No. · Description · Bale No. · Pieces · Total Metres · Rate Rs./Ps. · Amount Rs./Ps. | GRAND TOTAL; "For {SELLER}," / "Authorised Signature" |
| Proforma | "PROFORMA INVOICE" | ORDER No., DATE, Packing Slip; Drawee + GST; Agent / Transport; "Cut : N m per piece · Delivery : mode (date)"; rows per quality | "ADVANCE PAYABLE"; "Raised for advance payment only. This is not a tax invoice — the GST invoice is issued separately from Tally on dispatch." |
| Packing slip | one pad per page of 4 qualities, "PACKING SLIP" + GST | rows 1–3 as on screen; Sort No. printed blank; 10 × [n, metres, n+10, metres] | "Total : {metres} (all N pages)", signatures |
| Pricelist | letterhead "PRICE LIST", "Effective {today}", "Rates ex-mill, GST extra" | per category: Short no. · Quality · Width (the product's Wth) · Rate · GST % | "Volume slabs: 5% above ₹2,50,000 · 3% above ₹1,20,000 · 2% above ₹60,000. Rates subject to change without notice." |

## 5. Business rules and constants
- Volume slabs (K:235): ≥ ₹2,50,000 → 5%, ≥ ₹1,20,000 → 3%, ≥ ₹60,000 → 2%.
- `calcTotals` (K:248-262): rejected lines skipped; GST per product rate, scaled by taxable/subtotal, split CGST = round(gst/2), SGST = rest.
- `withProforma` (K:277-284): extra = round(taxable × pct/100) on top of the slab.
- `proformaOfferFor` (K:269-275): best active offer with subtotal ≥ minAmount.
- Reminders (K:844-853): due = invoice date + reminderDays (30); overdue < 0, urgent ≤ 1, soon ≤ 3, else ok.
- Late payer (K:799-807): ≥ 3 invoices paid after the credit period. `avgPaymentDays` = mean invoice→last payment.
- `metresFor(cut, cutPiece)` = round(cut × cutPiece). `DEFAULT_CUT_LENGTH` = 30. Slip: max 20 qualities, 4 per page, sqMtr = metres × 1.15.
- Units Meters/Kgs; GST 5/12/18.
- Seller (K:469-479): "CENTUARY PROCESSIING MILL (INDIA) PVT. LTD.", Regd. Office "CENTUARY BHAVAN", 19, Thirunagar Colony, 4th Street, Erode – 638 003 (TN), GSTIN 33AACCC6966G1ZM, Phone 0424 - 2211943, 2211963, Mob 94433 63369, 98940 11196, Off. Mob 86678 88296, centuaryprocessingmills@gmail.com, "Subject to Erode Jurisdiction".
- Proforma offers seed: PO1 5% ≥ ₹1,00,000 (active), PO2 7% ≥ ₹3,00,000 (active), PO3 9% ≥ ₹6,00,000 (paused).
- Numbers: ORD-/REQ- (shared digits), INV-, PS-{serial from 506}, SMP-, PL-, AGT-, CUST-.
- **Dates.** A request's day (`placedAt`) and the order's day (`orderedAt` — the approval, written once) are different facts and are never conflated: listings, `DateRange` filters, party history, the order form and the proforma print the order's own day once there is one; the Requests list, the ORD/REQ reference and the financial year stay on the day the request was raised. Tally's voucher date is its own (see §3.6). History booked before the order date was kept falls back to the request day rather than inventing an approval timestamp.
- **What Tally must hold before a request becomes an order.** The party on the request must have, in the platform's own copy of its Tally ledger, a GSTIN matching `\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]` and a phone of at least ten digits (a ledger cut before phones were kept, shown as "—", counts as none). Approval — full or partial — refuses without them, with one message per gap telling the office to correct the ledger in Tally and sync; nothing in CPM edits the master to satisfy it. Neither the party's assignment to the company nor its GSTIN and phone can be supplied by the caller: the check reads the platform's copy, and the values it passes are snapshotted onto the order for its documents.
- **The agency that owns a party.** An order's agent is the agent the party is filed under in that company (`customerCompanies.agentId`), read by the server at placement. A payload naming another agent is refused with "{business} belongs to {agent} in this company. Move the party to the new agent first, then place the order."; the office's own Transfer agent action is what moves a party, and it moves its orders with it.
- **Ledger names are configuration, never a guess.** A Sales Order's discount, CGST, SGST and IGST amounts book only to the ledgers named in that company's Tally settings; an amount with no ledger named is held back and logged for the office to fix (see §3.6).
- **Intrastate or interstate is read off the registration.** `isInterStateSupply` compares the state code of the party's GSTIN with its own seller GSTIN's before anything else, and the delivery place and party address are scanned only when there is no GSTIN to read; the state name written into Tally's place-of-supply is likewise the GSTIN's (`stateNameFor`). No GST rate is computed by the platform anywhere — the tax on a Sales Order is what the office typed, as Tally holds it.
