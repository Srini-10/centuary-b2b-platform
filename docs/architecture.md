# Architecture

The platform is the approved prototype (`design/Centuary_B2B_Platform.html`) rebuilt as production software: the same
UI, copy, flows and numbers, with every demo stub made real. `docs/spec/` holds the per-screen specs extracted from the
prototype and `docs/spec/deviations.md` lists every intentional difference for client sign-off.

## System

```mermaid
flowchart LR
  subgraph Clients
    admin["apps/admin<br/>Next.js 16 · staff"]
    mobile["apps/mobile<br/>Flutter · customers + agents"]
  end
  subgraph Server
    api["apps/api<br/>NestJS 12 on Fastify 5"]
    db[("Supabase Postgres<br/>private app schema")]
  end
  tally["apps/tally-connector<br/>Windows PC beside TallyPrime"]
  admin -- "same-origin /api/* rewrite · HttpOnly cookies" --> api
  mobile -- "HTTPS · Bearer JWT" --> api
  tally -- "HTTPS · connector key" --> api
  api -- "app_api role · RLS" --> db
```

- **The API is the only component that touches the database.** Admin and mobile never talk to Supabase directly; the
  `anon` and `authenticated` roles can read nothing (asserted in `apps/api/test/access.e2e-spec.ts`).
- **One monorepo, two toolchains.** pnpm workspaces + Turborepo run every TypeScript package; a Dart pub workspace (root
  `pubspec.yaml`) holds `apps/mobile` and `packages/cz_ui`. Flutter has its own CI job.

## Shared sources of truth

```mermaid
flowchart LR
  proto["design/prototype<br/>(original JS)"] --> fixtures["domain/fixtures/golden.json"]
  proto --> tokens["design-tokens/tokens.json"]
  domain["packages/domain<br/>enums · rules · formatters"] --> contracts["packages/contracts<br/>Zod"]
  contracts --> api["apps/api<br/>nestjs-zod"] --> openapi["apps/api/openapi.json"] --> dart["mobile lib/core/api/generated"]
  tokens --> css["ui tokens.gen.css / .ts"]
  tokens --> dartTokens["cz_ui cz_tokens.g.dart · cz_icons.g.dart"]
  fixtures --> tsTest["domain parity.test.ts"]
  fixtures --> dartTest["mobile domain_parity_test.dart"]
```

- **Business rules** live in `packages/domain`, ported from the prototype with the same operation order. The API copy
  is authoritative; admin reuses it for previews and a small Dart port (`apps/mobile/lib/core/domain`) prices carts
  live. `scripts/export-fixtures.ts` runs the prototype's own code (IST, frozen clock) to produce `golden.json`, and
  both parity tests compare against it. Example: P1 500 m + P13 600 m totals ₹1,89,156, or ₹1,79,699 with offer PO1.
- **Money** keeps float parity with the prototype: JS `Math.round` semantics (`jsRound` in Dart), no rounding in SQL,
  `numeric(14,2)` read as numbers. **Formatting** avoids `Intl` so web and Flutter print identical strings; business
  time is Asia/Kolkata.
- **API contracts** are Zod schemas in `packages/contracts`. nestjs-zod validates requests, serialises responses and
  emits OpenAPI from a DB-less bootstrap (`pnpm gen`); swagger_parser turns that into the Dart client. Schema ids name
  shared enums (`Role`, `NavKey`, `ErrorCode`), operation ids are the handler names (unique across controllers, checked
  at boot), and every error is RFC 9457 `application/problem+json` with a stable `code`.
- **Design tokens** live in `tokens.json` (two themes × light/dark, scales, status metadata, the icon registry). The
  build loads the prototype's `tokens-and-data.js` in a VM and fails on any difference before emitting CSS variables,
  TypeScript, a Dart `ThemeExtension` and both icon registries.

Generated files are committed; CI regenerates them and fails on drift.

## Auth and sessions

