-- Migration: Restrict app.claim_outbox to V2 sales_order rows (order_id IS NOT NULL AND kind = 'sales_order')
-- Non-order masters/receipts (ledger, stock_group, stock_item, receipt) remain handled by legacy pick().
CREATE OR REPLACE FUNCTION app.claim_outbox(
    p_connector_id TEXT,
    p_company_id UUID,
    p_batch_size INTEGER DEFAULT 20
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
    IF NOT EXISTS (
        SELECT 1 FROM app.companies WHERE id = p_company_id AND offline_sync_v2 = true
    ) THEN
        RETURN;
    END IF;

    PERFORM app.release_expired_leases();

    RETURN QUERY
    WITH eligible_events AS (
        SELECT o.id
        FROM app.tally_outbox o
        WHERE o.company_id = p_company_id
          AND o.kind = 'sales_order'
          AND o.order_id IS NOT NULL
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
    LEFT JOIN app.orders ord ON ord.id = c.order_id
    ORDER BY c.event_seq ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
