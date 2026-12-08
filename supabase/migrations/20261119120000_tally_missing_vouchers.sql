-- Migration: Add app.tally_missing_vouchers table matching Drizzle schema definition
CREATE TABLE IF NOT EXISTS "app"."tally_missing_vouchers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "app"."companies"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "guid" text NOT NULL,
  "ref" text NOT NULL,
  "order_id" uuid REFERENCES "app"."orders"("id") ON DELETE SET NULL,
  "first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "sync_count" integer DEFAULT 1 NOT NULL,
  "resolved_at" timestamp with time zone,
  "resolution" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "app"."tally_missing_vouchers" ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS "tally_missing_vouchers_active_idx"
  ON "app"."tally_missing_vouchers" ("company_id", "kind", "guid")
  WHERE "resolved_at" IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'app' AND tablename = 'tally_missing_vouchers' AND policyname = 'app_api_all'
    ) THEN
      CREATE POLICY "app_api_all" ON "app"."tally_missing_vouchers"
        AS PERMISSIVE FOR ALL TO "app_api"
        USING (true) WITH CHECK (true);
    END IF;
  END IF;
END $$;
