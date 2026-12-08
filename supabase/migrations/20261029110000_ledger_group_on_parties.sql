-- Tally files each party ledger under a ledger group of its own; the platform keeps that name so the office can filter its customers and agents group by group.
ALTER TABLE "app"."customer_companies" ADD COLUMN IF NOT EXISTS "tally_ledger_group" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "app"."tally_parties" ADD COLUMN IF NOT EXISTS "tally_ledger_group" text DEFAULT '' NOT NULL;
