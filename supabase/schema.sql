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
  login_url text not null default 'https://phoenixrp.online/api/auth/login',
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
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true) on conflict (id) do nothing;
alter table public.site_settings enable row level security;
create policy "Anyone can read site settings" on public.site_settings for select to anon using (true);
