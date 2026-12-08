-- The official order date is the day the office approves the request and the order comes into being, not the day the
-- request was submitted. "placed_at" stays the request's own date; "ordered_at" is written once, at approval, and no
-- later edit, re-approval or Tally synchronisation touches it.
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "ordered_at" timestamp with time zone;

-- An order keeps the party's GSTIN and phone exactly as Tally held them at the approval that made it, so a master
-- corrected in Tally afterwards cannot restate a book that is already closed.
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "booked_gst_no" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "booked_mobile" text DEFAULT '' NOT NULL;

--> statement-breakpoint
-- Orders that were already approved take the earliest approval the history holds. An order whose approval nobody
-- recorded stays null rather than being given a date that was never witnessed.
UPDATE "app"."orders" o
SET "ordered_at" = seen.ordered_at
FROM (
  SELECT "order_id", min("at") AS ordered_at
  FROM "app"."order_events"
  WHERE "state" IN ('Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched', 'Closed')
  GROUP BY "order_id"
) seen
WHERE seen."order_id" = o."id" AND o."ordered_at" IS NULL;

--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "orders_company_ordered_idx" ON "app"."orders" USING btree ("company_id", "ordered_at");
