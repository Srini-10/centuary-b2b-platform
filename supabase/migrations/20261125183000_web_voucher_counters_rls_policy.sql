-- Migration: Grant app_api permissive ALL access on app.web_voucher_counters
-- RLS was enabled in 20261120240000_web_voucher_counters.sql without a policy for app_api,
-- causing INSERT/UPDATE into app.web_voucher_counters during order approval to fail with RLS violation (500).
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
        DROP POLICY IF EXISTS "app_api_all" ON app.web_voucher_counters;
        CREATE POLICY "app_api_all" ON app.web_voucher_counters AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);
    END IF;
END $$;