| | Staff (admin portal) | Customers and agents (app) |
|---|---|---|
| Login | email + password | `CUST-`/`AGT-` login ID + password; the ID must match the chosen portal |
| Transport | first-party `HttpOnly` cookies through the Next `/api` rewrite | `Authorization: Bearer` |
| CSRF | `x-cz-client: admin` header + Origin check on cookie requests | not applicable |
| Refresh | `proxy.ts` refreshes server-side before rendering; the client retries once on 401 | `SessionController` refreshes one request at a time; the refresh token sits in secure storage |

- Access tokens are EdDSA JWTs (15 min). Refresh tokens rotate on every use and are stored hashed. Replaying a used one
  (after a 30 s grace) revokes its whole family. Deactivating a user ends their sessions.
- Passwords use argon2. Failed sign-ins back off per login ID + IP: four misses are free, then each miss doubles the
  wait (1, 2, 4, 8 minutes, capped at 15). Logins issued by the office (and every reset) carry a random temporary
  password that must be changed at first sign-in: the API allows only `me` and `password` until it is.
- Authorization comes from the prototype's role matrix (`packages/domain/src/roles.ts`). Every route declares an
  `@Access` rule (menus, a capability, or an app role); a route without one is refused. The admin route guard mirrors
  the matrix only to pick the menu and the "No access" page.
- Fields follow the role too: only admins receive product stock, and the Salesperson and Package Management dashboards
  carry no sales figures.
- App users are scoped by the party ID in their token: an agent reads only their own customers, a customer only
  themselves.

## Database

- A private `app` schema, not exposed to PostgREST. RLS is on for every table, with `TO app_api USING (true)` policies.
  Each environment connects with its own login role that is a member of `app_api` (`app_api_local` locally).
- Drizzle defines the schema and drizzle-kit writes migrations into `supabase/migrations`. The Supabase CLI applies them,
  so there is one migration history.
- Human-readable numbers (AGT, CUST, ORD/REQ, PS, SMP, PL, COPY) come from Postgres sequences.
- `audit_log` is written in the same transaction as each change (module, action, reference, up to four changed fields,
  actor). It is append-only: `app_api` cannot update or delete it, and a trigger blocks everyone else.
- Masters are soft-deleted (products, categories), so past orders keep their references.
- Files live in Supabase Storage, reached through its S3 API. The API presigns an upload, the browser sends the file
  straight to the bucket, and the API accepts only paths it issued that actually arrived. Product photos sit in a
  public bucket so they cache.
- `apps/api/src/database/seed.ts` loads the prototype's own seed data for dev and staging only. Production starts
  empty, with its first admin created by `admin:create`.

## UI system

- **Two mirrored libraries.** `packages/ui` (React) and `packages/cz_ui` (Flutter) share component names and variants
  (`Button` ↔ `CzButton`). The catalogue is in `docs/spec/design-system.md`. Screens only compose library components.
- **Enforcement.**
  - Admin screens: ESLint blocks `style`/`className`, colour and px literals, and direct `lucide-react`, `recharts`
    or Radix imports.
  - `packages/ui`: stylelint allows only `var(--cz-*)` colours.
  - Flutter: CI fails if `apps/mobile/lib/features` uses `Color(`, `Colors.`, `TextStyle(`, `BoxDecoration(`,
    `EdgeInsets.` or `LucideIcons.`.
- **Theming.**
  - Web: `<html data-theme data-mode>`; "System" follows `prefers-color-scheme`. Responsive rules are CSS media queries
    at the prototype's breakpoints.
  - Flutter: the generated `CzTokens` extension, with theme and mode stored in settings. The app uses the prototype's
    touch metrics (44 px controls).

## Tests and CI

Eight test files make up the suite:

