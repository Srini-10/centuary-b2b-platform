CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TYPE "app"."stock_status" AS ENUM('in', 'low', 'out');--> statement-breakpoint
CREATE TYPE "app"."unit" AS ENUM('Meters', 'Kgs');--> statement-breakpoint
CREATE TYPE "app"."record_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "app"."staff_role" AS ENUM('admin', 'finance', 'sales', 'packing');--> statement-breakpoint
CREATE TYPE "app"."user_kind" AS ENUM('staff', 'agent', 'customer');--> statement-breakpoint
CREATE SEQUENCE "app"."agent_login_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "app"."customer_login_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 2001 CACHE 1;--> statement-breakpoint
CREATE TABLE "app"."categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"short_no" text NOT NULL,
	"name" text NOT NULL,
	"category_id" uuid NOT NULL,
	"wth" numeric(6, 2) NOT NULL,
	"unit" "app"."unit" DEFAULT 'Meters' NOT NULL,
	"price" numeric(14, 2) NOT NULL,
	"gst_rate" numeric(5, 2) DEFAULT 5 NOT NULL,
	"batch" text DEFAULT '' NOT NULL,
	"benchmark" integer DEFAULT 0 NOT NULL,
	"stock_qty" numeric(14, 2),
	"stock_status" "app"."stock_status" DEFAULT 'in' NOT NULL,
	"stock_manual" boolean DEFAULT true NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"colors" text[] DEFAULT '{}'::text[] NOT NULL,
	"sizes" text[] DEFAULT '{}'::text[] NOT NULL,
	"gsm" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."login_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid,
	"login_id" text NOT NULL,
	"user_name" text,
	"role" text,
	"device" text,
	"ip" text,
	"place" text,
	"ok" boolean NOT NULL,
	"flag" text
);
--> statement-breakpoint
ALTER TABLE "app"."login_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"device" text,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "app"."refresh_tokens" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."salespersons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "salespersons_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "app"."salespersons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."staff_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"role" "app"."staff_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."staff_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "app"."user_kind" NOT NULL,
	"login_id" text NOT NULL,
	"email" text,
	"password_hash" text NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"status" "app"."record_status" DEFAULT 'active' NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."agents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"agency" text NOT NULL,
	"gst_pan" text NOT NULL,
	"mobile" text NOT NULL,
	"territory" text NOT NULL,
	"address" text NOT NULL,
	"commission_pct" numeric(5, 2) DEFAULT 0 NOT NULL,
	"joined_on" date DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agents_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "app"."agents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"business" text NOT NULL,
	"contact" text NOT NULL,
	"mobile" text NOT NULL,
	"email" text,
	"gst_no" text,
	"city" text NOT NULL,
	"address" text NOT NULL,
	"agent_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "app"."customers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "app"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."login_events" ADD CONSTRAINT "login_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."staff_profiles" ADD CONSTRAINT "staff_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."agents" ADD CONSTRAINT "agents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."customers" ADD CONSTRAINT "customers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."customers" ADD CONSTRAINT "customers_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "app"."agents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "products_short_no_key" ON "app"."products" USING btree ("short_no") WHERE "app"."products"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "login_events_lookup_idx" ON "app"."login_events" USING btree (lower("login_id"),"at");--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_idx" ON "app"."refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_login_id_key" ON "app"."users" USING btree (lower("login_id"));--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."categories" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."products" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."login_events" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."refresh_tokens" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."salespersons" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."staff_profiles" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."users" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."agents" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."customers" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);