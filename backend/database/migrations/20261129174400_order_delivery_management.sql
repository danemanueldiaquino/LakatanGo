BEGIN;

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS expected_delivery_date DATE,
    ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(30),
    ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.orders'::regclass
          AND conname = 'orders_delivery_fields_check'
    ) THEN
        ALTER TABLE public.orders
            ADD CONSTRAINT orders_delivery_fields_check
            CHECK (
                (
                    delivery_status IS NULL
                    AND expected_delivery_date IS NULL
                    AND delivery_notes IS NULL
                    AND delivered_at IS NULL
                )
                OR
                (
                    delivery_status IS NOT NULL
                    AND
                    delivery_status IN (
                        'SCHEDULED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'
                    )
                    AND expected_delivery_date IS NOT NULL
                    AND (
                        (delivery_status = 'DELIVERED' AND delivered_at IS NOT NULL)
                        OR
                        (delivery_status <> 'DELIVERED' AND delivered_at IS NULL)
                    )
                )
            );
    END IF;
END
$migration$;

COMMIT;
