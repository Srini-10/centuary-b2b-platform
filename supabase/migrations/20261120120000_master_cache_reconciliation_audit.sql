-- Migration 3: Master Cache, Nightly Reconciliation Runs, and Audit Log
-- Rollback note:
--   DROP TABLE IF EXISTS app.audit_log;
--   DROP TABLE IF EXISTS app.reconciliation_runs;
--   DROP TABLE IF EXISTS app.master_cache;

-- 1. Master Cache Table (Tally Ledgers, Items, Tax Ledgers, UOMs)
CREATE TABLE IF NOT EXISTS app.master_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES app.companies(id) ON DELETE RESTRICT,
    kind TEXT NOT NULL CHECK (kind IN ('ledger', 'item', 'unit', 'tax')),
    tally_guid TEXT NOT NULL,
    name TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    tally_alterid BIGINT NOT NULL DEFAULT 0,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_master_cache_company_kind_guid UNIQUE (company_id, kind, tally_guid)
);

CREATE INDEX IF NOT EXISTS idx_master_cache_lookup
    ON app.master_cache (company_id, kind, name);

-- 2. Reconciliation Runs Table (Nightly comparison against Tally)
CREATE TABLE IF NOT EXISTS app.reconciliation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES app.companies(id) ON DELETE RESTRICT,
    voucher_type TEXT NOT NULL DEFAULT 'App Sales Order',
    app_count INTEGER NOT NULL,
    tally_count INTEGER NOT NULL,
    app_total_amount NUMERIC(16, 2) NOT NULL,
    tally_total_amount NUMERIC(16, 2) NOT NULL,
    max_tally_alterid BIGINT NOT NULL,
    discrepancies JSONB NOT NULL DEFAULT '[]',
    status TEXT NOT NULL CHECK (status IN ('matched', 'discrepancy_detected')),
    ran_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reconciliation_runs_company
    ON app.reconciliation_runs (company_id, ran_at DESC);

-- 3. Audit Log Table (Enhance existing app.audit_log with target_type, target_id, reason, details)
ALTER TABLE app.audit_log
    ADD COLUMN IF NOT EXISTS target_type TEXT,
    ADD COLUMN IF NOT EXISTS target_id UUID,
    ADD COLUMN IF NOT EXISTS reason TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_audit_log_target
    ON app.audit_log (company_id, target_type, target_id);

-- 4. Row Level Security & Realtime Scoping
ALTER TABLE app.master_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.reconciliation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.device_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.tally_outbox ENABLE ROW LEVEL SECURITY;

-- Helper to check if current DB session belongs to company staff/admin
CREATE OR REPLACE FUNCTION app.fn_is_admin_or_staff()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM app.users u
        WHERE u.id = auth.uid() AND u.kind = 'staff'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Master Cache: Admin/Staff only can read
DROP POLICY IF EXISTS p_master_cache_select ON app.master_cache;
CREATE POLICY p_master_cache_select ON app.master_cache
    FOR SELECT TO authenticated
    USING (app.fn_is_admin_or_staff());

-- Audit Log: Admin/Staff can read
DROP POLICY IF EXISTS p_audit_log_select ON app.audit_log;
CREATE POLICY p_audit_log_select ON app.audit_log
    FOR SELECT TO authenticated
    USING (app.fn_is_admin_or_staff());

-- Reconciliation Runs: Admin/Staff can read
DROP POLICY IF EXISTS p_reconciliation_runs_select ON app.reconciliation_runs;
CREATE POLICY p_reconciliation_runs_select ON app.reconciliation_runs
    FOR SELECT TO authenticated
    USING (app.fn_is_admin_or_staff());

-- Tally Outbox: Admin/Staff can view outbox status
DROP POLICY IF EXISTS p_tally_outbox_select ON app.tally_outbox;
CREATE POLICY p_tally_outbox_select ON app.tally_outbox
    FOR SELECT TO authenticated
    USING (app.fn_is_admin_or_staff());

-- API Role Access: ensure app_api has full access to new tables under RLS
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
        DROP POLICY IF EXISTS "app_api_all" ON app.devices;
        CREATE POLICY "app_api_all" ON app.devices AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);

        DROP POLICY IF EXISTS "app_api_all" ON app.device_counters;
        CREATE POLICY "app_api_all" ON app.device_counters AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);

        DROP POLICY IF EXISTS "app_api_all" ON app.master_cache;
        CREATE POLICY "app_api_all" ON app.master_cache AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);

        DROP POLICY IF EXISTS "app_api_all" ON app.reconciliation_runs;
        CREATE POLICY "app_api_all" ON app.reconciliation_runs AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);

        DROP POLICY IF EXISTS "app_api_all" ON app.tally_outbox;
        CREATE POLICY "app_api_all" ON app.tally_outbox AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);
    END IF;
END $$;

-- Add orders to realtime publication (orders expose sync_status without leaking raw outbox payloads)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime' AND schemaname = 'app' AND tablename = 'orders'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE app.orders;
        END IF;
    END IF;
END $$;
