-- Migration 2: Upgrade app.tally_outbox In-Place for Offline Sync & Sequential Processing
-- Rollback note:
--   DROP INDEX IF EXISTS app.idx_tally_outbox_claimable;
--   ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS uq_tally_outbox_order_seq;
--   ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS chk_outbox_order_guid;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS synced_at;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS reviewed_at;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS reviewed_by;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS error_message;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS error_code;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS retry_count;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS next_retry_at;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS claimed_until;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS claimed_by;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS tally_alterid;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS tally_guid;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS event_type;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS event_seq;
--   ALTER TABLE app.tally_outbox DROP COLUMN IF EXISTS order_id;

-- 1. Add new columns to app.tally_outbox
ALTER TABLE app.tally_outbox
    ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES app.orders(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS event_seq INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'create',
    ADD COLUMN IF NOT EXISTS tally_guid TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS tally_alterid BIGINT,
    ADD COLUMN IF NOT EXISTS claimed_by TEXT,
    ADD COLUMN IF NOT EXISTS claimed_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS error_code TEXT,
    ADD COLUMN IF NOT EXISTS error_message TEXT,
    ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES app.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ;

-- 2. Update status constraint to support new lifecycle while preserving legacy compatibility
ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_status_check;
ALTER TABLE app.tally_outbox ADD CONSTRAINT tally_outbox_status_check
    CHECK (status IN ('pending', 'syncing', 'synced', 'failed', 'needs_review', 'picked', 'done'));

ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_event_type_check;
ALTER TABLE app.tally_outbox ADD CONSTRAINT tally_outbox_event_type_check
    CHECK (event_type IN ('create', 'alter', 'cancel', 'verify_manual'));

ALTER TABLE app.tally_outbox DROP CONSTRAINT IF EXISTS tally_outbox_error_code_check;
ALTER TABLE app.tally_outbox ADD CONSTRAINT tally_outbox_error_code_check
    CHECK (error_code IS NULL OR error_code IN ('LOCKED_PERIOD', 'LEDGER_MISSING', 'ITEM_MISSING', 'DUPLICATE_NUMBER', 'UNKNOWN'));

-- 3. Data Migration & Backfill
-- Copy retry count from existing attempts
UPDATE app.tally_outbox
SET retry_count = COALESCE(attempts, 0)
WHERE retry_count = 0 AND attempts > 0;

-- Map legacy 'picked' to 'syncing' with claimed_until = now() so leases immediately expire
UPDATE app.tally_outbox
SET status = 'syncing',
    claimed_until = now()
WHERE status = 'picked';

-- Map legacy 'done' to 'synced' with synced_at = done_at
UPDATE app.tally_outbox
SET status = 'synced',
    synced_at = COALESCE(done_at, updated_at, now())
WHERE status = 'done';

-- Link order_id and populate event_type for existing sales order outbox records
UPDATE app.tally_outbox o
SET order_id = o.ref_id,
    event_type = CASE WHEN o.action = 'cancel' THEN 'cancel' ELSE 'create' END
FROM app.orders ord
WHERE o.kind = 'sales_order' AND o.ref_id = ord.id AND o.order_id IS NULL;

-- Backfill deterministic tally_guid from the order UUID (all events of one order share the same GUID)
UPDATE app.tally_outbox o
SET tally_guid = COALESCE(NULLIF(ord.tally_so_guid, ''), ord.id::text, o.ref_id::text)
FROM app.orders ord
WHERE (o.kind = 'sales_order' OR o.order_id IS NOT NULL)
  AND (o.order_id = ord.id OR o.ref_id = ord.id)
  AND o.tally_guid = '';

-- Backfill event_seq with ROW_NUMBER() per order to guarantee uniqueness on existing history
WITH numbered AS (
    SELECT id,
           ROW_NUMBER() OVER (
               PARTITION BY COALESCE(order_id, ref_id)
               ORDER BY created_at ASC, id ASC
           ) AS seq
    FROM app.tally_outbox
    WHERE kind = 'sales_order' OR order_id IS NOT NULL
)
UPDATE app.tally_outbox o
SET event_seq = n.seq
FROM numbered n
WHERE o.id = n.id;

-- 4. Enforce non-empty GUID constraint on all order events
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_outbox_order_guid'
    ) THEN
        ALTER TABLE app.tally_outbox ADD CONSTRAINT chk_outbox_order_guid
            CHECK (order_id IS NULL OR (tally_guid IS NOT NULL AND length(trim(tally_guid)) > 0));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_tally_outbox_order_seq'
    ) THEN
        ALTER TABLE app.tally_outbox ADD CONSTRAINT uq_tally_outbox_order_seq
            UNIQUE (order_id, event_seq);
    END IF;
END $$;

-- 5. Partial Claim Index (claims status = 'pending' only with next_retry_at <= now())
DROP INDEX IF EXISTS app.idx_tally_outbox_claimable;
CREATE INDEX idx_tally_outbox_claimable
    ON app.tally_outbox (company_id, next_retry_at, event_seq)
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_tally_outbox_order_status
    ON app.tally_outbox (order_id, status);
