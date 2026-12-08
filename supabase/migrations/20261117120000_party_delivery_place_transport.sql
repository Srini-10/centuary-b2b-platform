-- A party's own Delivery Place and Transport Name are kept in its Tally ledger's Mailing Details, not on each voucher's
-- Dispatch Details, so the platform keeps them on the party and starts every order for it from them.
ALTER TABLE "app"."customer_companies" ADD COLUMN IF NOT EXISTS "tally_delivery_place" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."customer_companies" ADD COLUMN IF NOT EXISTS "tally_transport_name" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."agent_companies" ADD COLUMN IF NOT EXISTS "tally_delivery_place" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."agent_companies" ADD COLUMN IF NOT EXISTS "tally_transport_name" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."tally_parties" ADD COLUMN IF NOT EXISTS "delivery_place" text DEFAULT '' NOT NULL;
ALTER TABLE "app"."tally_parties" ADD COLUMN IF NOT EXISTS "transport_name" text DEFAULT '' NOT NULL;
-- Kept so a ledger whose Mailing Details spell these two fields differently can be read without a new connector release.
ALTER TABLE "app"."tally_parties" ADD COLUMN IF NOT EXISTS "mailing_details" jsonb DEFAULT '{}'::jsonb NOT NULL;
