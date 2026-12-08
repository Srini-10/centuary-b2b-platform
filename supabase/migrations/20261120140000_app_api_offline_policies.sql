-- Migration: Grant app_api permissive ALL access on new offline sync tables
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
