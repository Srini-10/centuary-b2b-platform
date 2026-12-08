-- Replace single-tenant global UNIQUE on number with per-company unique index
-- This matches staging and the Drizzle schema in ordering.ts: (company_id, number)
ALTER TABLE app.orders DROP CONSTRAINT IF EXISTS orders_number_unique;
CREATE UNIQUE INDEX IF NOT EXISTS orders_company_number_idx ON app.orders (company_id, number);
