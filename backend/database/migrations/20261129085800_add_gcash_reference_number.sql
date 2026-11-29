BEGIN;

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS gcash_reference_number VARCHAR(100);

COMMIT;
