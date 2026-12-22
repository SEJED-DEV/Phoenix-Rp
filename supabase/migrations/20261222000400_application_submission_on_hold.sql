-- Allow staff to pause a submission while they contact the applicant.
DO $$
DECLARE constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.application_submissions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.application_submissions DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

ALTER TABLE public.application_submissions
  ADD CONSTRAINT application_submissions_status_check
  CHECK (status IN ('pending', 'approved', 'denied', 'on_hold'));
