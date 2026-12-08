-- The narration Tally holds for a Sales Order, kept so an edit made there shows in the app too.
ALTER TABLE "app"."orders" ADD COLUMN IF NOT EXISTS "tally_so_narration" text DEFAULT '' NOT NULL;
