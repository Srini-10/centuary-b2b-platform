-- Migration: Update tally_outbox_pending_key to allow multiple sequential events per order
DROP INDEX IF EXISTS app.tally_outbox_pending_key;

CREATE UNIQUE INDEX tally_outbox_pending_key
    ON app.tally_outbox (company_id, kind, ref_id)
    WHERE status = 'pending' AND order_id IS NULL;
