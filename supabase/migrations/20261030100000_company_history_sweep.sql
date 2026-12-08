-- A company can be switched on years into its bookkeeping. Until its whole book has been read in one pass, every sync
-- sweeps from the books' first day instead of from the cursor a previous connector left, so old orders, invoices,
-- payments and parties arrive on their own — with no install on the PC and no cursor reset by hand.
ALTER TABLE "app"."companies" ADD COLUMN IF NOT EXISTS "history_synced_at" timestamp with time zone;
