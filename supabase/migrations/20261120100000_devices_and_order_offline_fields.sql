-- Migration 1: Devices, Device Counters, and Order Offline Fields
-- Rollback note:
--   DROP TRIGGER IF EXISTS trg_prevent_order_delete ON app.orders;
--   DROP TRIGGER IF EXISTS trg_orders_clock_skew ON app.orders;
--   DROP FUNCTION IF EXISTS app.fn_prevent_order_delete();
--   DROP FUNCTION IF EXISTS app.fn_orders_clock_skew();
--   ALTER TABLE app.orders DROP CONSTRAINT IF EXISTS uq_orders_device_fy_counter;
--   ALTER TABLE app.orders DROP CONSTRAINT IF EXISTS uq_orders_company_voucher_no;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS clock_skew_flag;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS corrected_created_at;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS server_received_at;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS device_sent_at;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS device_created_at;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS counter;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS fy;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS device_code;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS device_id;
--   ALTER TABLE app.orders DROP COLUMN IF EXISTS voucher_no;
--   DROP TABLE IF EXISTS app.device_counters;
--   DROP TABLE IF EXISTS app.devices;

-- 1. Devices Table
CREATE TABLE IF NOT EXISTS app.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES app.companies(id) ON DELETE RESTRICT,
    device_code TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
    registered_by UUID REFERENCES app.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_devices_company_code UNIQUE (company_id, device_code)
);

CREATE INDEX IF NOT EXISTS idx_devices_company_status ON app.devices (company_id, status);

-- 2. Per-Device, Per-FY Counters Table
CREATE TABLE IF NOT EXISTS app.device_counters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES app.devices(id) ON DELETE CASCADE,
    fy TEXT NOT NULL,
    last_counter INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_device_counters_device_fy UNIQUE (device_id, fy)
);

CREATE INDEX IF NOT EXISTS idx_device_counters_device_fy ON app.device_counters (device_id, fy);

-- 3. Enhance app.orders with offline numbering and timestamp verification
ALTER TABLE app.orders
    ADD COLUMN IF NOT EXISTS voucher_no TEXT,
    ADD COLUMN IF NOT EXISTS device_id UUID REFERENCES app.devices(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS device_code TEXT,
    ADD COLUMN IF NOT EXISTS fy TEXT,
    ADD COLUMN IF NOT EXISTS counter INTEGER,
    ADD COLUMN IF NOT EXISTS device_created_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS device_sent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS server_received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN IF NOT EXISTS corrected_created_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS clock_skew_flag BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'syncing', 'synced', 'failed', 'needs_review'));

-- Backfill legacy orders with voucher_no = tally_so_number or formatted reference if available
UPDATE app.orders
SET voucher_no = COALESCE(NULLIF(tally_so_number, ''), 'LEGACY/' || order_number)
WHERE voucher_no IS NULL AND order_number IS NOT NULL;

-- Enforce per-company voucher uniqueness and per-device counter uniqueness
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_orders_company_voucher_no'
    ) THEN
        ALTER TABLE app.orders ADD CONSTRAINT uq_orders_company_voucher_no UNIQUE (company_id, voucher_no);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_orders_device_fy_counter'
    ) THEN
        ALTER TABLE app.orders ADD CONSTRAINT uq_orders_device_fy_counter UNIQUE (device_id, fy, counter);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_company_sync_status ON app.orders (company_id, sync_status, created_at);

-- 4. Clock Skew Trigger (BEFORE INSERT ONLY - server_received_at cannot be overwritten on update)
CREATE OR REPLACE FUNCTION app.fn_orders_clock_skew()
RETURNS TRIGGER AS $$
DECLARE
    v_skew_seconds NUMERIC;
    v_offset INTERVAL;
BEGIN
    NEW.server_received_at := now();

    -- Ensure device_created_at is populated
    IF NEW.device_created_at IS NULL THEN
        NEW.device_created_at := NEW.server_received_at;
    END IF;

    -- Evaluate skew using device_sent_at (the device clock at the exact time of upload)
    IF NEW.device_sent_at IS NOT NULL THEN
        v_skew_seconds := abs(EXTRACT(EPOCH FROM (NEW.device_sent_at - NEW.server_received_at)));
        NEW.clock_skew_flag := (v_skew_seconds > 300); -- Flag if drift exceeds 5 minutes

        IF NEW.clock_skew_flag THEN
            v_offset := (NEW.server_received_at - NEW.device_sent_at);
            BEGIN
                NEW.corrected_created_at := NEW.device_created_at + v_offset;
            EXCEPTION WHEN OTHERS THEN
                NEW.corrected_created_at := NEW.server_received_at;
            END;
            NEW.ordered_at := COALESCE(NEW.corrected_created_at, NEW.server_received_at);
        ELSE
            NEW.corrected_created_at := NEW.device_created_at;
            NEW.ordered_at := COALESCE(NEW.ordered_at, NEW.device_created_at);
        END IF;
    ELSE
        -- Fallback if client did not send device_sent_at
        v_skew_seconds := abs(EXTRACT(EPOCH FROM (NEW.device_created_at - NEW.server_received_at)));
        NEW.clock_skew_flag := (v_skew_seconds > 300);
        NEW.corrected_created_at := CASE WHEN NEW.clock_skew_flag THEN NEW.server_received_at ELSE NEW.device_created_at END;
        NEW.ordered_at := COALESCE(NEW.ordered_at, NEW.corrected_created_at);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_clock_skew ON app.orders;
CREATE TRIGGER trg_orders_clock_skew
BEFORE INSERT ON app.orders
FOR EACH ROW EXECUTE FUNCTION app.fn_orders_clock_skew();

-- 5. Hard-Delete Prevention Trigger
CREATE OR REPLACE FUNCTION app.fn_prevent_order_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Hard delete is forbidden on app.orders. Transition the status to Cancelled instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_order_delete ON app.orders;
CREATE TRIGGER trg_prevent_order_delete
BEFORE DELETE ON app.orders
FOR EACH ROW EXECUTE FUNCTION app.fn_prevent_order_delete();
