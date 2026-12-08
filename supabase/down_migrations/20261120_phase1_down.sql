-- supabase/down_migrations/20261120_phase1_down.sql
BEGIN;

-- 1. Restore Realtime publication (drop table if it was added)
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

-- 2. Drop RPC Functions & Triggers
DROP FUNCTION IF EXISTS app.claim_outbox(text, uuid, integer);
DROP FUNCTION IF EXISTS app.release_expired_leases();
DROP FUNCTION IF EXISTS app.fn_check_order_clock_skew();

DROP TRIGGER IF EXISTS trg_prevent_order_delete ON app.orders;
DROP FUNCTION IF EXISTS app.fn_prevent_order_delete();

DROP TRIGGER IF EXISTS trg_orders_clock_skew ON app.orders;
DROP FUNCTION IF EXISTS app.fn_orders_clock_skew();

DROP POLICY IF EXISTS p_audit_log_select ON app.audit_log;
DROP POLICY IF EXISTS p_tally_outbox_select ON app.tally_outbox;
DROP POLICY IF EXISTS p_master_cache_select ON app.master_cache;
DROP POLICY IF EXISTS p_reconciliation_runs_select ON app.reconciliation_runs;
DROP FUNCTION IF EXISTS app.fn_is_admin_or_staff();

-- 3. Revert app.orders Columns & Constraints
ALTER TABLE app.orders DROP CONSTRAINT IF EXISTS uq_orders_device_fy_counter;
ALTER TABLE app.orders DROP CONSTRAINT IF EXISTS uq_orders_company_voucher_no;
DROP INDEX IF EXISTS app.idx_orders_device_fy_counter;
DROP INDEX IF EXISTS app.idx_orders_company_voucher_no;
DROP INDEX IF EXISTS app.idx_orders_company_sync_status;

-- Revert 20261120220000: drop orders_company_number_idx and restore orders_number_unique
DROP INDEX IF EXISTS app.orders_company_number_idx;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_number_unique') THEN
        ALTER TABLE app.orders ADD CONSTRAINT orders_number_unique UNIQUE (number);
    END IF;
END $$;

ALTER TABLE app.orders
    DROP COLUMN IF EXISTS voucher_no,
    DROP COLUMN IF EXISTS device_id,
    DROP COLUMN IF EXISTS device_code,
    DROP COLUMN IF EXISTS fy,
    DROP COLUMN IF EXISTS counter,
    DROP COLUMN IF EXISTS device_created_at,
    DROP COLUMN IF EXISTS device_sent_at,
    DROP COLUMN IF EXISTS server_received_at,
    DROP COLUMN IF EXISTS corrected_created_at,
    DROP COLUMN IF EXISTS clock_skew_ms,
    DROP COLUMN IF EXISTS clock_skew_flag,
    DROP COLUMN IF EXISTS sync_status;

-- 4. Revert app.companies Columns
ALTER TABLE app.companies DROP COLUMN IF EXISTS offline_sync_v2;

-- 5. Convert new statuses back to legacy statuses before restoring old CHECK constraint
UPDATE app.tally_outbox SET status = 'done' WHERE status = 'synced';
UPDATE app.tally_outbox SET status = 'picked' WHERE status = 'syncing';
UPDATE app.tally_outbox SET status = 'failed' WHERE status = 'needs_review';

-- 6. Revert app.tally_outbox to Pre-Phase 1 State
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS uq_tally_outbox_order_seq;
DROP INDEX IF EXISTS app.idx_tally_outbox_claimable;
DROP INDEX IF EXISTS app.idx_tally_outbox_order_status;
DROP INDEX IF EXISTS app.tally_outbox_pending_key;

ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_status_check;
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_event_type_check;
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_error_code_check;
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS chk_outbox_order_guid;
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_order_id_fkey;

ALTER TABLE app.tally_outbox
    DROP COLUMN IF EXISTS order_id,
    DROP COLUMN IF EXISTS event_seq,
    DROP COLUMN IF EXISTS event_type,
    DROP COLUMN IF EXISTS tally_guid,
    DROP COLUMN IF EXISTS tally_alterid,
    DROP COLUMN IF EXISTS claimed_by,
    DROP COLUMN IF EXISTS claimed_until,
    DROP COLUMN IF EXISTS next_retry_at,
    DROP COLUMN IF EXISTS retry_count,
    DROP COLUMN IF EXISTS error_code,
    DROP COLUMN IF EXISTS error_message,
    DROP COLUMN IF EXISTS reviewed_by,
    DROP COLUMN IF EXISTS reviewed_at,
    DROP COLUMN IF EXISTS synced_at;

-- Restore original pending index (original pre-phase1 table had no status check constraint)
DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;
CREATE UNIQUE INDEX tally_outbox_pending_key
    ON app.tally_outbox (company_id, kind, ref_id) WHERE status = 'pending';

-- 7. Drop New Phase 1 Tables & Types
DROP TABLE IF EXISTS app.connectors CASCADE;
DROP TABLE IF EXISTS app.reconciliation_runs CASCADE;
DROP TABLE IF EXISTS app.tally_reconciliation CASCADE;
DROP TABLE IF EXISTS app.master_cache CASCADE;
DROP TABLE IF EXISTS app.tally_master_cache CASCADE;
DROP TABLE IF EXISTS app.device_counters CASCADE;
DROP TABLE IF EXISTS app.web_voucher_counters CASCADE;
DROP TABLE IF EXISTS app.devices CASCADE;

-- 8. Clean Added Columns from Pre-existing app.audit_log
DROP INDEX IF EXISTS app.idx_audit_log_target;
ALTER TABLE app.audit_log
    DROP COLUMN IF EXISTS target_type,
    DROP COLUMN IF EXISTS target_id,
    DROP COLUMN IF EXISTS reason,
    DROP COLUMN IF EXISTS details;

COMMIT;
