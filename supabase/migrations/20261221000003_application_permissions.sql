-- Grant applications.manage permission (Owner + Whitelister + Head Whitelister)
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
join (values ('panel.access'),('roles.manage'),('members.manage'),('settings.manage'),('notifications.manage'),('applications.manage')) as p(permission_key) on true
where r.name = 'Owner'
on conflict do nothing;

insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
join (values ('panel.access'),('applications.manage')) as p(permission_key) on true
where r.name = 'Whitelister' or r.name ilike '%Head Whitelister%'
on conflict do nothing;
