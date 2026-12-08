CREATE TYPE "app"."invoice_source" AS ENUM('tally', 'app', 'manual_pdf');--> statement-breakpoint
CREATE TYPE "app"."pay_method" AS ENUM('Bank Transfer', 'UPI', 'NEFT', 'RTGS', 'Cheque', 'Cash');--> statement-breakpoint
CREATE TYPE "app"."pay_status" AS ENUM('Pending Payment', 'Partially Paid', 'Fully Paid', 'Verified', 'Closed');--> statement-breakpoint
CREATE TYPE "app"."pricelist_status" AS ENUM('Requested', 'Sent', 'Closed', 'Rejected');--> statement-breakpoint
CREATE TYPE "app"."sample_status" AS ENUM('Requested', 'Approved', 'Dispatched', 'Closed', 'Rejected');--> statement-breakpoint
CREATE TYPE "app"."slip_status" AS ENUM('Draft', 'Completed');--> statement-breakpoint
CREATE SEQUENCE "app"."slip_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 506 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "app"."invoice_copy_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "app"."pricelist_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 4001 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "app"."sample_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 3001 CACHE 1;--> statement-breakpoint
CREATE TABLE "app"."settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"reminder_days" integer DEFAULT 30 NOT NULL,
	"reminders_on" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("app"."settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "app"."settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."packing_slips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"order_id" uuid NOT NULL,
	"serial_no" text NOT NULL,
	"date" date NOT NULL,
	"shift" text NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"bale_type" text NOT NULL,
	"packing_type" text NOT NULL,
	"fr_group" text DEFAULT '' NOT NULL,
	"collector_no" text DEFAULT '' NOT NULL,
	"excise_no" text DEFAULT '' NOT NULL,
	"contract_no" text DEFAULT '' NOT NULL,
	"sample_length" text DEFAULT '' NOT NULL,
	"flags" text DEFAULT '' NOT NULL,
	"fents_rags" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"nett_wt" numeric(10, 2),
	"gross_wt" numeric(10, 2),
	"qualities" jsonb NOT NULL,
	"status" "app"."slip_status" DEFAULT 'Draft' NOT NULL,
	"completed_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "packing_slips_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "app"."packing_slips" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" "app"."invoice_source" NOT NULL,
	"number" text,
	"copy_number" integer,
	"order_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"slip_id" uuid,
	"date" timestamp with time zone NOT NULL,
	"subtotal" numeric(16, 2) NOT NULL,
	"discount_pct" numeric(5, 2) NOT NULL,
	"discount" numeric(16, 2) NOT NULL,
	"proforma_pct" numeric(5, 2) DEFAULT 0 NOT NULL,
	"proforma_discount" numeric(16, 2) DEFAULT 0 NOT NULL,
	"taxable" numeric(16, 2) NOT NULL,
	"cgst" numeric(16, 2) NOT NULL,
	"sgst" numeric(16, 2) NOT NULL,
	"total" numeric(16, 2) NOT NULL,
	"paid" numeric(16, 2) DEFAULT 0 NOT NULL,
	"pay_status" "app"."pay_status" DEFAULT 'Pending Payment' NOT NULL,
	"pay_mode" "app"."pay_mode" DEFAULT 'Normal' NOT NULL,
	"transport" text DEFAULT '' NOT NULL,
	"booked_to" text DEFAULT '' NOT NULL,
	"lr" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"edited_at" timestamp with time zone,
	"edited_by_id" uuid,
	"needs_review" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"tally_voucher_guid" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_number_unique" UNIQUE("number"),
	CONSTRAINT "invoices_copy_number_unique" UNIQUE("copy_number"),
	CONSTRAINT "invoices_tally_voucher_guid_unique" UNIQUE("tally_voucher_guid")
);
--> statement-breakpoint
ALTER TABLE "app"."invoices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"method" "app"."pay_method" NOT NULL,
	"ref" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"recorded_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."pricelist_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"customer_id" uuid,
	"agent_id" uuid,
	"for_self" boolean DEFAULT false NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"raised_by" text NOT NULL,
	"raised_by_id" uuid,
	"category_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"status" "app"."pricelist_status" DEFAULT 'Requested' NOT NULL,
	"sent_at" timestamp with time zone,
	"sent_list" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pricelist_requests_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."sample_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"customer_id" uuid,
	"agent_id" uuid,
	"for_self" boolean DEFAULT false NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"raised_by" text NOT NULL,
	"raised_by_id" uuid,
	"product_ids" uuid[] NOT NULL,
	"colour" text NOT NULL,
	"status" "app"."sample_status" DEFAULT 'Requested' NOT NULL,
	"dispatched_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sample_requests_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "proforma_slip_id" uuid;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "advance_method" "app"."pay_method";--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "advance_ref" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "advance_amount" numeric(16, 2);--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "advance_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD COLUMN "advance_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."packing_slips" ADD CONSTRAINT "packing_slips_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD CONSTRAINT "invoices_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD CONSTRAINT "invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD CONSTRAINT "invoices_slip_id_packing_slips_id_fk" FOREIGN KEY ("slip_id") REFERENCES "app"."packing_slips"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD CONSTRAINT "invoices_edited_by_id_users_id_fk" FOREIGN KEY ("edited_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."payments" ADD CONSTRAINT "payments_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "app"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."payments" ADD CONSTRAINT "payments_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ADD CONSTRAINT "pricelist_requests_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ADD CONSTRAINT "pricelist_requests_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pricelist_requests" ADD CONSTRAINT "pricelist_requests_raised_by_id_users_id_fk" FOREIGN KEY ("raised_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ADD CONSTRAINT "sample_requests_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ADD CONSTRAINT "sample_requests_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."sample_requests" ADD CONSTRAINT "sample_requests_raised_by_id_users_id_fk" FOREIGN KEY ("raised_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "packing_slips_order_idx" ON "app"."packing_slips" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "packing_slips_date_idx" ON "app"."packing_slips" USING btree ("date");--> statement-breakpoint
CREATE INDEX "invoices_customer_idx" ON "app"."invoices" USING btree ("customer_id","date");--> statement-breakpoint
CREATE INDEX "invoices_order_idx" ON "app"."invoices" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_copy_per_slip_key" ON "app"."invoices" USING btree ("slip_id") WHERE source = 'app';--> statement-breakpoint
CREATE INDEX "payments_invoice_idx" ON "app"."payments" USING btree ("invoice_id","received_at");--> statement-breakpoint
CREATE INDEX "pricelist_requests_status_idx" ON "app"."pricelist_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "sample_requests_status_idx" ON "app"."sample_requests" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_proforma_slip_id_packing_slips_id_fk" FOREIGN KEY ("proforma_slip_id") REFERENCES "app"."packing_slips"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."settings" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."packing_slips" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."invoices" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."payments" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."pricelist_requests" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."sample_requests" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);