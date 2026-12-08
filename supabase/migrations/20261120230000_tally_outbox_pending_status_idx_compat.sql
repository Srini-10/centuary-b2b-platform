-- Migration: Temporary Compatibility Index for origin/main deployed API
--
-- CRITICAL WARNING / BLOCKER:
-- This index matches origin/main's `ON CONFLICT (company_id, kind, ref_id) WHERE status = 'pending'`
-- so that the existing deployed API on Vercel can approve orders without crashing.
--
-- MUST BE DROPPED BEFORE OFFLINE_SYNC_V2 IS ENABLED:
-- If offline_sync_v2 is enabled for a company while this index exists, any order with
-- more than one pending event in tally_outbox (e.g. an order create followed by an alter or cancel)
-- will violate this unique index and abort.
-- Drop command: DROP INDEX IF EXISTS app.tally_outbox_pending_status_idx;

CREATE UNIQUE INDEX IF NOT EXISTS tally_outbox_pending_status_idx
ON app.tally_outbox (company_id, kind, ref_id)
WHERE (status = 'pending');
