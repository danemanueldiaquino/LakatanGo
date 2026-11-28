BEGIN;

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20),
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20);

ALTER TABLE public.orders
    ALTER COLUMN payment_method DROP DEFAULT,
    ALTER COLUMN payment_method DROP NOT NULL,
    ALTER COLUMN payment_status DROP DEFAULT,
    ALTER COLUMN payment_status DROP NOT NULL;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.orders'::regclass
          AND conname = 'orders_payment_method_check'
    ) THEN
        ALTER TABLE public.orders
            ADD CONSTRAINT orders_payment_method_check
            CHECK (payment_method IS NULL OR payment_method IN ('GCASH', 'COD'));
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.orders'::regclass
          AND conname = 'orders_payment_status_check'
    ) THEN
        ALTER TABLE public.orders
            ADD CONSTRAINT orders_payment_status_check
            CHECK (
                payment_status IS NULL
                OR payment_status IN ('PENDING_VERIFICATION', 'UNPAID', 'PAID')
            );
    END IF;
END
$migration$;

COMMIT;
