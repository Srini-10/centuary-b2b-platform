-- Support typed automated offers (proforma / volume / general) and store applied offer snapshots on orders.
-- Clean up historical rows stamped with old hardcoded 2%/3%/5% volume slabs when no actual rupee discount applied.

ALTER TABLE app.proforma_offers
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'proforma';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'proforma_offers_type_check'
      AND conrelid = 'app.proforma_offers'::regclass
  ) THEN
    ALTER TABLE app.proforma_offers
      ADD CONSTRAINT proforma_offers_type_check CHECK (type IN ('proforma', 'volume', 'general'));
  END IF;
END $$;

ALTER TABLE app.orders
  ADD COLUMN IF NOT EXISTS discount_offer_id uuid REFERENCES app.proforma_offers(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS discount_label text,
  ADD COLUMN IF NOT EXISTS applied_offers jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE app.orders
SET applied_offers = jsonb_build_array(
  jsonb_build_object(
    'id', proforma_offer_id::text,
    'type', 'proforma',
    'label', COALESCE(NULLIF(BTRIM(proforma_label), ''), 'Proforma offer'),
    'pct', proforma_pct
  )
)
WHERE proforma_offer_id IS NOT NULL
  AND proforma_pct > 0
  AND applied_offers = '[]'::jsonb;

UPDATE app.orders
SET discount_pct = 0
WHERE discount = 0
  AND discount_pct > 0
  AND discount_offer_id IS NULL;

UPDATE app.invoices
SET discount_pct = 0
WHERE discount = 0
  AND discount_pct > 0;
