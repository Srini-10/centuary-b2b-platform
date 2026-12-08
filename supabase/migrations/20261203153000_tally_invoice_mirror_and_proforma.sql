-- Store full Tally voucher mirror snapshot on invoices and sync Vch Type = PROFORMA vouchers into app.tally_proformas.

ALTER TABLE app.invoices
  ADD COLUMN IF NOT EXISTS tally_snapshot jsonb;

CREATE TABLE IF NOT EXISTS app.tally_proformas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES app.companies(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES app.orders(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES app.customers(id) ON DELETE RESTRICT,
  tally_voucher_guid text NOT NULL UNIQUE,
  number text NOT NULL,
  date timestamp with time zone NOT NULL,
  order_ref text NOT NULL DEFAULT '',
  party text NOT NULL DEFAULT '',
  gstin text NOT NULL DEFAULT '',
  subtotal numeric(16, 2) NOT NULL,
  discount numeric(16, 2) NOT NULL DEFAULT 0,
  taxable numeric(16, 2) NOT NULL,
  cgst numeric(16, 2) NOT NULL DEFAULT 0,
  sgst numeric(16, 2) NOT NULL DEFAULT 0,
  igst numeric(16, 2) NOT NULL DEFAULT 0,
  total numeric(16, 2) NOT NULL,
  transport text NOT NULL DEFAULT '',
  booked_to text NOT NULL DEFAULT '',
  lr text NOT NULL DEFAULT '',
  cancelled boolean NOT NULL DEFAULT false,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tally_proformas_company_date_idx
  ON app.tally_proformas (company_id, date);

CREATE INDEX IF NOT EXISTS tally_proformas_order_idx
  ON app.tally_proformas (order_id);

ALTER TABLE app.tally_proformas ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'app' AND tablename = 'tally_proformas' AND policyname = 'app_api_all'
  ) THEN
    CREATE POLICY app_api_all ON app.tally_proformas
      FOR ALL TO app_api
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
