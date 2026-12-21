-- Ensure server-side service_role can read/write app tables (idempotent).
do $$
declare t text;
declare tables text[] := array[
  'site_settings',
  'staff_roles',
  'staff_role_permissions',
  'staff_user_roles',
  'profiles',
  'notifications',
  'push_subscriptions',
  'audit_logs'
];
begin
  foreach t in array tables loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select, insert, update, delete on table public.%I to service_role', t);
    end if;
  end loop;
end $$;

grant usage, select on all sequences in schema public to service_role;

-- Ensure locked Owner role has every permission key used by the app.
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.key
from public.staff_roles r
cross join (values
  ('panel.access'),
  ('roles.manage'),
  ('members.manage'),
  ('settings.manage'),
  ('notifications.manage')
) as p(key)
where r.name = 'Owner'
on conflict do nothing;
