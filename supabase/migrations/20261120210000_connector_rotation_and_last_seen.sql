-- Migration: Connector token rotation grace period and last_seen_at tracking

ALTER TABLE app.connectors
    ADD COLUMN IF NOT EXISTS previous_token_id TEXT,
    ADD COLUMN IF NOT EXISTS previous_token_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;
