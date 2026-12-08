-- Add IGST column to invoices and orders to support Inter-State sales
ALTER TABLE "app"."invoices" ADD COLUMN IF NOT EXISTS "igst" numeric(16, 2) DEFAULT 0 NOT NULL;
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "igst" numeric(16, 2) DEFAULT 0 NOT NULL;
