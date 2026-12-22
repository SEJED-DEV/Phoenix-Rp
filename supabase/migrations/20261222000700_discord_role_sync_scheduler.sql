-- Shared role-sync lease and opt-out list for roles deliberately deleted from Manage Site Roles.
create table if not exists public.discord_role_sync_state (
  id smallint primary key default 1 check (id = 1),
  lock_token uuid null,
  locked_until timestamptz null,
  last_started_at timestamptz null,
  last_completed_at timestamptz null,
  last_requested_by text null,
  last_error text null
);
insert into public.discord_role_sync_state (id) values (1) on conflict (id) do nothing;
alter table public.discord_role_sync_state enable row level security;
grant select, insert, update, delete on table public.discord_role_sync_state to service_role;

create table if not exists public.discord_role_sync_exclusions (
  discord_role_id text primary key,
  role_name text not null default '',
  excluded_by text null,
  excluded_at timestamptz not null default now()
);
alter table public.discord_role_sync_exclusions enable row level security;
grant select, insert, update, delete on table public.discord_role_sync_exclusions to service_role;

alter table public.discord_member_scans
  add column if not exists lock_token uuid;

create or replace function public.acquire_discord_role_sync(
  p_lock_token uuid,
  p_actor text,
  p_force boolean default false
)
returns table(acquired boolean, reason text, last_completed_at timestamptz, locked_until timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_state public.discord_role_sync_state%rowtype;
begin
  insert into public.discord_role_sync_state (id) values (1) on conflict (id) do nothing;
  select * into current_state
    from public.discord_role_sync_state
    where id = 1
    for update;

  if current_state.lock_token is not null and current_state.locked_until > now() then
    return query select false, 'already_running'::text, current_state.last_completed_at, current_state.locked_until;
    return;
  end if;

  if not p_force and current_state.last_completed_at is not null
    and current_state.last_completed_at > now() - interval '24 hours' then
    return query select false, 'not_due'::text, current_state.last_completed_at, null::timestamptz;
    return;
  end if;

  update public.discord_role_sync_state
    set lock_token = p_lock_token,
        locked_until = now() + interval '30 minutes',
        last_started_at = now(),
        last_requested_by = p_actor,
        last_error = null
    where id = 1;

  return query select true, 'acquired'::text, current_state.last_completed_at, now() + interval '30 minutes';
end;
$$;

revoke all on function public.acquire_discord_role_sync(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.acquire_discord_role_sync(uuid, text, boolean) to service_role;
