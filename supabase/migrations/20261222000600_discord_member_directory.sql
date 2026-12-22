-- Durable Discord member directory and role history.
create table if not exists public.discord_member_directory (
  discord_id text primary key,
  username text not null,
  display_name text not null default '',
  avatar text not null default '',
  role_ids text[] not null default '{}',
  is_in_guild boolean not null default true,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_role_sync_at timestamptz not null default now(),
  last_scan_id uuid null
);
create index if not exists discord_member_directory_username_idx on public.discord_member_directory (lower(username));
create index if not exists discord_member_directory_display_name_idx on public.discord_member_directory (lower(display_name));
create index if not exists discord_member_directory_guild_seen_idx on public.discord_member_directory (is_in_guild, last_seen_at desc);

create table if not exists public.discord_member_role_events (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null,
  role_id text not null,
  role_name text not null default '',
  action text not null check (action in ('added','removed','restored')),
  actor_discord_id text null,
  actor_username text null,
  reason text not null default '',
  source text not null default 'discord_scan',
  external_id text null,
  created_at timestamptz not null default now()
);
create index if not exists discord_member_role_events_member_created_idx on public.discord_member_role_events (discord_id, created_at desc);
create unique index if not exists discord_member_role_events_external_id_idx on public.discord_member_role_events (external_id);

alter table public.discord_member_directory enable row level security;
alter table public.discord_member_role_events enable row level security;
grant select, insert, update, delete on table public.discord_member_directory to service_role;
grant select, insert, update, delete on table public.discord_member_role_events to service_role;

create table if not exists public.discord_member_scans (
  id uuid primary key,
  started_by text not null,
  status text not null check (status in ('running','completed','failed')),
  started_at timestamptz not null default now(),
  completed_at timestamptz null
);
create index if not exists discord_member_scans_started_by_idx
  on public.discord_member_scans (started_by, started_at desc);
alter table public.discord_member_scans enable row level security;
grant select, insert, update, delete on table public.discord_member_scans to service_role;
