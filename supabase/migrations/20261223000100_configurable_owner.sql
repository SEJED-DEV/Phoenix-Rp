-- Remove the legacy installation-specific Owner assignment.
-- The active owner is configured through PHOENIX_OWNER_DISCORD_ID and
-- receives the locked Owner role on their next successful login.
delete from public.staff_user_roles
where role_id in (select id from public.staff_roles where name = 'Owner');
