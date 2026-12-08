-- A mill restarts its Sales Order numbers each year, so order 3 of 2024-25 and order 3 of 2025-26 are two different orders in Tally but one number here.
-- The reference Tally holds is kept alongside it so an old invoice can find the order it bills.
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "tally_so_ref" text;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "orders_tally_ref_idx" ON "app"."orders" ("company_id", "tally_so_ref");
