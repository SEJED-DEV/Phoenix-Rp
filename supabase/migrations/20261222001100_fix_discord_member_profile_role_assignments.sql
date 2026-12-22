-- Restrict automatic Phoenix role assignments to Discord members with an existing profiles row.
-- staff_user_roles.discord_id has a foreign key to profiles.discord_id; the directory
-- intentionally contains all guild members, not only people who have signed into Phoenix.
create or replace function public.apply_discord_member_page(
  p_scan_id uuid,
  p_members jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  member jsonb;
  member_id text;
  member_roles text[];
  previous_roles text[];
  member_count integer := 0;
  member_exists boolean;
  v_role_id text;
begin
  if p_members is null or jsonb_typeof(p_members) <> 'array' then
    raise exception 'p_members must be a JSON array';
  end if;

  for member in select value from jsonb_array_elements(p_members)
  loop
    member_id := member->>'id';
    if member_id is null or member_id !~ '^[0-9]{15,22}$' then
      raise exception 'Invalid Discord member ID in page';
    end if;

    select coalesce(role_ids, '{}') into previous_roles
      from public.discord_member_directory
      where discord_id = member_id
      for update;
    member_exists := found;
    if not member_exists then previous_roles := '{}'; end if;

    select coalesce(array_agg(value), '{}') into member_roles
      from jsonb_array_elements_text(coalesce(member->'roleIds', '[]'::jsonb));

    if exists (select 1 from unnest(member_roles) r where r !~ '^[0-9]{15,22}$') then
      raise exception 'Invalid Discord role ID for member %', member_id;
    end if;

    insert into public.discord_member_directory (
      discord_id, username, display_name, avatar, role_ids, is_in_guild,
      first_seen_at, last_seen_at, last_role_sync_at, last_scan_id
    ) values (
      member_id,
      coalesce(member->>'username', member_id),
      coalesce(member->>'displayName', ''),
      coalesce(member->>'avatar', ''),
      member_roles, true, now(), now(), now(), p_scan_id
    )
    on conflict (discord_id) do update set
      username = excluded.username,
      display_name = excluded.display_name,
      avatar = excluded.avatar,
      role_ids = excluded.role_ids,
      is_in_guild = true,
      last_seen_at = excluded.last_seen_at,
      last_role_sync_at = excluded.last_role_sync_at,
      last_scan_id = excluded.last_scan_id;

    if member_exists then
      -- Role history is derived from the locked previous snapshot and is committed
      -- in the same transaction as the new snapshot and assignment set.
      for v_role_id in select unnest(member_roles) except select unnest(previous_roles)
      loop
        insert into public.discord_member_role_events
          (discord_id, role_id, action, reason, source)
        values (member_id, v_role_id, 'added',
          'Detected during directory sync.', 'discord_scan');
      end loop;
      for v_role_id in select unnest(previous_roles) except select unnest(member_roles)
      loop
        insert into public.discord_member_role_events
          (discord_id, role_id, action, reason, source)
        values (member_id, v_role_id, 'removed',
          'Detected during directory sync.', 'discord_scan');
      end loop;
    end if;

    delete from public.staff_user_roles sur
      where sur.discord_id = member_id
        and sur.assignment_source = 'discord'
        and not exists (
          select 1
          from public.staff_roles sr
          where sr.id = sur.role_id
            and sr.discord_role_id = any(member_roles)
        );

    -- staff_user_roles.discord_id references profiles.discord_id. The directory
    -- contains every guild member, but Phoenix role assignments are only valid
    -- for accounts that have a corresponding Phoenix profile.
    insert into public.staff_user_roles (discord_id, role_id, assignment_source)
    select member_id, sr.id, 'discord'
      from public.profiles p
      cross join public.staff_roles sr
      where p.discord_id = member_id
        and sr.discord_role_id = any(member_roles)
    on conflict (discord_id, role_id) do update
      set assignment_source = 'discord'
      where staff_user_roles.assignment_source = 'discord';

    member_count := member_count + 1;
  end loop;

  return member_count;
end;
$$;

revoke all on function public.apply_discord_member_page(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_discord_member_page(uuid, jsonb) to service_role;
