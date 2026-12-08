-- Migration: Drop app.orders from supabase_realtime publication
-- Flutter client uses NestJS REST API and does not subscribe directly to Supabase Realtime

DO $$ BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_publication_rel pr
        JOIN pg_class c ON c.oid = pr.prrelid
        JOIN pg_publication p ON p.oid = pr.prpubid
        WHERE p.pubname = 'supabase_realtime' AND c.relname = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime DROP TABLE app.orders;
    END IF;
END $$;
