CREATE TYPE "app"."tally_run_status" AS ENUM('Running', 'Success', 'Partial', 'Failed');--> statement-breakpoint
CREATE TABLE "app"."tally_commands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requested_by_id" uuid,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"picked_at" timestamp with time zone,
	"run_id" uuid
);
--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."tally_errors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"run_id" uuid,
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"message" text NOT NULL,
	"payload" jsonb,
	"resolved_at" timestamp with time zone,
	"resolved_by_id" uuid,
	"resolution" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."tally_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"trigger" text NOT NULL,
	"status" "app"."tally_run_status" DEFAULT 'Running' NOT NULL,
	"step" text DEFAULT '' NOT NULL,
	"pct" integer DEFAULT 0 NOT NULL,
	"records" integer DEFAULT 0 NOT NULL,
	"invoices" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"error" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."tally_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."tally_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"url" text DEFAULT 'http://localhost:9000' NOT NULL,
	"sync_user" text DEFAULT 'sync_bot' NOT NULL,
	"auto_sync" boolean DEFAULT true NOT NULL,
	"interval_minutes" integer DEFAULT 30 NOT NULL,
	"key_hash" text,
	"key_hint" text DEFAULT '' NOT NULL,
	"key_issued_at" timestamp with time zone,
	"seen_at" timestamp with time zone,
	"connector_version" text DEFAULT '' NOT NULL,
	"tally_reachable" boolean DEFAULT false NOT NULL,
	"company" text DEFAULT '' NOT NULL,
	"last_sync_at" timestamp with time zone,
	"cursors" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tally_settings_single_row" CHECK ("app"."tally_settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "app"."tally_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."invoices" ADD COLUMN "pdf_path" text;--> statement-breakpoint
ALTER TABLE "app"."payments" ADD COLUMN "tally_voucher_guid" text;--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ADD CONSTRAINT "tally_commands_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_commands" ADD CONSTRAINT "tally_commands_run_id_tally_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "app"."tally_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD CONSTRAINT "tally_errors_run_id_tally_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "app"."tally_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."tally_errors" ADD CONSTRAINT "tally_errors_resolved_by_id_users_id_fk" FOREIGN KEY ("resolved_by_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tally_errors_at_idx" ON "app"."tally_errors" USING btree ("at");--> statement-breakpoint
CREATE INDEX "tally_runs_started_idx" ON "app"."tally_runs" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_tally_share_key" ON "app"."payments" USING btree ("tally_voucher_guid","invoice_id");--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_commands" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_errors" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_runs" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "app_api_all" ON "app"."tally_settings" AS PERMISSIVE FOR ALL TO "app_api" USING (true) WITH CHECK (true);