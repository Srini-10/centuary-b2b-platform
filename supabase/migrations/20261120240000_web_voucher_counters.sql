-- Migration: Server-assigned voucher counters for Web Admin (flag-ON companies)
-- Format: APP/<FY>/WEB-<counter>
CREATE TABLE IF NOT EXISTS app.web_voucher_counters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES app.companies(id) ON DELETE CASCADE,
    fy TEXT NOT NULL,
    last_counter INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_web_voucher_counters UNIQUE (company_id, fy)
);

CREATE INDEX IF NOT EXISTS idx_web_voucher_counters_lookup ON app.web_voucher_counters(company_id, fy);
ALTER TABLE app.web_voucher_counters ENABLE ROW LEVEL SECURITY;
GRANT ALL ON app.web_voucher_counters TO app_api;
