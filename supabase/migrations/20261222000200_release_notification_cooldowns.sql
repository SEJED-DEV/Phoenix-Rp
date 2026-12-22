-- Durable cooldown state for staff release-available notifications.
-- One initial notice per release, then reminders at 24-hour intervals while pending.
-- A separate singleton throttle prevents notification bursts when many commits land.

create table if not exists public.release_notification_state (
  release_sha text primary key check (release_sha ~ '^[a-f0-9]{40}$'),
  last_notified_at timestamptz not null default now(),
  notification_count integer not null default 0 check (notification_count >= 0),
  resolved_at timestamptz null,
  updated_at timestamptz not null default now()
);

create table if not exists public.release_notification_throttle (
  id boolean primary key default true check (id = true),
  last_dispatched_at timestamptz not null default now()
);

alter table public.release_notification_state enable row level security;
alter table public.release_notification_throttle enable row level security;

grant all on public.release_notification_state to service_role;
grant all on public.release_notification_throttle to service_role;
