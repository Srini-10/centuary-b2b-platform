ALTER TABLE "app"."invoices" DROP CONSTRAINT "invoices_number_unique";--> statement-breakpoint
ALTER TABLE "app"."settings" DROP CONSTRAINT "settings_single_row";--> statement-breakpoint
ALTER TABLE "app"."customers" DROP CONSTRAINT "customers_agent_id_agents_id_fk";
--> statement-breakpoint
DROP INDEX "app"."products_short_no_key";--> statement-breakpoint
ALTER TABLE "app"."audit_log" ALTER COLUMN "company_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "app"."categories" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."products" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."proforma_offers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."settings" ADD PRIMARY KEY ("company_id");--> statement-breakpoint
ALTER TABLE "app"."settings" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."invoices" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."cart_items" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."orders" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."tally_runs" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."audit_log" ADD CONSTRAINT "audit_log_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_number_key" ON "app"."invoices" USING btree ("company_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "products_short_no_key" ON "app"."products" USING btree ("company_id","short_no") WHERE "app"."products"."deleted_at" is null;--> statement-breakpoint
ALTER TABLE "app"."settings" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "app"."customers" DROP COLUMN "agent_id";--> statement-breakpoint
ALTER TABLE "app"."tally_settings" DROP COLUMN "company";--> statement-breakpoint
ALTER TABLE "app"."tally_settings" DROP COLUMN "last_sync_at";--> statement-breakpoint
ALTER TABLE "app"."tally_settings" DROP COLUMN "cursors";