| File | Protects |
|---|---|
| `packages/domain/test/parity.test.ts` | Pricing, GST, discounts, packing, invoices, reminders, order flow, formatters and seller letterhead equal the prototype |
| `packages/domain/test/money.test.ts` | Hand-computed money: slab edges, the GST split, mixed 5% / 12% lines, proforma totals, the rupee / paise split on printed pads, the financial year in IST, and every golden cart |
| `packages/domain/test/tally-xml.test.ts` | The Tally XML requests: IST dates, escaping, sales orders, receipts, deletes and company-scoped reads |
| `apps/tally-connector/src/tally-xml.test.ts` | The connector's Sales Order, Stock item and Receipt vouchers (`node --test`) |
| `apps/mobile/test/domain_parity_test.dart` | The Dart cart totals, formatters and letterhead equal the same fixtures |
| `apps/mobile/test/ordering_test.dart` | The app's width labels and order-line variant text |
| `apps/api/test/access.e2e-spec.ts` | Login, sessions and backoff, role rights and hidden fields, row scoping (orders included), issued logins, the append-only audit log, the connector key, and the `anon` lockdown |
| `apps/api/test/order-flow.e2e-spec.ts` | Carts, the three ways to place an order, every order transition and the money the server stores; proforma, invoice and payment steps; the Tally sync (invoices, LR dispatch, receipts, the manual fallback, "Sync now" and stock) |

Both workflows run on pushes to `main` and `dev` and on pull requests.

- **`.github/workflows/ci.yml`:** starts Supabase, runs lint, typecheck and build, seeds the database, runs the tests,
  then checks generated-file drift (tokens, golden fixtures, the Tally kit and `openapi.json`).
- **`ci-mobile.yml`:** path-filtered. Runs `flutter analyze`, `flutter test`, the UI-boundary grep and the Dart-client
  drift check.

## Environments and deployment

Local, staging and production each have their own Supabase project, API, signing keys and (later) Firebase project, all
in Mumbai. The admin deploys to Vercel. The API ships as the Docker image in `apps/api/Dockerfile`. The app reads its
API URL from `apps/mobile/env/<env>.json` via `--dart-define-from-file`.

Staging runs both on Vercel (`bom1`): `centuary-admin` (root `apps/admin`) and `centuary-api` (root `apps/api`, no
framework preset, one function in `apps/api/api/index.js` wrapping `createServer()` from `src/server.ts`). Settings come
from each project's environment variables; `.vercelignore` keeps env files and signing keys out of uploads. Notes:
- Vercel starts Node with `require(esm)` turned off, so the function entry hands nestjs-zod the ESM-only Swagger module
  through the require cache.
- The admin's `/api` rewrite is fixed at build time, so `apps/admin/turbo.json` lets `API_URL` through Turbo's strict
  env mode.
- `/docs` is served only by the local server (`src/main.ts`).
- The API connects through the Supabase transaction pooler (6543) as the `app_api_staging` login role.
- The Android release is signed with the upload key named in the gitignored `android/key.properties`; without that
  file it falls back to the debug key.

## Phase 0 implementation notes

Where the build differs from the plan's tooling, and why:

- **Ports:** the API runs on 4100 and the admin portal on 3100, so they don't collide with other local projects on
  3000/4000.
- **Compiler:**
  - The Nest CLI uses the `tsc` builder rather than SWC; it keeps decorator metadata exact for Swagger and nestjs-zod.
  - Shared libraries build with `tsc` rather than tsdown: one less tool.
- **Fonts:** the prototype's own Inter subsets load through `@font-face` in `@cz/ui` rather than `next/font/local`, so
  the unicode ranges match exactly and any React host gets them.
- **Deferred to their phases:** native Android/iOS flavors arrive with the staging/production apps; until then the app
  picks its environment from `env/dev.json` or `env/staging.json`.
- **Tooling:**
  - ESLint stays on 9 until `eslint-plugin-react` supports 10.
  - The local Supabase stack runs only the services the API uses (no Auth, Realtime, Edge Functions or Analytics).
- **Mobile:**
  - The app percent-encodes its `x-cz-device` label ("Android · Centuary 1.0.0"), because HTTP header values must be
    ASCII. The API decodes it for the login log.
  - The header alert bell arrives with alerts (Phase 5). Tab bodies show an empty state until their module is built.

## Phase 2 implementation notes

