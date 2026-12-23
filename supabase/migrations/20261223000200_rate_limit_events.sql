-- Durable, atomic rate limiting and observable blocked-request events.
create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now()
);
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
  blocked_count integer not null default 1 check (blocked_count >= 1),
  blocked_at timestamptz not null default now(),
  environment text not null default 'unknown'
);
create index if not exists rate_limit_events_blocked_at_idx on public.rate_limit_events (blocked_at desc);
create index if not exists rate_limit_events_route_idx on public.rate_limit_events (route, blocked_at desc);

alter table public.rate_limit_buckets enable row level security;
alter table public.rate_limit_events enable row level security;
revoke all on public.rate_limit_buckets from anon, authenticated;
revoke all on public.rate_limit_events from anon, authenticated;
grant select, insert, update, delete on public.rate_limit_buckets to service_role;
grant select, insert, update on public.rate_limit_events to service_role;

create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_request_limit integer
)
returns table(allowed boolean, request_count integer, window_started_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_bucket public.rate_limit_buckets%rowtype;
begin
  if p_bucket_key is null or length(p_bucket_key) <> 64
     or p_window_seconds < 1 or p_window_seconds > 86400
     or p_request_limit < 1 or p_request_limit > 100000 then
    raise exception 'invalid_rate_limit_parameters';
  end if;

  insert into public.rate_limit_buckets(bucket_key, window_started_at, request_count, updated_at)
  values (p_bucket_key, v_now, 1, v_now)
  on conflict (bucket_key) do nothing;

  select * into v_bucket
  from public.rate_limit_buckets
  where bucket_key = p_bucket_key
  for update;

  if v_bucket.window_started_at + make_interval(secs => p_window_seconds) <= v_now then
    update public.rate_limit_buckets
    set window_started_at = v_now, request_count = 1, updated_at = v_now
    where bucket_key = p_bucket_key
    returning * into v_bucket;
  else
    update public.rate_limit_buckets
    set request_count = request_count + 1, updated_at = v_now
    where bucket_key = p_bucket_key
    returning * into v_bucket;
  end if;

  return query select
    (v_bucket.request_count <= p_request_limit),
    v_bucket.request_count,
    v_bucket.window_started_at;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Keep bucket storage bounded without relying on process memory.
create or replace function public.prune_rate_limit_buckets()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_deleted integer;
begin
  delete from public.rate_limit_buckets
  where updated_at < now() - interval '2 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function public.prune_rate_limit_buckets() from public, anon, authenticated;
grant execute on function public.prune_rate_limit_buckets() to service_role;
