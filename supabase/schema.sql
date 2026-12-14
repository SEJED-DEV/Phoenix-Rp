-- Theme preference storage for phoenixrp.online
-- Run this in your Supabase SQL editor.

create table if not exists public.theme_preferences (
  visitor_id text primary key,
  theme text not null check (theme in ('phoenix', 'light', 'dark', 'system')),
  updated_at timestamptz not null default now()
);

alter table public.theme_preferences enable row level security;

-- This app uses the anon key from server routes. For a simple public
-- preference store, allow anon reads/writes. Tighten this policy if you
-- add authentication later (e.g. key by auth.uid() instead of visitor_id).
create policy "Anyone can read theme preferences"
  on public.theme_preferences
  for select
  to anon
  using (true);

create policy "Anyone can upsert their theme preference"
  on public.theme_preferences
  for insert
  to anon
  with check (true);

create policy "Anyone can update their theme preference"
  on public.theme_preferences
  for update
  to anon
  using (true)
  with check (true);
