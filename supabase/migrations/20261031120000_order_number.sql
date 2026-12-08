-- A request and an order are numbered in their own series. "number" stays the request's own number, so a request keeps
-- the REQ it was placed under; "order_number" is handed out at approval and follows the Sales Orders Tally holds, so a
-- rejected request never takes an order number with it.
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "order_number" integer;

-- Orders that already reached the books keep the number Tally gave their Sales Order. Requests below them that never
-- became orders had left gaps (13 and 14 rejected, so the approved 15 sits where Tally's Sales Order 13 does): each order
-- shifts down by the count of such requests beneath it, which closes exactly those gaps and leaves all others alone.
UPDATE "app"."orders" o
SET "order_number" = o."number" - (
  SELECT count(*) FROM "app"."orders" f
  WHERE f."company_id" = o."company_id"
    AND f."number" < o."number"
    AND f."status" NOT IN ('Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched', 'Closed')
    AND coalesce(f."tally_so_number", '') = ''
)
WHERE o."order_number" IS NULL
  AND (o."status" IN ('Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched', 'Closed')
   OR coalesce(o."tally_so_number", '') <> '');

CREATE UNIQUE INDEX IF NOT EXISTS "orders_company_order_number_idx"
  ON "app"."orders" ("company_id", "order_number") WHERE "order_number" IS NOT NULL;

-- A Sales Order already in Tally carries the old ORD number in its reference; rewriting the order's number without
-- rewriting that reference would leave the two books unable to find each other again, so the order is queued for an alter.
INSERT INTO "app"."tally_outbox" ("company_id", "kind", "ref_id", "action", "payload")
SELECT o."company_id", 'sales_order', o."id", 'upsert', '{}'::jsonb
FROM "app"."orders" o
WHERE o."order_number" IS NOT NULL
  AND o."order_number" <> o."number"
  AND o."tally_so_guid" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "app"."tally_outbox" q
    WHERE q."company_id" = o."company_id" AND q."kind" = 'sales_order' AND q."ref_id" = o."id" AND q."status" = 'pending'
  );
