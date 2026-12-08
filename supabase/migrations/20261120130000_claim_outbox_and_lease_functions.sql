-- Migration 4: Atomic Claim Outbox and Lease Management Functions
-- Rollback note:
--   DROP FUNCTION IF EXISTS app.claim_outbox(TEXT, UUID, INT);
--   DROP FUNCTION IF EXISTS app.release_expired_leases();

-- 1. Function to release expired connector leases back to 'pending'
CREATE OR REPLACE FUNCTION app.release_expired_leases()
RETURNS INTEGER AS $$
DECLARE
    v_released_count INTEGER;
BEGIN
    UPDATE app.tally_outbox
    SET status = 'pending',
        claimed_by = NULL,
        claimed_until = NULL,
        updated_at = now()
    WHERE status = 'syncing'
      AND claimed_until < now();

    GET DIAGNOSTICS v_released_count = ROW_COUNT;
    RETURN v_released_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Function to atomically claim pending outbox events
-- Rules:
--   - Claims only status = 'pending' where next_retry_at <= now().
--   - 'failed' is terminal and must be retried via review API.
--   - Strictly enforces per-order sequential order: skips any event if an earlier
--     event for the same order is not yet in 'synced' status.
--   - Uses FOR UPDATE SKIP LOCKED to support concurrent connector safety without race conditions.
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
    -- First, automatically clean up any expired leases
    PERFORM app.release_expired_leases();

    RETURN QUERY
    WITH eligible_events AS (
        SELECT o.id
        FROM app.tally_outbox o
        WHERE o.company_id = p_company_id
          AND o.status = 'pending'
          AND o.next_retry_at <= now()
          -- Sequential enforcement for events of the same order:
          -- No earlier event for this order can exist unless it is already 'synced'
          AND NOT EXISTS (
              SELECT 1
              FROM app.tally_outbox prior
              WHERE prior.order_id = o.order_id
                AND prior.event_seq < o.event_seq
                AND prior.status != 'synced'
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
        RETURNING target.id, target.order_id, target.event_seq, target.event_type, target.tally_guid, target.payload, target.retry_count, target.attempts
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
