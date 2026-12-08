-- Tally's stock category is a master of its own, not the group an item sits under: the platform keeps the categories it reads as rows,
-- and a product's Category links to one so a rename in Tally reaches the products filed under it.
CREATE TABLE IF NOT EXISTS "app"."stock_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"name" text NOT NULL,
	"tally_name" text,
	"tally_guid" text,
	"tally_master_id" integer,
	"tally_alter_id" integer,
	"tally_synced_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."stock_categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS "app_api_all" ON "app"."stock_categories";
CREATE POLICY "app_api_all" ON "app"."stock_categories" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);
--> statement-breakpoint
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stock_categories_company_id_companies_id_fk') THEN
        ALTER TABLE "app"."stock_categories" ADD CONSTRAINT "stock_categories_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;
    END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_categories_company_idx" ON "app"."stock_categories" USING btree ("company_id", "name");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stock_categories_tally_guid_key" ON "app"."stock_categories" USING btree ("company_id", "tally_guid") WHERE "tally_guid" is not null;
--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "tally_category_id" uuid;
--> statement-breakpoint
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_tally_category_id_stock_categories_id_fk') THEN
        ALTER TABLE "app"."products" ADD CONSTRAINT "products_tally_category_id_stock_categories_id_fk" FOREIGN KEY ("tally_category_id") REFERENCES "app"."stock_categories"("id") ON DELETE set null ON UPDATE no action;
    END IF;
END $$;
