# Centuary B2B Ordering & Fulfilment Platform

A full-stack, multi-tenant **B2B Textile Ordering, Packing, Invoicing & ERP Sync Platform** built as a TypeScript + Flutter monorepo. It powers customer/agent mobile ordering, an office admin portal with role-based workflows, a transactional NestJS + PostgreSQL API with Row-Level Security, and a bidirectional Windows ERP connector for **TallyPrime**.

> **Portfolio / Demo Edition:** Configured to run safely against the local **Demo Company** sandbox (`supabase/seed.sql` + `db:seed`) with no live production credentials or external tenant endpoints.

---

## Architecture

```
┌─────────────────────────┐      ┌──────────────────────────┐
│   Flutter Mobile App    │      │   Next.js Admin Portal   │
│  (Customer & Agent UI)  │      │ (Admin/Sales/Fin/Packing)│
│  apps/mobile + cz_ui    │      │   apps/admin + @cz/ui    │
└────────────┬────────────┘      └────────────┬─────────────┘
             │  REST (/v1) + JWT              │  REST (/v1) + HTTP-only Cookie
             └──────────────┬─────────────────┘
                            ▼
             ┌──────────────────────────────┐
             │     NestJS 12 + Fastify 5    │
             │   apps/api (OpenAPI /docs)   │
             │  Drizzle ORM · Zod Contracts │
             └──────┬────────────────┬──────┘
                    │                │  Outbox / Pull Sync
                    ▼                ▼
     ┌──────────────────────┐   ┌────────────────────────────┐
     │  Supabase PostgreSQL │   │   TallyPrime Connector     │
     │  Row-Level Security  │   │  apps/tally-connector      │
     │  (app_api role)      │   │  (Windows XML Sync Agent)  │
     └──────────────────────┘   └────────────────────────────┘
```

### Monorepo Structure

| Package / App | Technology | Responsibility |
|---|---|---|
| `apps/api` | NestJS 12, Fastify 5, Drizzle ORM | Core REST API (`/v1`), OpenAPI (`/docs`), RBAC, and the only layer accessing PostgreSQL |
| `apps/admin` | Next.js 16, React, TanStack Query | Operations portal for Admin, Sales, Finance, and Packing teams |
| `apps/mobile` | Flutter 3, Riverpod, GoRouter | Unified Customer & Sales Agent mobile/web app with generated Dart API client |
| `apps/tally-connector` | Node.js, TypeScript, XML | On-premise Windows connector syncing Sales Orders, Delivery Notes, Invoices, Receipts & Masters with TallyPrime |
| `packages/domain` | TypeScript | Pure business logic (pricing, GST, offers, packing thresholds, state transitions) |
| `packages/contracts` | Zod | Shared API schemas generating OpenAPI (`openapi.json`) and the Dart client |
| `packages/documents` | TypeScript / HTML | Printable Orders, Packing Slips, Proforma Invoices, and GST Tax Invoices |
| `packages/design-tokens` | JSON → CSS / TS / Dart | Single source of truth for typography, spacing, and color tokens |
| `packages/ui` · `packages/cz_ui` | React · Flutter | Mirrored component libraries ensuring visual parity across web and mobile |
| `supabase` | PostgreSQL, SQL Migrations | Schema migrations, RLS policies, and local seed data |

---

## Key Engineering Highlights

- **Cross-Platform Domain Parity:** Order valuation, GST, proforma/volume offers, and packing progress rules are implemented in `packages/domain` and mirrored in `apps/mobile/lib/core/domain/`, enforced by automated parity tests.
- **Deterministic Order & Packing Workflow:**
  - Counts **Completed** packing slips only (excluding `Draft` and `Cancelled` slips).
  - Enforces floored percentage display (`Not Packed`, `1%–79% Packed` + `Partially packed` badge, `>= 80%` → `Fully Packed`), manual closure gating (`>= 80%` + `Dispatched` only), and `100%` automatic closure upon dispatch.
- **Resilient Bidirectional ERP Sync:** Transactional outbox with lease-based claiming, crash-recovery guarantees, idempotent voucher ingestion, and secret-redaction checks.
- **Multi-Tenant Isolation:** PostgreSQL Row-Level Security (`app_api` role) + per-company header scoping (`x-cz-company`) across Admin, API, and Connector endpoints.
- **Contract-First API Pipeline:** Zod schemas (`packages/contracts`) → NestJS OpenAPI (`apps/api/openapi.json`) → generated Dart client (`apps/mobile/lib/core/api/generated`).

---

## Prerequisites

- **Node.js 24+** (`.nvmrc`) & **pnpm 12+** (`corepack enable`)
- **Docker** & **Supabase CLI** (for local PostgreSQL)
- **Flutter SDK** (for `apps/mobile` and `packages/cz_ui`)

---

## Quick Start (Local Demo Sandbox)

```sh
# 1. Install workspace dependencies
pnpm install

# 2. Start local Supabase PostgreSQL
supabase start

# 3. Generate local .env files & throwaway EdDSA signing keys
pnpm env:init

# 4. Build packages, apply migrations, and seed the demo company
pnpm build
pnpm --filter @cz/api db:seed

# 5. Start API (http://localhost:4100) and Admin Portal (http://localhost:3100)
pnpm dev
```

- **API Docs (Swagger/OpenAPI):** http://localhost:4100/docs
- **Admin Portal:** http://localhost:3100
- **Component Catalogue:** http://localhost:3100/design-system

### Run the Flutter Mobile App

```sh
cd apps/mobile
flutter pub get
flutter run --dart-define-from-file=env/dev.json
```

*(On an Android emulator, run `adb reverse tcp:4100 tcp:4100` so the app reaches the local API.)*

### Demo Sign-In Credentials (Local Seed)

| App | Role | Login | Password |
|---|---|---|---|
| Admin Portal | Admin / Finance / Sales / Packing | `admin@centuary.in`, `finance@centuary.in`, `sales@centuary.in`, `packing@centuary.in` | `Admin@123` |
| Mobile App | Customer | `CUST-2001` | `Cust@123` |
| Mobile App | Sales Agent | `AGT-1001` | `Agent@123` |

---

## Verification & Test Suites

```sh
# TypeScript lint, typecheck, build, and tests across all workspaces
pnpm lint
pnpm typecheck
pnpm build
pnpm test

# Domain unit tests (77 tests)
cd packages/domain && TZ=Asia/Kolkata npx vitest run test/

# API unit & PostgreSQL E2E tests (130 unit + 51 order-flow E2E + 7 integration/recovery suites)
cd apps/api && npx vitest run src/
cd apps/api && npx vitest run test/order-flow.e2e-spec.ts

# Flutter UI library & Mobile app tests (12 cz_ui + 96 mobile tests including golden & responsive smoke tests)
cd packages/cz_ui && flutter test
cd apps/mobile && flutter analyze && flutter test
```

---

## License

Portfolio demonstration repository.
