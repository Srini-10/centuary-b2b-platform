ALTER TABLE "app"."companies" ALTER COLUMN "tally_ledgers" SET DEFAULT '{"sales":"Sales","discount":"Trade Discount","cgst":"Output CGST","sgst":"Output SGST","igst":"IGST Output","debtors":"Sundry Debtors","bank":"Bank","cash":"Cash"}'::jsonb;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ALTER COLUMN "colour" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "sort_no" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "tally_category" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "batch_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."companies" ADD COLUMN IF NOT EXISTS "tally_lists" jsonb DEFAULT '{"salesLedgers":[],"bankLedgers":[],"stockCategories":[],"fetchedAt":null}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."carts" ADD COLUMN IF NOT EXISTS "delivery_place" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "delivery_place" text DEFAULT '' NOT NULL;
--> statement-breakpoint
-- Batch used to be a plain text box; a product that already has one keeps it switched on.
UPDATE "app"."products" SET "batch_enabled" = true WHERE "batch" <> '';