- **OpenAPI:**
  - Response roots carry no Zod schema ID; nestjs-zod names them after their DTO class. IDs mark only the nested
    schemas that clients share.
  - Nullable strings use `nullableText()`. Zod writes them as `type: ["string", "null"]`, which OpenAPI 3.0 cannot
    express and @nestjs/swagger misreads as an array.
- **Dart client:** generated only for the app's tags (auth, health, account), so admin endpoints stay out of the app.
  `ApiFailure` reads problem+json straight from the response.
- **Figures:** sales, pipeline, outstanding and payment behaviour come from one `FiguresService`, which reads the order
  and invoice books as Phases 3–4 build them. Until then those figures are zero rather than invented.
- **Admin data:** TanStack Query per feature (`queries.ts`), with forms validated by the same Zod contracts as the API
  (`lib/form.ts`), so client and server show the same messages.

## Phase 3 implementation notes

- **Carts:** one cart per app user on the server (`carts` + `cart_items`). The checkout sits in columns with defaults,
  so it is never partial. The app applies each change at once, sends changes one at a time, and rolls back on an error.
- **Orders:**
  - ORD-n and REQ-n share one number from `app.order_seq`; an order request is an order in Pending Approval.
  - Totals are stored with the order, after the slab and proforma discounts, and restated whenever its lines change.
    Each line keeps its GST rate, so catalogue edits never change a placed order.
  - Every command carries the `version` the screen showed; a stale screen gets `409 version_conflict`.
  - `order_events` hold the timeline, stamped with `clock_timestamp()` so events in one transaction keep their order.
  - "Edit order" withdraws the order into the customer's cart (`withdrawn_at`). It leaves the approval queue and every
    figure, and placing the cart again resubmits it under the same number.
  - Placing takes an optional `Idempotency-Key`: a retry answers with the order already placed. The cart is locked
    while it is placed, so a double tap can't place it twice.
- **Figures:** counts, pipeline, top customers and products, value trends and orders this month read the order book.
  Withdrawn orders count nowhere, and purchase figures leave out rejected and cancelled orders. Invoice-based figures
  stay zero until Phase 4.
- **App data:** the app loads the active catalogue once (`GET /v1/catalog`) and filters it on the device, as it does
  its order list. The Dart client adds the shop, cart and my-orders tags. Input dates travel as `YYYY-MM-DD` text
  (`nullableDateText()`) and nullable numbers use `nullableNumber()`, because the generator can't read type arrays.
- **Admin routing:** an order opened from a customer's drawer carries `?from=customers`, so the sidebar keeps its place
  and Finance, which has no Orders menu, can still open it. List filters are kept in memory for the session
  (`lib/list-state.ts`), and a sign-in clears them along with the query cache, so a shared tab never shows the last
  user's data.

## Phase 4 implementation notes

- **Packing slips:** a slip stores the mill's paper as it is filled (`qualities` jsonb: quality, rate, sort numbers,
  pieces). PS numbers come from `app.slip_seq` and the serial defaults to the number unless one is typed. Completing a
  slip moves an Approved order to Packed; slips can be added from approval until the invoice (`PACKABLE_STATUSES`).
- **Invoices:**
  - `source` separates Tally's numbered GST invoices (`tally`, `manual_pdf`), which are receivables, from office copies
    (`app`, COPY-n), which are documents only and never reach the book, outstanding or the app. A partial unique index
    allows one copy per slip.
  - Invoice maths is `invoiceFigures`: goods rounded, then the slab, then the proforma discount, then GST scaled once.
    The order's `calcTotals` + `withProforma` can differ by ₹1: the documented proforma order totals ₹1,79,699, while
    its copy from a slip packed exactly as ordered is ₹1,79,698, as in the prototype.
  - A slip or line change restates the order's office copies unless one was edited (D6). Tally invoices are never
    restated.
  - Transport, booked-to and LR are saved on the invoice and printed. Receipts go against Tally invoices only, never
    above the balance; an office copy of a proforma order starts with the advance as its payment.
- **Proforma:** raised per completed slip (`proforma_slip_id`) and priced with `proformaFor`; confirming the advance
  stores its method, reference and amount on the order.
