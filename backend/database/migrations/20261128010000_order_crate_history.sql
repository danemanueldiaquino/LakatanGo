BEGIN;

ALTER TABLE public.order_items
    ADD COLUMN IF NOT EXISTS crate_id BIGINT,
    ADD COLUMN IF NOT EXISTS crate_weight_kg NUMERIC(8,2);

DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.order_items'::regclass
          AND conname = 'order_items_crate_id_fkey'
          AND (
              contype <> 'f'
              OR confrelid <> 'public.product_crates'::regclass
              OR conkey <> ARRAY[
                  (
                      SELECT attnum
                      FROM pg_attribute
                      WHERE attrelid = 'public.order_items'::regclass
                        AND attname = 'crate_id'
                        AND NOT attisdropped
                  )
              ]::SMALLINT[]
              OR confkey <> ARRAY[
                  (
                      SELECT attnum
                      FROM pg_attribute
                      WHERE attrelid = 'public.product_crates'::regclass
                        AND attname = 'id'
                        AND NOT attisdropped
                  )
              ]::SMALLINT[]
              OR NOT convalidated
              OR confmatchtype <> 's'
              OR confdeltype <> 'a'
              OR confupdtype <> 'a'
              OR condeferrable
              OR condeferred
          )
    ) THEN
        RAISE EXCEPTION
            'Migration stopped: order_items_crate_id_fkey is incompatible';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.order_items'::regclass
          AND conname = 'order_items_crate_id_fkey'
          AND contype = 'f'
    ) THEN
        ALTER TABLE public.order_items
            ADD CONSTRAINT order_items_crate_id_fkey
            FOREIGN KEY (crate_id) REFERENCES public.product_crates(id);
    END IF;
END
$migration$;

DO $migration$
DECLARE
    existing_constraint RECORD;
    normalized_definition TEXT;
    expected_definition TEXT;
BEGIN
    CREATE TEMP TABLE order_history_check_reference (
        crate_id BIGINT,
        crate_weight_kg NUMERIC(8,2),
        quantity INTEGER,
        CONSTRAINT order_items_crate_history_check CHECK (
            (crate_id IS NULL AND crate_weight_kg IS NULL)
            OR
            (
                crate_id IS NOT NULL
                AND crate_weight_kg IS NOT NULL
                AND crate_weight_kg > 0
                AND quantity = 1
            )
        )
    );

    SELECT pg_get_constraintdef(c.oid, true)
    INTO expected_definition
    FROM pg_constraint AS c
    WHERE c.conrelid = 'pg_temp.order_history_check_reference'::regclass
      AND c.conname = 'order_items_crate_history_check';

    SELECT c.oid, pg_get_constraintdef(c.oid, true) AS definition
    INTO existing_constraint
    FROM pg_constraint AS c
    WHERE c.conrelid = 'public.order_items'::regclass
      AND c.contype = 'c'
      AND c.conname = 'order_items_crate_history_check';

    IF existing_constraint.oid IS NOT NULL THEN
        normalized_definition := regexp_replace(
            lower(existing_constraint.definition), '\s+', '', 'g'
        );

        IF normalized_definition <> regexp_replace(
            lower(expected_definition), '\s+', '', 'g'
        ) THEN
            RAISE EXCEPTION
                'Migration stopped: existing order_items_crate_history_check constraint is incompatible';
        END IF;
    ELSE
        ALTER TABLE public.order_items
            ADD CONSTRAINT order_items_crate_history_check CHECK (
                (crate_id IS NULL AND crate_weight_kg IS NULL)
                OR
                (
                    crate_id IS NOT NULL
                    AND crate_weight_kg IS NOT NULL
                    AND crate_weight_kg > 0
                    AND quantity = 1
                )
            );
    END IF;

    DROP TABLE pg_temp.order_history_check_reference;
END
$migration$;

