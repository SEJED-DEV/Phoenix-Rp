-- Persist Discord role mappings and distinguish automatic sync from staff assignments.

alter table public.staff_roles
  add column if not exists discord_role_id text;

-- Recover mappings created by the earlier import flow, which stored the role ID in description.
update public.staff_roles
set discord_role_id = substring(description from 'Imported from Discord role ([0-9]{15,22})')
where discord_role_id is null
  and description ~ 'Imported from Discord role [0-9]{15,22}';

create index if not exists staff_roles_discord_role_id_idx
  on public.staff_roles (discord_role_id)
  where discord_role_id is not null;

alter table public.staff_user_roles
  add column if not exists assignment_source text not null default 'manual';

create index if not exists staff_user_roles_source_idx
  on public.staff_user_roles (discord_id, assignment_source);
