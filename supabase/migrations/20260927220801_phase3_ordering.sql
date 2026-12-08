CREATE TYPE "app"."delivery_mode" AS ENUM('Ready Delivery', 'Scheduled Delivery');--> statement-breakpoint
CREATE TYPE "app"."line_status" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "app"."order_status" AS ENUM('Pending Approval', 'Approved', 'Packed', 'Proforma Invoice', 'Payment Confirmed', 'Invoice Generated', 'Dispatched', 'Closed', 'Rejected', 'On Hold', 'Cancelled');--> statement-breakpoint
CREATE TYPE "app"."pay_mode" AS ENUM('Normal', 'Proforma');--> statement-breakpoint
CREATE SEQUENCE "app"."order_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "app"."proforma_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"min_amount" numeric(14, 2) NOT NULL,
	"pct" numeric(5, 2) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."proforma_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."cart_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"color" text,
	"size" text,
	"gsm" integer,
	"qty" numeric(12, 2) NOT NULL,
	"tan" numeric(12, 2),
	"cut_piece" numeric(12, 2),
	"cut_len" numeric(12, 2),
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."cart_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."carts" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"customer_id" uuid,
	"pay_mode" "app"."pay_mode" DEFAULT 'Normal' NOT NULL,
	"delivery_mode" "app"."delivery_mode" DEFAULT 'Ready Delivery' NOT NULL,
	"delivery_date" date,
	"transport" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"editing_order_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."carts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"state" "app"."order_status" NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"actor_id" uuid
);
--> statement-breakpoint
ALTER TABLE "app"."order_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."order_idempotency" (
	"user_id" uuid NOT NULL,
	"key" text NOT NULL,
	"order_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_idempotency_user_id_key_pk" PRIMARY KEY("user_id","key")
);
--> statement-breakpoint
ALTER TABLE "app"."order_idempotency" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"product_id" uuid NOT NULL,
	"color" text,
	"size" text,
	"gsm" integer,
	"qty" numeric(12, 2) NOT NULL,
	"price" numeric(14, 2) NOT NULL,
	"gst_rate" numeric(5, 2) NOT NULL,
	"tan" numeric(12, 2),
	"cut_piece" numeric(12, 2),
	"cut_len" numeric(12, 2),
	"line_status" "app"."line_status" DEFAULT 'approved' NOT NULL,
	"reject_reason" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."order_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"customer_id" uuid NOT NULL,
	"agent_id" uuid,
	"status" "app"."order_status" DEFAULT 'Pending Approval' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"placed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"placed_by" text NOT NULL,
	"placed_by_user_id" uuid,
	"salesperson_id" uuid,
	"pay_mode" "app"."pay_mode" DEFAULT 'Normal' NOT NULL,
	"proforma_offer_id" uuid,
	"proforma_label" text,
	"proforma_pct" numeric(5, 2) DEFAULT 0 NOT NULL,
	"partial" boolean DEFAULT false NOT NULL,
	"reject_reason" text DEFAULT '' NOT NULL,
	"hold_reason" text DEFAULT '' NOT NULL,
	"delivery_mode" "app"."delivery_mode" DEFAULT 'Ready Delivery' NOT NULL,
	"delivery_date" date,
	"expected_delivery" date,
	"transport" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"cut_length" numeric(12, 2),
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"lr" text DEFAULT '' NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"subtotal" numeric(16, 2) NOT NULL,
	"discount_pct" numeric(5, 2) NOT NULL,
	"discount" numeric(16, 2) NOT NULL,
	"proforma_discount" numeric(16, 2) NOT NULL,
	"taxable" numeric(16, 2) NOT NULL,
	"cgst" numeric(16, 2) NOT NULL,
	"sgst" numeric(16, 2) NOT NULL,
	"total" numeric(16, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "app"."orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."cart_items" ADD CONSTRAINT "cart_items_user_id_carts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."carts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."cart_items" ADD CONSTRAINT "cart_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "app"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."carts" ADD CONSTRAINT "carts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."carts" ADD CONSTRAINT "carts_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."carts" ADD CONSTRAINT "carts_editing_order_id_orders_id_fk" FOREIGN KEY ("editing_order_id") REFERENCES "app"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_events" ADD CONSTRAINT "order_events_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_idempotency" ADD CONSTRAINT "order_idempotency_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_idempotency" ADD CONSTRAINT "order_idempotency_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "app"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "app"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "app"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_placed_by_user_id_users_id_fk" FOREIGN KEY ("placed_by_user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_salesperson_id_salespersons_id_fk" FOREIGN KEY ("salesperson_id") REFERENCES "app"."salespersons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."orders" ADD CONSTRAINT "orders_proforma_offer_id_proforma_offers_id_fk" FOREIGN KEY ("proforma_offer_id") REFERENCES "app"."proforma_offers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cart_items_user_idx" ON "app"."cart_items" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "order_events_order_idx" ON "app"."order_events" USING btree ("order_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "order_items_position_key" ON "app"."order_items" USING btree ("order_id","position");--> statement-breakpoint
CREATE INDEX "order_items_product_idx" ON "app"."order_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "app"."orders" USING btree ("status","placed_at");--> statement-breakpoint
CREATE INDEX "orders_customer_idx" ON "app"."orders" USING btree ("customer_id","placed_at");--> statement-breakpoint
CREATE INDEX "orders_agent_idx" ON "app"."orders" USING btree ("agent_id","placed_at");--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."proforma_offers" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."cart_items" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."carts" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."order_events" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."order_idempotency" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."order_items" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."orders" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);