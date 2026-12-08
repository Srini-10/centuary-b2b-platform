-- Tally holds an item's rates in lists of its own: a selling price, and one rate per price level the books set up. The
-- platform follows what the books already hold instead of inventing a level, so it remembers every rate the last read
-- brought and the single level its own price was written back to ('' is the item's selling price).
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "tally_prices" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."products" ADD COLUMN IF NOT EXISTS "tally_price_level" text DEFAULT '' NOT NULL;