CREATE OR REPLACE FUNCTION pg_temp.order_history_index_matches(
    candidate_index OID,
    target_table REGCLASS,
    expected_columns TEXT[],
    expected_options SMALLINT[]
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM pg_index AS idx
        JOIN pg_class AS index_class ON index_class.oid = idx.indexrelid
        JOIN pg_am AS access_method ON access_method.oid = index_class.relam
        WHERE idx.indexrelid = candidate_index
          AND idx.indrelid = target_table
          AND idx.indisvalid
          AND idx.indisready
          AND idx.indislive
          AND NOT idx.indisunique
          AND NOT idx.indisprimary
          AND NOT idx.indisexclusion
          AND idx.indpred IS NULL
          AND idx.indexprs IS NULL
          AND idx.indnkeyatts = cardinality(expected_columns)
          AND idx.indnatts = cardinality(expected_columns)
          AND access_method.amname = 'btree'
          AND (
              SELECT array_agg(attribute.attname::TEXT ORDER BY key_column.ordinality)
              FROM unnest(idx.indkey) WITH ORDINALITY AS key_column(attnum, ordinality)
              JOIN pg_attribute AS attribute
                ON attribute.attrelid = idx.indrelid
               AND attribute.attnum = key_column.attnum
              WHERE key_column.ordinality <= idx.indnkeyatts
          ) = expected_columns
          AND (
              SELECT array_agg(option_value::SMALLINT ORDER BY option_column.ordinality)
              FROM unnest(idx.indoption) WITH ORDINALITY AS option_column(option_value, ordinality)
          ) = expected_options
          AND NOT EXISTS (
              SELECT 1
              FROM unnest(idx.indclass) WITH ORDINALITY AS operator_class(opclass_oid, ordinality)
              JOIN pg_opclass AS opclass
                ON opclass.oid = operator_class.opclass_oid
              WHERE NOT opclass.opcdefault
          )
          AND NOT EXISTS (
              SELECT 1
              FROM unnest(idx.indcollation) WITH ORDINALITY AS index_collation(collation_oid, ordinality)
              JOIN unnest(idx.indkey) WITH ORDINALITY AS key_column(attnum, ordinality)
                USING (ordinality)
              JOIN pg_attribute AS attribute
                ON attribute.attrelid = idx.indrelid
               AND attribute.attnum = key_column.attnum
              WHERE index_collation.collation_oid <> attribute.attcollation
          )
    );
$function$;

DO $migration$
DECLARE
    expected RECORD;
    named_index OID;
    has_compatible_index BOOLEAN;
BEGIN
    FOR expected IN
        SELECT *
        FROM (VALUES
            ('public.order_items'::REGCLASS, 'order_items', 'order_items_order_id_idx', ARRAY['order_id']::TEXT[], ARRAY[0]::SMALLINT[]),
            ('public.order_items'::REGCLASS, 'order_items', 'order_items_crate_id_idx', ARRAY['crate_id']::TEXT[], ARRAY[0]::SMALLINT[]),
            ('public.orders'::REGCLASS, 'orders', 'orders_status_order_date_idx', ARRAY['status', 'order_date']::TEXT[], ARRAY[0, 3]::SMALLINT[]),
            ('public.orders'::REGCLASS, 'orders', 'orders_user_id_idx', ARRAY['user_id']::TEXT[], ARRAY[0]::SMALLINT[])
        ) AS definitions(table_oid, table_name, index_name, columns, options)
    LOOP
        SELECT index_class.oid
        INTO named_index
        FROM pg_class AS index_class
        JOIN pg_namespace AS index_schema
          ON index_schema.oid = index_class.relnamespace
        WHERE index_schema.nspname = 'public'
          AND index_class.relname = expected.index_name
          AND index_class.relkind IN ('i', 'I');

        IF named_index IS NOT NULL
           AND NOT pg_temp.order_history_index_matches(
               named_index,
               expected.table_oid,
               expected.columns,
               expected.options
           )
        THEN
            RAISE EXCEPTION
                'Migration stopped: existing index % has an incompatible definition',
                expected.index_name;
        END IF;

        SELECT EXISTS (
            SELECT 1
            FROM pg_index AS idx
            WHERE idx.indrelid = expected.table_oid
              AND pg_temp.order_history_index_matches(
                  idx.indexrelid,
                  expected.table_oid,
                  expected.columns,
                  expected.options
              )
        )
        INTO has_compatible_index;

        IF NOT has_compatible_index THEN
            EXECUTE format(
                'CREATE INDEX %I ON public.%I (%s)',
                expected.index_name,
                expected.table_name,
                CASE expected.index_name
                    WHEN 'orders_status_order_date_idx' THEN 'status, order_date DESC'
                    ELSE expected.columns[1]
                END
            );
        END IF;
    END LOOP;
