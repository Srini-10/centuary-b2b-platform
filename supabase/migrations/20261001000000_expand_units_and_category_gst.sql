-- Expand unit enum to support Pieces, Pairs, Bundles from Tally
ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Pieces';
ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Pairs';
ALTER TYPE "app"."unit" ADD VALUE IF NOT EXISTS 'Bundles';

-- Add gst_rate to categories so stock items can inherit GST rate from parent stock groups
ALTER TABLE "app"."categories" ADD COLUMN IF NOT EXISTS "gst_rate" numeric(5, 2) DEFAULT 0 NOT NULL;