- **Figures:** the financial year runs April–March in IST (`fyStart`), a quarter from `fyQuarterStart`. Sales YTD/MTD
  sum Tally invoice totals credited to the order's agent; revenue is receipts on invoices verified or closed this year.
  Reminders come from `reminderFor`, with the credit period and on/off switch in the one-row `settings` table.
- **Documents:** `packages/documents` turns data into print-ready HTML (order form, invoice pad, proforma, packing
  slip, pricelist) with the logo inlined. The API serves it as `text/html`; the admin prints it from
  `/print/[doc]/[id]`, and the app converts it into a PDF on the phone (`printing`) and opens the share sheet. A sent
  pricelist keeps a snapshot of the rate card it went out with.
- **Errors:** a Fastify error carrying a 4xx `statusCode`, such as the rate limit's 429, keeps that status in the
  problem+json reply instead of becoming a 500.
- **Admin routing:** the invoice drawer and the slip editor follow `?inv=` and `?slip=` (`?slip=new&order=` on the
  packing screen), on their own screens and on the order detail, which keeps `?from=`. Paper colours (the yellow pad,
  the slip paper) are fixed `extra` tokens, because stylesheets may only use `var(--cz-*)`.
- **App data:** the Dart client adds the my-invoices, my-requests and my-documents tags. An agent's invoices are those
  of the customers assigned to them now; a customer's are its own.

## Phase 5 implementation notes

- **Tally connector** (`apps/tally-connector`):
  - Runs on the client's Windows PC beside TallyPrime. It reads Tally's XML server (port 9000) with inline TDL
    collections and posts to `/v1/connector/tally/*`. Tally is never exposed. From Phase 6 it also writes the platform's
    masters and Sales Orders into Tally (see below); invoices and receipts stay read only.
  - Ships as an esbuild bundle with no runtime dependencies, beside the official Windows `node.exe` and a `.cmd`
    launcher, instead of a Node single executable: the runtime is checked against its published checksum, and the
    bundle stays readable for the client's IT. `install` registers a Task Scheduler task (SYSTEM, at boot, plus a start
    every minute that is ignored while one runs, so a stopped connector is back within a minute) instead of a Windows
    service, which needs no service wrapper. Node runs with `--use-system-ca`, so HTTPS trusts what Windows trusts.
  - Checks in every 30 seconds. The reply carries any queued "Sync now", the auto-sync switch and interval, the cursors
    and the first date worth reading (a month before the first order; for a company or kind never read before, the day
    its Tally books start, so a company with years of bookkeeping behind it brings its old orders, invoices and payments
    onto the platform). A run reads the vouchers dated from then and changed since the last `AlterID` for each company
    and kind, which the API keeps, posts them in batches of 100, then the stock list. A wide window is asked for one
    year at a time, so no answer is bigger than Tally or the platform can carry, and the batches go one after another
    rather than all at once. Sales Orders are read before the invoices that bill them and the receipts that settle
    those, so an old invoice meets its old order in the same pass. Voucher reads always name their period, or Tally
    limits them to the one its screen shows.
  - It reads TallyPrime at the address saved during its setup (`http://localhost:9000` unless the Tally team changes
    it); the screen's "Tally server URL" applies only when none is saved.
  - `export-samples` saves what Tally returns and what the connector reads from it, so the mapping is confirmed against
    the client's own vouchers before going live.
- **Connector key:** issued on the Tally screen (admin only), shown once, and stored as a SHA-256 hash; a new key
  retires the old one. Connector routes take only the key (`@Access({ connector: true })`), and the key opens nothing
  else.
