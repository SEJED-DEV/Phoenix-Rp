-- Allow staff to pause a submission while they contact the applicant.
DO $$
DECLARE
  column_type text;
  type_name text;
  constraint_name text;
BEGIN
  SELECT data_type, udt_name INTO column_type, type_name
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'application_submissions'
    AND column_name = 'status';

  IF column_type = 'USER-DEFINED' THEN
    EXECUTE format('ALTER TYPE public.%I ADD VALUE IF NOT EXISTS %L', type_name, 'on_hold');
  ELSE
    FOR constraint_name IN
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = 'public.application_submissions'::regclass
        AND contype = 'c'
        AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
      EXECUTE format('ALTER TABLE public.application_submissions DROP CONSTRAINT %I', constraint_name);
    END LOOP;

    ALTER TABLE public.application_submissions
      ADD CONSTRAINT application_submissions_status_check
      CHECK (status IN ('pending', 'approved', 'denied', 'on_hold'));
  END IF;
END $$;
