-- Allow directory-backed profiles to exist before a member completes OAuth login.
-- A null last_login_at distinguishes a provisioned profile from an authenticated account.
alter table public.profiles
  alter column last_login_at drop not null;
