-- Tally files agents and suppliers under Sundry Creditors; the platform keeps that group on the agent's company assignment.
ALTER TABLE "app"."agent_companies" ADD COLUMN IF NOT EXISTS "tally_ledger_group" text DEFAULT 'Sundry Creditors' NOT NULL;
