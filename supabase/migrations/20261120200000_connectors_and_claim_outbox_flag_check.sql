-- Migration: Connectors registration and revocation, plus claim_outbox company flag check

-- 1. Connectors Registration & Token Revocation Table
CREATE TABLE IF NOT EXISTS app.connectors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES app.companies(id) ON DELETE RESTRICT,
    connector_id TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
    token_id TEXT,
    issued_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES app.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_connectors_company_connector UNIQUE (company_id, connector_id)
);

CREATE INDEX IF NOT EXISTS idx_connectors_company_status ON app.connectors (company_id, status);

ALTER TABLE app.connectors ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN
        DROP POLICY IF EXISTS "app_api_all" ON app.connectors;
        CREATE POLICY "app_api_all" ON app.connectors AS PERMISSIVE FOR ALL TO app_api USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 2. Update app.claim_outbox to skip companies with offline_sync_v2 = false
CREATE OR REPLACE FUNCTION app.claim_outbox(
    p_connector_id TEXT,
    p_company_id UUID,
    p_batch_size INT DEFAULT 20
)
RETURNS TABLE (
    outbox_id UUID,
    order_id UUID,
    event_seq INTEGER,
    event_type TEXT,
    tally_guid TEXT,
    voucher_no TEXT,
    payload JSONB,
    retry_count INTEGER,
    attempts INTEGER
) AS $$
BEGIN
    -- Only companies with offline_sync_v2 = true can be claimed
    IF NOT EXISTS (
        SELECT 1 FROM app.companies WHERE id = p_company_id AND offline_sync_v2 = true
    ) THEN
        RETURN;
    END IF;

    -- Clean up expired leases
    PERFORM app.release_expired_leases();

    RETURN QUERY
    WITH eligible_events AS (
        SELECT o.id
        FROM app.tally_outbox o
        WHERE o.company_id = p_company_id
          AND o.status = 'pending'
          AND o.next_retry_at <= now()
          AND NOT EXISTS (
              SELECT 1
              FROM app.tally_outbox prior
              WHERE prior.order_id = o.order_id
                AND prior.event_seq < o.event_seq
                AND prior.status NOT IN ('synced', 'done')
          )
        ORDER BY o.event_seq ASC, o.created_at ASC
        LIMIT p_batch_size
        FOR UPDATE SKIP LOCKED
    ),
    claimed_events AS (
        UPDATE app.tally_outbox target
        SET status = 'syncing',
            claimed_by = p_connector_id,
            claimed_until = now() + INTERVAL '5 minutes',
            attempts = target.attempts + 1,
            picked_at = now(),
            updated_at = now()
        FROM eligible_events
        WHERE target.id = eligible_events.id
        RETURNING
            target.id,
            target.order_id,
            target.event_seq,
            target.event_type,
            target.tally_guid,
            target.payload,
            target.retry_count,
            target.attempts
    )
    SELECT
        c.id AS outbox_id,
        c.order_id,
        c.event_seq,
        c.event_type,
        c.tally_guid,
        ord.voucher_no,
        c.payload,
        c.retry_count,
        c.attempts
    FROM claimed_events c
    LEFT JOIN app.orders ord ON ord.id = c.order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
