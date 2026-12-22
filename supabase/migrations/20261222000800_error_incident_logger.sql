-- Persistent application error incidents for the owner-only diagnostic center.
create table if not exists public.error_incidents (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null,
  source text not null default 'client',
  severity text not null default 'error' check (severity in ('warning','error','fatal')),
  message text not null,
  stack text not null default '',
  route text not null default '',
  actor_discord_id text null,
  actor_username text null,
  user_agent text not null default '',
  environment text not null default 'production',
  metadata jsonb not null default '{}'::jsonb,
  occurrences integer not null default 1 check (occurrences > 0),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  resolved_at timestamptz null
);

create index if not exists error_incidents_created_at_idx
  on public.error_incidents (created_at desc);
create index if not exists error_incidents_fingerprint_last_seen_idx
  on public.error_incidents (fingerprint, last_seen_at desc);
create index if not exists error_incidents_unresolved_idx
  on public.error_incidents (created_at desc)
  where resolved_at is null;

alter table public.error_incidents enable row level security;
revoke all on table public.error_incidents from anon, authenticated;
grant select, insert, update, delete on table public.error_incidents to service_role;
