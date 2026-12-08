ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Pieces';--> statement-breakpoint
ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Pairs';--> statement-breakpoint
ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Bundles';--> statement-breakpoint
CREATE TABLE "app"."notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid,
	"user_id" uuid,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"icon" text DEFAULT 'BellRing' NOT NULL,
	"link" text,
	"read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."companies" ALTER COLUMN "tally_ledgers" SET DEFAULT '{"sales":"Sales","discount":"Trade Discount","cgst":"Output CGST","sgst":"Output SGST","igst":"IGST Output","debtors":"Sundry Debtors"}'::jsonb;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN IF NOT EXISTS "gst_rate" numeric(5, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "image_paths" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD COLUMN IF NOT EXISTS "igst" numeric(16, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "igst" numeric(16, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "app"."notifications" USING btree ("user_id","company_id","created_at");--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."notifications" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);