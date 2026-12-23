create table if not exists public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  source text not null,
  route text not null,
  actor_discord_id text,
  actor_username text,
  identity_kind text not null check (identity_kind in ('user', 'visitor')),
  window_started_at timestamptz not null,
  window_seconds integer not null check (window_seconds between 1 and 86400),
  request_limit integer not null check (request_limit between 1 and 100000),
  blocked_at timestamptz not null default now(),
  environment text not null default 'unknown'
);

create index if not exists rate_limit_events_blocked_at_idx
  on public.rate_limit_events (blocked_at desc);
create index if not exists rate_limit_events_route_idx
  on public.rate_limit_events (route, blocked_at desc);

alter table public.rate_limit_events enable row level security;
revoke all on public.rate_limit_events from anon, authenticated;
grant select, insert on public.rate_limit_events to service_role;
