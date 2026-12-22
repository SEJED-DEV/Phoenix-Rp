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


-- Public site config (single-row). Values editable in Supabase.
create table if not exists public.site_settings (
  id boolean primary key default true check (id = true),
  site_name text not null default 'Tunisian Phoenix RP',
  site_short_name text not null default 'Phoenix RP',
  site_url text not null default 'https://phoenixrp.online',
  tagline text not null default 'Born from fire, built by the community.',
  metadata_title_suffix text not null default 'FiveM Roleplay Community',
  metadata_description_prefix text not null default '{site} is a FiveM roleplay community.',
  metadata_keywords jsonb not null default '["FiveM","GTA RP","Tunisia","roleplay"]'::jsonb,
  ui_labels jsonb not null default '{
    "home":"Home","about":"About","city":"The city","join":"Join","docs":"Docs",
    "changelog":"Changelog","privacy":"Privacy","terms":"Terms","discord":"Discord",
    "connect":"Connect","login":"Login","loginWithDiscord":"Login with Discord",
    "joinDiscord":"Join Discord","theme":"Theme","quickMenu":"Quick menu",
    "copyConnectCode":"Copy connect code","connectCodeCopied":"Connect code copied",
    "backToTop":"Back to top","openMenu":"Open menu","primaryNav":"Primary",
    "footerNav":"Footer","mobileNav":"Mobile navigation",
    "serverSpecs":"Server specifications","bannerAlt":"community banner"
  }'::jsonb,
  discord_url text not null default 'https://discord.gg/rapZCCQBv',
  connect_url text not null default 'fivem://connect/phoenixrp.venice-hosting.com',
  connect_code text not null default 'phoenixrp.venice-hosting.com',
  login_url text not null default '/api/auth/login',
  logo_url text not null default '/images/logo.webp',
  favicon_url text not null default '/images/logo.webp',
  hero_video_url text not null default '/videos/hero-loop.mp4',
  hero_poster_url text not null default '/images/hero-poster.jpg',
  banner_url text not null default '/images/banner.webp',
  server_status_label text not null default 'Server Online',
  server_host text not null default 'phoenixrp.venice-hosting.com',
  stat_platform_label text not null default 'Platform',
  stat_platform_value text not null default 'FiveM',
  stat_slots_label text not null default 'Server slots',
  stat_slots_value text not null default '128',
  stat_region_label text not null default 'Region',
  stat_region_value text not null default 'Tunisia',
  stat_framework_label text not null default 'Framework',
  stat_framework_value text not null default 'Custom',
  footer_year text not null default '2026',
  hero_line_one text not null default 'Rise from',
  hero_line_two text not null default 'the ashes.',
  hero_lead text not null default 'A serious roleplay community with a custom framework, tuned performance, and stories that stay with you.',
  about_kicker text not null default 'About the city',
  about_title text not null default 'More than a server. A community.',
  about_lead text not null default '{site} is a FiveM roleplay community built on passion, authenticity, and the spirit of Tunisia.',
  about_text text not null default 'A custom framework keeps the city smooth and the roleplay deep. Whether you''re protecting the city, saving lives, or building an empire, there is a place for you here.',
  city_kicker text not null default 'Life in the city',
  city_title text not null default 'Choose your path.',
  city_subtitle text not null default 'Four ways to write your story. One community behind all of them.',
  paths jsonb not null default '[
    {"title":"Law enforcement","description":"Protect the city and uphold the law. Bring order to the streets with discipline and purpose."},
    {"title":"Emergency services","description":"Answer the call when it matters most. Save lives and keep the city standing."},
    {"title":"Civilian life","description":"Build a name, a business, and a story of your own. The city is what you make of it."},
    {"title":"The underground","description":"Take risks, build an empire, and carve out your place in the shadows."}
  ]'::jsonb,
  steps_kicker text not null default 'Getting started',
  steps_title text not null default 'From first click to first story.',
  steps_subtitle text not null default 'Three steps, one evening. The rest is up to you.',
  steps jsonb not null default '[
    {"title":"Join the community","description":"Open Discord, read the rules, and meet the people behind the city."},
    {"title":"Find your place","description":"Apply for the job that fits your story — serve the city, build a life, or run the underground."},
    {"title":"Rise from the ashes","description":"Log in, meet your neighbors, and make a mark that outlasts the wipe."}
  ]'::jsonb,
  join_kicker text not null default 'Join {short}',
  join_title text not null default 'Ready to rise?',
  join_text text not null default 'The city is waiting. Join the Discord, meet the community, and start building your story with {site}.',
  cta_discord_label text not null default 'Join the Discord',
  cta_connect_label text not null default 'Connect to server',
  direct_connect_label text not null default 'Direct connect',
  fact_status_label text not null default 'Status',
  fact_host_label text not null default 'Host',
  bot_title text not null default '',
  bot_description text not null default '',
  bot_invite_url text not null default '',
  tour_kicker text not null default 'Take the tour',
  tour_title text not null default 'See the city before you fly in.',
  tour_subtitle text not null default 'A quick look at the vibe, the paths, and what makes Phoenix RP worth your next story.',
  tour_items jsonb not null default '[
    {"title":"Cinematic streets","description":"A serious RP city built around atmosphere, story, and memorable scenes."},
    {"title":"Real opportunities","description":"Legal jobs, businesses, and criminal paths that all leave room for real roleplay."},
    {"title":"Built for community","description":"Active staff, clear rules, and a city that keeps improving with player feedback."}
  ]'::jsonb,
  maintenance_enabled boolean not null default false,
  maintenance_title text not null default 'We''ll be right back.',
  maintenance_message text not null default 'Phoenix RP is getting an update. Join Discord for live status and we''ll be back online soon.',
  maintenance_eta text not null default '',
  nav_links jsonb not null default '[
    {"label":"About","href":"/#about"},
    {"label":"The city","href":"/#city"},
    {"label":"Join","href":"/#join"},
    {"label":"Docs","href":"/docs"},
    {"label":"Changelog","href":"/changelog"},
    {"label":"Join Discord","href":"https://discord.gg/rapZCCQBv","external":true}
  ]'::jsonb,
  context_menu jsonb not null default '[
    {"id":"home","label":"Home","href":"/"},
    {"id":"join","label":"Join","href":"/#join"},
    {"id":"docs","label":"Docs","href":"/docs"},
    {"id":"discord","label":"Join Discord","href":"https://discord.gg/rapZCCQBv","external":true},
    {"id":"copy","label":"Copy connect code","action":"copy_connect"},
    {"id":"top","label":"Back to top","action":"scroll_top"}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true) on conflict (id) do nothing;
alter table public.site_settings enable row level security;
create policy "Anyone can read site settings" on public.site_settings for select to anon using (true);

-- Track when public settings were last changed (updated by trigger on write).
create or replace function public.touch_site_settings_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists site_settings_touch_updated_at on public.site_settings;
create trigger site_settings_touch_updated_at
before update on public.site_settings
for each row execute function public.touch_site_settings_updated_at();

-- Staff panel, profiles, notifications, push subscriptions
-- Adds DB-managed roles/permissions. Owner 985444871722631199 is locked.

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
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists staff_roles_sort_order_idx on public.staff_roles (sort_order);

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

insert into public.staff_roles (name, color, description, is_system, locked)
values
  ('Owner', '#d86a4a', 'Full access. Locked owner account.', true, true),
  ('Admin', '#d0a86a', 'Administrative access.', true, false),
  ('User', '#8aa0b8', 'Default community member role.', true, false)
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



-- Audit logs (server-side). No public policies.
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
