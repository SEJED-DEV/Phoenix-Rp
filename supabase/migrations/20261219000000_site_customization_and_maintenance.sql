-- Site customization + maintenance mode settings
alter table public.site_settings
  add column if not exists maintenance_enabled boolean not null default false,
  add column if not exists maintenance_title text not null default 'We''ll be right back.',
  add column if not exists maintenance_message text not null default 'Phoenix RP is getting an update. Join Discord for live status and we''ll be back online soon.',
  add column if not exists maintenance_eta text not null default '',
  add column if not exists nav_links jsonb not null default '[]'::jsonb,
  add column if not exists context_menu jsonb not null default '[]'::jsonb;