- **Ingest:**
  - Each voucher is its own transaction. One the platform can't take goes to the error log, one open entry per
    voucher with the voucher kept for retry, and the rest carry on. Open errors are replayed after every run.
  - Invoices are upserted by Tally GUID, so a resend never duplicates, and Tally's voucher takes over a manual entry
    (`manual_pdf`) with the same number.
  - An invoice moves a Packed (normal) or Payment Confirmed order to Invoice Generated, and an LR on it moves Invoice
    Generated to Dispatched. A proforma order waits for its advance (D5).
  - A receipt becomes one payment per invoice it is set against (bill-wise "Agst Ref"). A payment the office already
    recorded with the same reference and amount is linked instead of doubled; a cancelled or changed receipt takes its
    payments back off; a receipt above an invoice's balance is refused.
  - Vouchers that aren't the platform's are skipped (A10): a sale without an ORD number is flagged only while its party
    has an order packed and waiting for its invoice, and a receipt counts only against invoices the platform has (or
    waits while one is in the error log). IGST invoices are logged, not taken (Q8). Changes are audited under the sync
    user from the Tally settings.
- **Sync now:** the admin posts `/tally/sync`, gets a command ID and polls `/tally/commands/:id` until the run
  finishes, and the Tally screen refreshes every 1.5 s while a sync is queued or running.
- **Invoice PDFs:** a manual entry's PDF goes to the private `invoice-pdfs` bucket (PDF only, 10 MB) through a signed
  upload URL.

## Phase 6 implementation notes

- **Company axis:** `companies` (one row per company loaded in TallyPrime, reported by the connector, switched on by
  the office) with its letterhead, Tally ledger names, cursors and last sync. Company-owned tables carry `company_id`:
  categories, products, proforma offers, settings (keyed by company), cart lines, orders, invoices, sample and
  pricelist requests, Tally runs, errors and commands, and audit entries. Customers and agents stay one row each and
  are assigned through `customer_companies` (the agent there, the Tally ledger identity, a soft `removed_at` that keeps
  it) and `agent_companies`. The migration files every existing row under the default company, so the prototype's data
  and figures are unchanged.
- **Request context:** staff and agents name the company in `x-cz-company` (the admin keeps it in the `cz_company`
  cookie, the app per login). `AuthGuard` resolves it through `CompanyAccessService` (15 s cache, cleared on assignment
  and company writes): staff may open every enabled company, agents their assigned ones, and a header outside that
  set is 403. `companyOf(user)` fails closed with 400 when a staff or agent call names none; there is no default
  fallback on the server. Customers ignore the header and read across every assigned company (`companiesOf`,
  `readScope`). The header is not declared in OpenAPI, so the generated Dart client has no extra parameters.
- **Scoping:** every staff list, count, option, filter and by-id lock filters on the active company, so another
  company's record is a 404. Figures take the list of companies to read; late payments use each company's own credit
  period. Documents print on the letterhead of the record's own company.
- **Placement:** cart lines carry their product's company. An agent reads and places only the active company's lines;
  a customer's cart is placed as one order per company, each with its own slab discount and proforma offer, the first
  returned with `also` for the rest (kept on the idempotency row for replays). Numbering stays one global series.
- **Two-way sync:** writes go through `tally_outbox`, queued in the same transaction as the change (customers,
  categories, products, approvals) and built only when the connector picks them, so edits made in between are one
  write. Pending rows coalesce per record. Per company and check-in, the connector pushes first (`outbox/pick`, one
  import per record, a read-back by GUID or name, `outbox/ack` with Tally's identity), then pulls: stock groups, party
  ledgers and stock items changed since their AlterID cursor, then Sales Orders, the invoices that bill them and the
  receipts that settle those, then closing stock. A master Tally already
  has under the same name is linked and taken as Tally holds it. A pull that finds a master changed on both sides marks
  the waiting write superseded and logs a `conflict`: Tally wins. The business name is never taken from Tally, so
  companies cannot rename each other's customer. Sales Orders are looked up by the ORD number before writing, so a lost
  acknowledgement never raises a second one. Picked rows of a run that stopped go back to the queue at the next
  check-in.
- **Why not Postgres RLS per company:** the API uses one pooled Drizzle client for every request, so a per-request
  `set_config` would need a transaction around each call; explicit predicates at the existing choke points keep the
  queries as they were and are covered by the by-id e2e cases.

