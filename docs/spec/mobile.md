# Mobile spec — Agent and Customer (from the prototype)

Source of truth: `design/prototype/src/agent.jsx` (A), `customer.jsx` (C), `shared.jsx` (S), `app.jsx` (APP),
`tokens-and-data.js` (D). One Flutter app hosts both portals; the login picks the role. Items marked **(fix)** are
corrected in production — see `deviations.md`.

## 1. Login and session
`LoginShell` (S:1486-1524): logo tile 64 → portal title (h1) → sub (12.5 px) → today's date line (CalendarDays, primary)
→ card with the ID field, Password (with Eye/EyeOff reveal), `extra`, large "Sign in" + ArrowRight, optional helper box
(Info icon) → Woven motif (Professional only) → seller name, address, "GST NO: 33AACCC6966G1ZM".

| | Agent (A:41-47) | Customer (C:29-35) |
|---|---|---|
| portal | "Centuary Agent" | "Centuary" |
| sub | "Field sales for Centuary agents" | "B2B Ordering" |
| userLabel | "Agent login ID" | "Customer login ID" |
| helper | none | "Accounts are issued by your sales agent. Contact your agent for credentials." |
| device string | "Android · Centuary Agent 1.4" | "Android · Centuary 1.4" |

Production: one LoginShell with a Customer | Agent segmented switch that swaps the copy above; real authentication;
first-login password change; logout clears the user's cart, tabs and caches **(fix)**.

## 2. Navigation

### Agent (A:26-71)
Tabs: home (Home, "Home"), products (Package, "Products"), cart (ShoppingCart, "Cart", badge = agent cart line count),
orders (ClipboardList, "Orders"), account (UserRound, "Account").
- Products → AgProductDetail (back keeps search/filters). Orders → AgOrderDetail. Account → AgCustomerDetail (from
  Customers/Outstanding rows) and AgInvoiceSheet (bottom sheet).
- Cart → "Request sent" screen after placing (tab bar stays).
- AlertBell on all five root headers; badge = notifications for agents + my orders in Pending Approval; opens
  AgAlertsSheet.
- Floating "View cart" button on Products when the cart has items.
- Links: Home "New order" → Products; "My customers" KPI → Account; "Orders this month" → Orders; "Pending
  collections" → Account (Customers); product "Add to cart" → Cart; request-sent "New order"/"View orders".

### Customer (C:13-66)
Tabs: home (Home), products (Package), cart (ShoppingCart, badge = cart lines), orders (FileText, "Orders"), account
(CircleUserRound). Tapping a tab returns it to its root.
- Products → CuProductDetail; Cart → CuPlaced after ordering; Orders → CuOrderDetail; Account → Invoices, Outstanding,
  Alerts, Samples (each with back to Account).
- FloatingCartBar only in Modern theme, cart not empty, not on Cart, no product detail open.
- No AlertBell: CuHome has a BellRing icon → Account ▸ Alerts.
- Links: "New order"/"All products" → Products; latest product card → its detail; "Active orders" KPI → Orders;
  "Outstanding due" KPI → Account ▸ Outstanding; "Recent orders" row → the order **(fix: prototype opens the list)**;
  CuPlaced "Track order" → the new order; "Back home" → Home.

### Routes (production)
Each tab is a go_router branch and its details open inside it, so the tab bar stays and the list underneath keeps its
search and filters.
- Customer: `/c/home`; `/c/products` → `/c/products/:id`; `/c/cart` → `/c/cart/placed?id=&ref=`; `/c/orders` →
  `/c/orders/:id`; `/c/account` → `/c/account/{samples,invoices,outstanding,password}` (alerts join in Phase 5).
- Agent: `/a/home`; `/a/products` → `/a/products/:id`; `/a/cart` → `/a/cart/sent?request=&business=`; `/a/orders` →
  `/a/orders/:id`; `/a/account?tab=customers|samples|invoices|outstanding|profile` → `/a/account/customers/:id`,
  `/a/account/password`.
- Sheets (invoice, sample request, pricelist request) open over the tab bar, as the prototype's modal covers the phone.
  "Download PDF" and a sent rate card turn the API's page into a PDF on the phone and open the share sheet.
- "Add to cart" on a product detail goes to that role's cart, as in the prototype.

## 3. Agent screens

