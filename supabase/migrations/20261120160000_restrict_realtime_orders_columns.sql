-- Migration: Restrict app.orders columns published to supabase_realtime
-- Ensures only minimal sync metadata is broadcasted, guarding sensitive financial/customer columns.
-- Rollback note:
--   DO $$ BEGIN
--       IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
--           IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'app' AND tablename = 'orders') THEN
--               ALTER PUBLICATION supabase_realtime DROP TABLE app.orders;
--               ALTER PUBLICATION supabase_realtime ADD TABLE app.orders;
--           END IF;
--       END IF;
--   END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime' AND schemaname = 'app' AND tablename = 'orders'
        ) THEN
            ALTER PUBLICATION supabase_realtime DROP TABLE app.orders;
        END IF;
        ALTER PUBLICATION supabase_realtime ADD TABLE app.orders (id, company_id, sync_status, voucher_no, updated_at);
    END IF;
END $$;
