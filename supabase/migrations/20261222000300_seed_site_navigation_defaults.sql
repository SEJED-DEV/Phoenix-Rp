-- Site configuration is public content. Allow both anonymous visitors and
-- signed-in Supabase sessions to read the same live configuration.
drop policy if exists "Anyone can read site settings" on public.site_settings;
create policy "Anyone can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

-- The original site-settings migration added navigation columns with empty-array
-- defaults after the singleton row had already been created. Seed only rows that
-- still have those untouched empty values; preserve any owner-customized links.
alter table public.site_settings
  alter column nav_links set default '[
    {"label":"About","href":"/#about"},
    {"label":"The city","href":"/#city"},
    {"label":"Join","href":"/#join"},
    {"label":"Docs","href":"/docs"},
    {"label":"Changelog","href":"/changelog"}
  ]'::jsonb,
  alter column context_menu set default '[
    {"id":"home","label":"Home","href":"/"},
    {"id":"join","label":"Join","href":"/#join"},
    {"id":"docs","label":"Docs","href":"/docs"},
    {"id":"copy","label":"Copy connect code","action":"copy_connect"},
    {"id":"top","label":"Back to top","action":"scroll_top"}
  ]'::jsonb;

update public.site_settings
set nav_links = jsonb_build_array(
  jsonb_build_object('label', 'About', 'href', '/#about'),
  jsonb_build_object('label', 'The city', 'href', '/#city'),
  jsonb_build_object('label', 'Join', 'href', '/#join'),
  jsonb_build_object('label', 'Docs', 'href', '/docs'),
  jsonb_build_object('label', 'Changelog', 'href', '/changelog'),
  jsonb_build_object('label', 'Join Discord', 'href', discord_url, 'external', true)
)
where nav_links = '[]'::jsonb;

update public.site_settings
set context_menu = jsonb_build_array(
  jsonb_build_object('id', 'home', 'label', 'Home', 'href', '/'),
  jsonb_build_object('id', 'join', 'label', 'Join', 'href', '/#join'),
  jsonb_build_object('id', 'docs', 'label', 'Docs', 'href', '/docs'),
  jsonb_build_object('id', 'discord', 'label', 'Join Discord', 'href', discord_url, 'external', true),
  jsonb_build_object('id', 'copy', 'label', 'Copy connect code', 'action', 'copy_connect'),
  jsonb_build_object('id', 'top', 'label', 'Back to top', 'action', 'scroll_top')
)
where context_menu = '[]'::jsonb;