### AgHome (A:74-147)
Header: logo, "Centuary Agent", "{name} · {territory}", bell, LogOut.
0. **(production, A11)** Company card above "New order": section title "Company", field "Working in" with the
   companies the agent is assigned to (fixed when there is one). Switching refetches every tab and returns each tab
   to its list; the header carries the company on every call.
1. "New order" (large, full width, Plus + ChevronRight, height 52, font 15) → Products.
2. KPI 2×2: "My customers" (Users; "{active} active"; → Account), "Orders this month" (ClipboardList; "Tap to view
   orders"; → Orders), "Monthly sales" (TrendingUp), "Total receipts" (Banknote; "of {billed} billed").
3. "Pending collections" card: `INR(pending)` in large primary numerals with an IndianRupee tile; dashed divider; top 4
   debtors (business + red "Late payer" badge, amount); empty "All invoices settled — nothing to collect."; footer
   "{billed} billed to {n} part{y|ies} · {received} received · {pending} to collect".
4. "Top customers": top 4 by order value — rank, business, "{n} orders · {city}", `INRc(v)` **(fix: excludes rejected
   and cancelled)**.
5. "Purchase trend": TrendLine h150 area, last 6 months.
**(fix)** "Orders this month"/"Monthly sales" use the current month and real data.

### AgProducts (A:150-210)
Header "Products", sub "Build an order for any of your customers", bell. Filter block: prominent SearchBar "Search
fabrics, short no.", WidthFilter (scrolling), category chips (All + categories; tapping the selected chip clears).
Filter: active only, category, width (the product's own Wth value), search in name + shortNo.
Card (padding 12, tap → detail): 60×60 image, name (13 px bold), "{shortNo} · Wth {wth} · {units}", size badges, price
"₹X/m" (**(fix)** "/kg" for Kgs), right side green "{qty} m in cart" or "ADD".
Empty "No fabrics match" / "Try another search, category or width." + "Clear filters".
Floating button: "View cart — {n} item(s) · {total}" (left/right 14, bottom 82, cart-bar shadow).

### AgProductDetail (A:224-283)
Header back, name, "{shortNo} · Batch {batch}". Image 150; price 24 px + "per metre|kg · +{gst}% GST"; badges "Wth {wth}"
(brand), units, "Batch {batch}"; description; **no colour / size / GSM pickers** (removed — an order line is the fabric, its cut and its metres);
"Quantity" + QtyPanel "Add to cart" → agent cart, toast "Added {qty} m to cart", go to Cart.

### AgCart (A:286-443)
Header "Cart", "{n} line item(s)" / "Empty". Checkout defaults `{customerId:"", remarks:"", transport:"", deliveryPlace:"",
payMode:"Normal", deliveryMode:"Ready Delivery", deliveryDate:""}` **(fix: always initialised)**.
Empty: "Cart is empty" / "Add fabrics from Products to raise an order for a customer." + "Browse products".
1. "Ordering for" card (primary border until chosen): "Select customer"* (error "Choose which customer this order is
   for"; options "{business} — {city}", active own customers). Then Contact, GST no., Outstanding, and a late-payer box
   "Flagged as a late payer — approval may be held".
2. Line cards: 56 px image, name, Ruler (QtyDialog "Edit quantity", CTA "Update quantity"), Trash2 (confirm "Remove from
   cart?", "{name} ({qty} m) will be removed.", toast "Removed from cart"), line detail "{cut}" only (older orders still show their colour · size · GSM)
   + " · {tan} tan × {cutPiece} m" / " · Cut {cutLen} m", Stepper step 50 (0 removes), line total.
3. "Payment mode": "Normal payment" | "Proforma (advance)"; offer box "{offer.label} applies."
4. "Delivery details": Ready delivery box ("Dispatch as soon as the order is approved", "Default" badge); checkbox
   "Schedule delivery for a later date (forward booking)" → "Scheduled dispatch date"* + lock note "Today's prices are
   locked in for this booking."; "Transport preference" (Centuary logistics / Customer's own transporter / Customer
   pickup at mill / No preference); "Delivery place (optional)" (hint "Leave blank to use the party's address"; goes to Tally's Delivery Place); "Remarks (optional)" ("Instructions for the mill").
5. "Summary": TotalsBlock with slab.
Sticky button: disabled until a customer is chosen (label "Select a customer to continue") and a date is set when
scheduled **(fix: explain the missing date)**; else "Send order request — {total}" → confirm "Send this order request?"
("Request for {business} — {total} — goes to Centuary admin for approval.") → placed by the agent's name → Request-sent
screen: green check, "Request sent", "For {business}", "Request number {REQ}" **(fix: shows the REQ number)**, "Centuary
admin will review it and issue an order number on approval.", buttons "New order" / "View orders".

### AgOrders (A:446-486)
Header "Orders", "{n} for your customers", bell. SearchBar "Search order, request or customer". Status chips All +
flow states **(fix: plus Rejected, On Hold, Cancelled and proforma states)**. Row: ClipboardList icon, ref, "{business} ·
{date}", value + chip. Empty "No orders match" / "Try another status or clear the search." + "Clear filters". **{date} is
the order's own day** — the approval — falling back to the day the request was raised while it is still waiting.

### AgOrderDetail (A:488-544), read-only
Header back, ref, "{date}" + " · LR {lr}" — the order's own day once approved, the request day while it waits. Badges: status,
"Partial", pay mode. Party card titled with the customer's business: Contact "{contact} · {phone}", GST no. and Ship to, where
the phone and GSTIN are **as this order booked them** (`bookedMobile`, `bookedGstNo` — the party's Tally values copied at
approval, or "Not held in Tally" while the ledger has none), not as its ledger stands today. Items with rejected styling and
TotalsBlock. "Fulfilment" (Delivery type, Scheduled dispatch, Cut length, Transport, Remarks, **Requested on** `{placedAt}`,
**Order date** `{orderedAt}` or "Set when the office approves"). "Status timeline" (compact). **(fix)** Reject/hold reason boxes
shown as for customers.

### AgAccount (A:547-702)
Header logo, "Account", "{name} · {territory}", bell, LogOut. Segments: Customers | Samples | Invoices | Outstanding |
Profile.
- Customers: note "New customer logins are created by Centuary admin. Ask the office to onboard a party."; rows avatar,
  business, "{city}" (+ " · Inactive"), outstanding, chevron; search "Search customers".
- Samples: AgSamples.
- Invoices: filters customer, status (PAY_FLOW), DateRange, search "Search invoices"; rows ReceiptIndianRupee, id,
  "{business} · {date}", total + pay chip → AgInvoiceSheet.
- Outstanding: KPIs Outstanding, Receipts, Avg. outstanding days ("Credit period {n} days"), Late payers ("3+ late
  invoices"); rows per customer with amount, "avg {n} days", ReminderPill → AgCustomerDetail. Empty "Nothing
  outstanding" / "All your customers are settled."
- Profile: avatar, name, "{loginId} · {territory}"; "Agency details" KVs. Production adds "Change password".

### AgInvoiceSheet (A:703-735)
Bottom sheet "{invoice id}": seller box; Billed to, GST no., Invoice date, Linked order; "GST breakdown" TotalsBlock,
Paid, Balance; pay chip + ReminderPill; "Download PDF" **(fix: real PDF)**.

### AgCustomerDetail (A:736-785)
Header back, business, "{loginId} · {city}". Badges Active/Inactive, "Late payer · {n} invoices". KPIs Orders,
Outstanding. "Profile" (Contact, Mobile, GST no., Address, Avg. payment days). "Top products by metres" (top 5). "Order
history" rows.

### AgAlertsSheet (A:788-823)
"Alerts" sheet: "Announcements" (icon per type: New Product Package, Offer BadgePercent, Price Update IndianRupee, Order
Update ClipboardList, Invoice ReceiptIndianRupee, Outstanding Reminder AlertTriangle) + "Customer activity" (latest 5
orders). **(fix)** Real audiences and read state.

### AgSamples (A:826-929)
Buttons "Request a sample" (FlaskConical) and "Request pricelist" (FileSpreadsheet). Lists "Sample requests" and
"Pricelist requests" with chips; empties "No sample requests" / "Ask the mill for a swatch before your customer commits
to a bulk order." and "No pricelist requests" / "Ask for the current rate card for yourself or a party."
- Sample sheet: "Requesting for"* (Self or an active customer), "Fabrics"* (multi-select, hint "Pick as many
  qualities as you need — search by name"), "Notes" ("Why the buyer needs this
  swatch") → "Sample request {id} sent".
- Pricelist sheet: "Requesting for"*, "Categories" (hint "Leave empty for the full rate card"), "Notes" → "Pricelist
  request {id} sent".

## 4. Customer screens

### CuHome (C:164-215)
Header logo, "Centuary", "B2B Ordering", BellRing, LogOut. "Namaste, {first word of contact}"; "New order"; Modern
banner ("VOLUME OFFER" / "Save up to 5% on orders above ₹2.5L" / "Slab discounts apply automatically in your cart.");
KPIs "Active orders" (Package, "Tap to track") and "Outstanding due" (IndianRupee, "Tap for details"); "Latest products"
(horizontal ProdCards, "All products →"); "Recent orders" (first 4).

### ProdCard / QuickAdd (C:115-161)
Image 86 with Modern ribbon "SAVE {slab}% ON VOLUME"; size + unit badges; name (2 lines); "{n} shades · {gsm} GSM";
price + "/metre · +{gst}% GST" **(fix: unit-aware)**; ADD (opens detail) or compact Stepper (step 50; 0 removes)
**(fix: multi-variant products)**.

### CuProducts (C:218-250)
Header "Products", "Prices per metre, GST extra". SearchBar, WidthFilter, category chips; 2-column grid.

### CuProductDetail (C:251-311)
As the agent detail; price line "+{gst}% GST at checkout"; adds to the customer cart.

### CuCart (C:314-444)
Header "Cart". Empty "Your cart is empty" / "Browse the catalog and add fabrics to order." Line cards (remove body
"{name} ({qty} m) will be removed from your cart."; **(fix)** stepper at 0 removes). Next-discount nudge "Add {amount}
more to unlock {pct}% volume discount". Payment mode with offer box ("{offer.label} applies — pay the full advance now
against a proforma invoice.") or "No proforma offer applies yet — minimum order value {min}. You'll still pay 100% in
advance against a proforma invoice." Delivery details (lock note "…locked in for this booking, even if rates rise before
dispatch."; remarks "Remarks for Centuary (optional)", "e.g. Pack in 2 rolls, deliver after 10am"). Summary. Footnote
"No payment is collected in the app. Pay by bank transfer, UPI or cheque against the invoice." Footer "Place order —
{total}" (red hint when a scheduled date is missing).

### CuPlaced (C:445-461)
"Order placed", "Your order number is {id}", "It is now with Centuary for approval. You can edit or cancel until it is
approved.", "Back home" / "Track order". **(production, A11)** A cart holding fabrics of more than one company is
placed as one order per company and adds "Also placed as {refs}"; the customer app never names a company.

### CuOrders (C:464-502)
Header "My orders", "Track every order to delivery". Chips All + every flow and branch state (selected chip solid
primary). Rows ShoppingCart, ref, "{date} · {n} item(s)", value + chip — the date being the order's own day, the request day
while it still waits. Empty "No orders in this status" + "Show all".

### CuOrderDetail (C:503-586)
Badges status, "Partially approved", "Proforma advance". Rejected box "Rejected by Centuary: …"; hold box "On hold: …".
Pending Approval actions: "Edit order" (→ cart, "Order moved to cart for editing") and "Cancel order" (confirm "Cancel
this order?", "{ref} will be cancelled. This cannot be undone.", "Order cancelled"). Lock note "Approved orders are
locked. For changes, contact your agent {agent} or Centuary admin."** (a direct party's note names no agent: "Approved orders
are locked. For changes, contact Centuary admin."). Items, TotalsBlock with savings banner, **"Booked as"** — the party as this
order booked it, Contact "{contact} · {phone}", "GST no." (`bookedGstNo`, or "Not held in Tally") and Ship to, so what the
office later corrects in Tally cannot restate the paper the party already holds —, **"Fulfilment details"** (Delivery type, Scheduled
dispatch, Cut length, Transport, Remarks, **Requested on**, **Order date** or "Set when the office approves"), timeline.

### CuInvoices, CuOutstanding (C:589-670)
- Invoices: "GST invoices from Centuary"; rows Receipt, id, "{date} · Order {orderId}", total + chip; sheet with seller
  box, TotalsBlock, "Paid so far", "Balance due", "Download PDF" **(fix: real PDF)**.
- Outstanding: KPIs "Total billed", "Paid amount"; highlight "Outstanding amount"; "Invoice-wise status" with
  ReminderPills; "How to pay" with PAY_METHODS badges and "Quote your invoice number in the payment reference. Your
  agent can help with bank details."

### CuSamples (C:673-770)
"Samples & pricelist"; same buttons and sheets as the agent without "Requesting for"; footnote "Samples are dispatched
free of cost. Your agent is notified of every request." **(fix: the agent really is notified)**.

### CuAccount (C:773-818)
Profile card (avatar, business, "{loginId} · Member since {date}", Contact, Mobile, Email, GST no., Address, "Profile
details are managed by your agent."); "Your sales agent" card with "Call" **(fix: `tel:`; direct parties get a Centuary
office card instead of crashing)**; menu Samples & pricelist, Invoices, Outstanding, Alerts; "Sign out".

### CuAlerts (C:819-846)
"Your orders" (latest 3: "{ref} is {status}") and "From Centuary" announcements **(fix: real audiences, read state)**.

## 5. Actions (payloads → API commands)

| Prototype action | API command |
|---|---|
| `cartAdd(item, key)` | `POST /v1/cart/lines`: merges into a line with the same product, variant and cut instruction **(fix: the prototype merges on the variant alone and overwrites the cut)** |
| `cartSetQty(i, qty, key, tan?, cutPiece?, cutLen?)` | `PUT /v1/cart/lines/:id` sets quantity, tan and cut together; the stepper's `PUT /v1/cart/lines/:id/qty` sets total metres, turns a tan line into metres with its cut piece as the cut length, and removes the line at 0 |
| `cartRemove`, `cartRemoveByProduct`, `cartSetQtyByProduct` | `DELETE /v1/cart/lines/:id`; QuickAdd steps the fabric's latest line |
| `setCheckout(cfg, key)` | `PUT /v1/cart/checkout` (the agent's customer is checked against their own parties) |
| `placeOrder({customerId?, cartKey, meta})` | `POST /v1/me/orders` with an `Idempotency-Key` (Pending Approval, REQ/ORD numbers). The apps name no agent: the server files the order under the agent the party is assigned to, so a payload cannot move it to another agency's book |
| `editOrderToCart(id)` | `POST /v1/me/orders/:id/withdraw` → the cart, keeping the number |
| `cancelOrder(id)` | `POST /v1/me/orders/:id/cancel` ("Cancelled by customer") |
| `addSample(s)`, `addPricelist(s)` | create request (SMP-/PL-) |

## 6. Calculations
Cart totals = `calcTotals` with every line approved, then `withProforma` when Proforma and an offer applies. Agent
receipts = `agentReceived` (Tally invoices of the agent's customers). Customer outstanding = Σ max(0, total − paid)
over Tally invoices. Reminder pill from `reminderFor`. Reference numbers from the prototype seed:
- Agent A1 home: 4 customers, pending collections ₹1,18,003; C1 outstanding ₹78,781.
- Cart P1 500 m + P13 600 m: subtotal ₹1,77,800, volume 3% −₹5,334, taxable ₹1,72,466, CGST/SGST ₹8,345, total
  ₹1,89,156; with PO1 5%: taxable ₹1,63,843, CGST/SGST ₹7,928, total ₹1,79,699.

## 7. Mobile UI details
- MobileHeader (S:1009-1029): `headerBg`/`headerText`, padding 6/16/12, `shadow.header`, bottom border only when flat;
  back ArrowLeft 20; logo tile 30; title 16.5 bold; sub 11.
- TabBar (S:1030-1056): icon 21 (stroke 2.4 active / 2 idle), label 10 px, badge top −4 right −10 (primary, 9.5/800,
  min 16×16, 2 px border in the bar colour).
- AlertBell (S:1059-1076): Bell 20, badge 15 px; white badge with red text on solid headers.
- Stepper (S:595-622): step 50, min 0, 34 px buttons on touch; compact form is a solid primary pill.
- QtyPanel (S:1385-1470): Seg "Total metres" ("Total weight" for Kgs) | "Tan × cut piece"; metre mode quantity (default
  500, "Enter the quantity in metres") + optional cut (mill instruction box with Scissors: "Cut every piece to {cut} m.
  Example — {qty} m becomes {n} × {cut} m + one short piece of {r} m."); tan mode Tan (default 4) × Cut piece with a
  total box; "Line value (before GST)".
- Toasts: bottom 84 above the tab bar, 2.8 s. Confirms: centred dialog width 400. Modals on mobile are bottom sheets.
- Status bar follows the header: red with light icons on Modern (solid header), transparent with dark icons on
  Professional.
- Touch metrics: controls 44 px, IconButton 44, stepper buttons 34.
