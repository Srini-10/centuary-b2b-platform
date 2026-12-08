-- Migration: Add offline_sync_v2 boolean flag to app.companies (default false)
-- When false, legacy connector behavior (enqueue and pick) is completely preserved without event_seq gating.

ALTER TABLE app.companies ADD COLUMN IF NOT EXISTS offline_sync_v2 boolean NOT NULL DEFAULT false;
