-- Staff panel, profiles, notifications, push subscriptions
-- Adds DB-managed roles/permissions. The locked owner is configured server-side.

create table if not exists public.profiles (
  discord_id text primary key,
  username text not null,
  avatar text not null default '',
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default '#d0a86a',
  icon text not null default 'user',
  description text not null default '',
  is_system boolean not null default false,
  locked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.staff_role_permissions (
  role_id uuid not null references public.staff_roles(id) on delete cascade,
  permission_key text not null,
  primary key (role_id, permission_key)
);

create table if not exists public.staff_user_roles (
  discord_id text not null references public.profiles(discord_id) on delete cascade,
  role_id uuid not null references public.staff_roles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (discord_id, role_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null references public.profiles(discord_id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '',
  kind text not null default 'info',
  read_at timestamptz null,
  created_at timestamptz not null default now()
);
create index if not exists notifications_discord_id_created_at_idx on public.notifications(discord_id, created_at desc);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null references public.profiles(discord_id) on delete cascade,
  endpoint text not null unique,
  p256dh_enc text not null,
  auth_enc text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_discord_id_idx on public.push_subscriptions(discord_id);

alter table public.profiles enable row level security;
alter table public.staff_roles enable row level security;
alter table public.staff_role_permissions enable row level security;
alter table public.staff_user_roles enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;

-- No public policies: server uses service role for staff/notification operations.

insert into public.staff_roles (name, color, icon, description, is_system, locked)
values
  ('Owner', '#d86a4a', 'crown', 'Full access. Locked owner account.', true, true),
  ('Admin', '#d0a86a', 'shield', 'Administrative access.', true, false),
  ('User', '#8aa0b8', 'user', 'Default community member role.', true, false)
on conflict (name) do nothing;

-- Owner permissions
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
cross join (values ('panel.access'),('roles.manage'),('members.manage'),('settings.manage'),('notifications.manage')) as p(permission_key)
where r.name = 'Owner'
on conflict do nothing;

-- Admin permissions
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
cross join (values ('panel.access'),('roles.manage'),('members.manage'),('settings.manage'),('notifications.manage')) as p(permission_key)
where r.name = 'Admin'
on conflict do nothing;

-- Seed locked owner profile placeholder; real username/avatar updated on login.
insert into public.profiles (discord_id, username, avatar)
values ('985444871722631199', 'sejed.dev', '')
on conflict (discord_id) do nothing;

insert into public.staff_user_roles (discord_id, role_id)
select '985444871722631199', r.id
from public.staff_roles r
where r.name = 'Owner'
on conflict do nothing;
