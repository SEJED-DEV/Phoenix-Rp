-- Add homepage tour section content (DB-driven, safe defaults)
alter table public.site_settings
  add column if not exists tour_kicker text not null default 'Take the tour',
  add column if not exists tour_title text not null default 'See the city before you fly in.',
  add column if not exists tour_subtitle text not null default 'A quick look at the vibe, the paths, and what makes Phoenix RP worth your next story.',
  add column if not exists tour_items jsonb not null default '[
    {"title":"Cinematic streets","description":"A serious RP city built around atmosphere, story, and memorable scenes."},
    {"title":"Real opportunities","description":"Legal jobs, businesses, and criminal paths that all leave room for real roleplay."},
    {"title":"Built for community","description":"Active staff, clear rules, and a city that keeps improving with player feedback."}
  ]'::jsonb;