END
$migration$;

CREATE OR REPLACE FUNCTION public.prevent_active_crate_double_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
DECLARE
    existing_status TEXT;
    crate_status TEXT;
    actual_crate_weight NUMERIC(8,2);
BEGIN
    IF TG_OP = 'UPDATE'
       AND OLD.crate_id IS NOT NULL
       AND NEW.crate_id IS DISTINCT FROM OLD.crate_id
    THEN
        RAISE EXCEPTION
            'Changing an existing crate assignment is not allowed';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.order_id IS DISTINCT FROM OLD.order_id THEN
        RAISE EXCEPTION
            'Moving an existing order item to another order is not allowed';
    END IF;

    IF TG_OP = 'UPDATE'
       AND OLD.crate_id IS NOT NULL
       AND NEW.crate_id IS NULL
    THEN
        RAISE EXCEPTION
            'Removing an existing crate assignment is not allowed';
    END IF;

    IF NEW.crate_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT crate.status, crate.weight_kg
    INTO crate_status, actual_crate_weight
    FROM public.product_crates AS crate
    WHERE crate.id = NEW.crate_id
      AND crate.product_id = NEW.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Crate % does not belong to product %',
            NEW.crate_id,
            NEW.product_id;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF crate_status <> 'AVAILABLE' THEN
            RAISE EXCEPTION
                'Crate % is not AVAILABLE',
                NEW.crate_id;
        END IF;
        IF NEW.crate_weight_kg IS DISTINCT FROM actual_crate_weight THEN
            RAISE EXCEPTION
                'Crate weight snapshot for crate % does not match the stored crate weight',
                NEW.crate_id;
        END IF;
    ELSIF NEW.crate_id IS DISTINCT FROM OLD.crate_id
       OR NEW.product_id IS DISTINCT FROM OLD.product_id
    THEN
        IF crate_status <> 'AVAILABLE' THEN
            RAISE EXCEPTION
                'Crate % is not AVAILABLE',
                NEW.crate_id;
        END IF;
        IF NEW.crate_weight_kg IS DISTINCT FROM actual_crate_weight THEN
            RAISE EXCEPTION
                'Crate weight snapshot for crate % does not match the stored crate weight',
                NEW.crate_id;
        END IF;
    ELSIF NEW.crate_weight_kg IS DISTINCT FROM OLD.crate_weight_kg THEN
        RAISE EXCEPTION
            'Crate weight snapshots cannot be changed after assignment';
    END IF;

    SELECT orders.status
    INTO existing_status
    FROM public.order_items AS items
    JOIN public.orders AS orders ON orders.id = items.order_id
    WHERE items.crate_id = NEW.crate_id
      AND items.id IS DISTINCT FROM NEW.id
      AND orders.status IN ('PENDING', 'APPROVED', 'COMPLETED')
    LIMIT 1;

    IF existing_status IS NOT NULL THEN
        RAISE EXCEPTION 'Crate % is already assigned to an active or completed order',
            NEW.crate_id;
    END IF;

    RETURN NEW;
END;
$function$;

DO $migration$
DECLARE
    duplicate_crate_id BIGINT;
    duplicate_assignment_count BIGINT;
BEGIN
    SELECT items.crate_id, count(*)
    INTO duplicate_crate_id, duplicate_assignment_count
    FROM public.order_items AS items
    JOIN public.orders AS orders
      ON orders.id = items.order_id
    WHERE items.crate_id IS NOT NULL
      AND orders.status IN ('PENDING', 'APPROVED', 'COMPLETED')
    GROUP BY items.crate_id
    HAVING count(*) > 1
    ORDER BY items.crate_id
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION
            'Migration stopped: crate % is assigned to % active or completed order items',
            duplicate_crate_id,
            duplicate_assignment_count;
    END IF;
END
$migration$;

DROP TRIGGER IF EXISTS prevent_active_crate_double_assignment
    ON public.order_items;

CREATE TRIGGER prevent_active_crate_double_assignment
BEFORE INSERT OR UPDATE OF crate_id, crate_weight_kg, order_id, product_id
ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.prevent_active_crate_double_assignment();

COMMIT;
