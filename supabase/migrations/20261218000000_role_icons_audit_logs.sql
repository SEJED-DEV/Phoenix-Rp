-- Role icons + audit logs
alter table public.staff_roles add column if not exists icon text not null default 'user';

update public.staff_roles set icon = 'crown' where name = 'Owner' and (icon is null or icon = 'user' or icon = '');
update public.staff_roles set icon = 'shield' where name = 'Admin' and (icon is null or icon = 'user' or icon = '');
update public.staff_roles set icon = 'user' where name = 'User' and (icon is null or icon = '');

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  discord_id text null,
  username text null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  page text not null default '',
  user_agent text not null default ''
);
create index if not exists audit_logs_created_at_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_discord_id_idx on public.audit_logs(discord_id);

alter table public.audit_logs enable row level security;
-- no public policies
