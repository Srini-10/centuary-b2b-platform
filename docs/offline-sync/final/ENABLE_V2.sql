-- ============================================================================
-- OFFLINE SYNC V2 CUTOVER SCRIPT
-- ============================================================================
-- IMPORTANT NOTICE:
-- DO NOT RUN THIS SCRIPT UNTIL THE NEW API CODE FROM THIS BRANCH IS FULLY
-- DEPLOYED TO PRODUCTION.
--
-- Why: The legacy deployed API on origin/main relies on the unique partial index
-- `tally_outbox_pending_status_idx` to handle `ON CONFLICT (company_id, kind, ref_id)
-- WHERE status = 'pending'`. Dropping the index while the old API is running will
-- cause order approvals to crash.
--
-- Once the new API is live, this index MUST be dropped before enabling Offline
-- Sync V2 for any company, because V2 allows multiple queued outbox events
-- (e.g. Create followed by Alter or Cancel) per order.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STEP 1: READ-ONLY PRE-CHECKS
-- ----------------------------------------------------------------------------
-- Replace :company_id with the target company's UUID.
-- \set company_id '00000000-0000-0000-0000-000000000000'

-- 1a. Verify the compatibility index exists
SELECT
    schemaname,
    tablename,
    indexname
FROM pg_indexes
WHERE schemaname = 'app'
  AND tablename = 'tally_outbox'
  AND indexname = 'tally_outbox_pending_status_idx';
-- Expected: 1 row returned. If 0 rows, the index is already dropped.

-- 1b. Verify no active or in-flight outbox rows exist for target company
-- (includes 'pending', 'syncing', 'needs_review', and legacy 'picked')
SELECT
    id,
    order_id,
    event_seq,
    status,
    created_at
FROM app.tally_outbox
WHERE company_id = '00000000-0000-0000-0000-000000000000' -- TARGET_COMPANY_ID
  AND status IN ('pending', 'syncing', 'needs_review', 'picked');
-- Expected: 0 rows. All outstanding changes must be completed or settled first.

-- 1c. Verify the target company's offline_sync_v2 flag is currently FALSE
SELECT
    id,
    name,
    offline_sync_v2
FROM app.companies
WHERE id = '00000000-0000-0000-0000-000000000000'; -- TARGET_COMPANY_ID
-- Expected: 1 row with offline_sync_v2 = false.

-- ----------------------------------------------------------------------------
-- STEP 2: DROP THE COMPATIBILITY INDEX
-- ----------------------------------------------------------------------------
DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;

-- ----------------------------------------------------------------------------
-- STEP 3: POST-CHECKS
-- ----------------------------------------------------------------------------
-- Confirm the index was completely dropped
SELECT COUNT(*) AS index_exists_count
FROM pg_indexes
WHERE schemaname = 'app'
  AND tablename = 'tally_outbox'
  AND indexname = 'tally_outbox_pending_status_idx';
-- Expected: index_exists_count = 0.

-- ----------------------------------------------------------------------------
-- STEP 4: FLIP OFFLINE_SYNC_V2 FLAG FOR TARGET COMPANY
-- ----------------------------------------------------------------------------
-- NOTE: The CPM Admin API normally toggles this flag via the company management
-- endpoint and automatically writes an immutable entry into app.audit_log.
-- Prefer toggling via CPM Admin UI / API.
-- If performing manual database cutover, run:

UPDATE app.companies
SET offline_sync_v2 = true,
    updated_at = now()
WHERE id = '00000000-0000-0000-0000-000000000000' -- TARGET_COMPANY_ID
  AND offline_sync_v2 = false;

-- Confirm company flag is active:
SELECT id, name, offline_sync_v2
FROM app.companies
WHERE id = '00000000-0000-0000-0000-000000000000';

-- ============================================================================
-- ROLLBACK PROCEDURE (EMERGENCY REVERSAL)
-- ============================================================================
-- If V2 needs to be disabled and reverted back to legacy mode:
--
-- 1. Revert company flag:
-- UPDATE app.companies
-- SET offline_sync_v2 = false,
--     updated_at = now()
-- WHERE id = '00000000-0000-0000-0000-000000000000';
--
-- 2. Re-create the compatibility index:
-- CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
-- ON app.tally_outbox (company_id, kind, ref_id)
-- WHERE (status = 'pending');
-- ============================================================================
