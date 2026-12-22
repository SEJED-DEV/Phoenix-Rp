-- Explain automatic inactivity-based incident closure in the owner Errors Center.
alter table public.error_incidents
  add column if not exists resolution_note text null;
