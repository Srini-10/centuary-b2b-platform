CREATE TABLE "app"."agent_companies" (
	"agent_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_companies_agent_id_company_id_pk" PRIMARY KEY("agent_id","company_id")
);
--> statement-breakpoint
ALTER TABLE "app"."agent_companies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tally_name" text NOT NULL,
	"tally_guid" text,
	"tally_snapshot" jsonb DEFAULT '{"formalName":"","mailingName":"","address":[],"state":"","pin":"","gstin":""}'::jsonb NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"loaded_at" timestamp with time zone,
	"name" text DEFAULT '' NOT NULL,
	"office" text DEFAULT '' NOT NULL,
	"addr" text DEFAULT '' NOT NULL,
	"gstin" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"off_mobile" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"jurisdiction" text DEFAULT '' NOT NULL,
	"tally_ledgers" jsonb DEFAULT '{"sales":"Sales","discount":"Trade Discount","cgst":"Output CGST","sgst":"Output SGST","debtors":"Sundry Debtors"}'::jsonb NOT NULL,
	"last_sync_at" timestamp with time zone,
	"cursors" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_tally_name_unique" UNIQUE("tally_name"),
	CONSTRAINT "companies_tally_guid_unique" UNIQUE("tally_guid")
);
--> statement-breakpoint
ALTER TABLE "app"."companies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."customer_companies" (
	"customer_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"agent_id" uuid,
	"tally_ledger_name" text DEFAULT '' NOT NULL,
	"tally_guid" text,
	"tally_master_id" integer,
	"tally_alter_id" integer,
	"tally_synced_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_companies_customer_id_company_id_pk" PRIMARY KEY("customer_id","company_id")
);
--> statement-breakpoint
ALTER TABLE "app"."customer_companies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."tally_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"ref_id" uuid NOT NULL,
	"action" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"picked_at" timestamp with time zone,
	"run_id" uuid,
	"done_at" timestamp with time zone,
	"result" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."tally_outbox" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."tally_parties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"tally_guid" text NOT NULL,
	"name" text NOT NULL,
	"gstin" text DEFAULT '' NOT NULL,
	"mailing_name" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"state" text DEFAULT '' NOT NULL,
	"pin" text DEFAULT '' NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"tally_alter_id" integer DEFAULT 0 NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"customer_id" uuid
);
--> statement-breakpoint
ALTER TABLE "app"."tally_parties" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP INDEX "app"."cart_items_user_idx";--> statement-breakpoint
DROP INDEX "app"."pricelist_requests_status_idx";--> statement-breakpoint
DROP INDEX "app"."sample_requests_status_idx";--> statement-breakpoint
ALTER TABLE "app"."audit_log" ADD COLUMN "company_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001';--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "tally_name" text;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "tally_guid" text;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "tally_master_id" integer;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "tally_alter_id" integer;--> statement-breakpoint
ALTER TABLE "app"."categories" ADD COLUMN "tally_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "tally_name" text;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "tally_guid" text;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "tally_master_id" integer;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "tally_alter_id" integer;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN "tally_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."proforma_offers" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."settings" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."cart_items" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."order_idempotency" ADD COLUMN "also_order_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "tally_so_guid" text;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "tally_so_number" text;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "tally_so_master_id" integer;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "tally_so_alter_id" integer;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "tally_so_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD COLUMN "direction" text DEFAULT 'pull' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD COLUMN "outbox_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."tally_runs" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."tally_runs" ADD COLUMN "direction" text DEFAULT 'pull' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."agent_companies" ADD CONSTRAINT "agent_companies_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."agent_companies" ADD CONSTRAINT "agent_companies_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."customer_companies" ADD CONSTRAINT "customer_companies_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."customer_companies" ADD CONSTRAINT "customer_companies_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."customer_companies" ADD CONSTRAINT "customer_companies_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_outbox" ADD CONSTRAINT "tally_outbox_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_outbox" ADD CONSTRAINT "tally_outbox_run_id_tally_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "app"."tally_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_parties" ADD CONSTRAINT "tally_parties_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "companies_default_key" ON "app"."companies" USING btree ("is_default") WHERE "app"."companies"."is_default";--> statement-breakpoint
CREATE INDEX "customer_companies_agent_idx" ON "app"."customer_companies" USING btree ("company_id","agent_id");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_companies_tally_guid_key" ON "app"."customer_companies" USING btree ("company_id","tally_guid") WHERE "app"."customer_companies"."tally_guid" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "tally_outbox_pending_key" ON "app"."tally_outbox" USING btree ("company_id","kind","ref_id") WHERE "app"."tally_outbox"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "tally_outbox_pick_idx" ON "app"."tally_outbox" USING btree ("company_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "tally_parties_guid_key" ON "app"."tally_parties" USING btree ("company_id","tally_guid");--> statement-breakpoint
ALTER TABLE "app"."categories" ADD CONSTRAINT "categories_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."products" ADD CONSTRAINT "products_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."proforma_offers" ADD CONSTRAINT "proforma_offers_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."settings" ADD CONSTRAINT "settings_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD CONSTRAINT "invoices_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."cart_items" ADD CONSTRAINT "cart_items_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ADD CONSTRAINT "pricelist_requests_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ADD CONSTRAINT "sample_requests_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ADD CONSTRAINT "tally_commands_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD CONSTRAINT "tally_errors_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD CONSTRAINT "tally_errors_outbox_id_tally_outbox_id_fk" FOREIGN KEY ("outbox_id") REFERENCES "app"."tally_outbox"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_runs" ADD CONSTRAINT "tally_runs_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "app"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "categories_company_idx" ON "app"."categories" USING btree ("company_id","sort");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_tally_guid_key" ON "app"."categories" USING btree ("company_id","tally_guid") WHERE "app"."categories"."tally_guid" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "products_tally_guid_key" ON "app"."products" USING btree ("company_id","tally_guid") WHERE "app"."products"."tally_guid" is not null;--> statement-breakpoint
CREATE INDEX "products_company_idx" ON "app"."products" USING btree ("company_id","created_at");--> statement-breakpoint
CREATE INDEX "proforma_offers_company_idx" ON "app"."proforma_offers" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "invoices_company_idx" ON "app"."invoices" USING btree ("company_id","date");--> statement-breakpoint
CREATE INDEX "orders_company_idx" ON "app"."orders" USING btree ("company_id","placed_at");--> statement-breakpoint
CREATE INDEX "tally_errors_company_idx" ON "app"."tally_errors" USING btree ("company_id","at");--> statement-breakpoint
CREATE INDEX "tally_runs_company_idx" ON "app"."tally_runs" USING btree ("company_id","started_at");--> statement-breakpoint
CREATE INDEX "cart_items_user_idx" ON "app"."cart_items" USING btree ("user_id","company_id","created_at");--> statement-breakpoint
CREATE INDEX "pricelist_requests_status_idx" ON "app"."pricelist_requests" USING btree ("company_id","status","created_at");--> statement-breakpoint
CREATE INDEX "sample_requests_status_idx" ON "app"."sample_requests" USING btree ("company_id","status","created_at");--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."agent_companies" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."companies" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."customer_companies" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_outbox" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_parties" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);