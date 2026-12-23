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
    {"label":"Changelog","href":"/changelog"}
  ]'::jsonb,
  context_menu jsonb not null default '[
    {"id":"home","label":"Home","href":"/"},
    {"id":"join","label":"Join","href":"/#join"},
    {"id":"docs","label":"Docs","href":"/docs"},
    {"id":"copy","label":"Copy connect code","action":"copy_connect"},
    {"id":"top","label":"Back to top","action":"scroll_top"}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true) on conflict (id) do nothing;
-- Pull external destinations from their dedicated database columns.
update public.site_settings
set nav_links = nav_links || jsonb_build_array(
  jsonb_build_object('label', 'Join Discord', 'href', discord_url, 'external', true)
)
where id = true
  and not exists (select 1 from jsonb_array_elements(nav_links) item where item->>'label' = 'Join Discord');
update public.site_settings
set context_menu = context_menu || jsonb_build_array(
  jsonb_build_object('id', 'discord', 'label', 'Join Discord', 'href', discord_url, 'external', true)
)
where id = true
  and not exists (select 1 from jsonb_array_elements(context_menu) item where item->>'id' = 'discord');
alter table public.site_settings enable row level security;
create policy "Anyone can read site settings" on public.site_settings for select to anon, authenticated using (true);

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
-- Adds DB-managed roles/permissions. The locked owner is configured server-side.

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
  is_active boolean not null default true,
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
cross join (values ('panel.access'),('roles.manage'),('members.manage'),('settings.manage'),('notifications.manage'),('applications.manage')) as p(permission_key)
where r.name = 'Owner'
on conflict do nothing;

-- applications.manage for Whitelister / Head Whitelister (and ensure panel access)
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
cross join (values ('panel.access'),('applications.manage')) as p(permission_key)
where r.name = 'Whitelister' or r.name ilike '%Head Whitelister%'
on conflict do nothing;

-- Admin permissions
insert into public.staff_role_permissions (role_id, permission_key)
select r.id, p.permission_key
from public.staff_roles r
cross join (values ('panel.access'),('roles.manage'),('members.manage'),('settings.manage'),('notifications.manage')) as p(permission_key)
where r.name = 'Admin'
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

-- Application Center (forms + submissions). Server-only via service_role.
create table if not exists public.application_forms (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  intro_en text not null default '',
  intro_ar text not null default '',
  fields jsonb not null default '[]'::jsonb,
  active boolean not null default false,
  allowed_discord_role_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.application_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.application_forms(id) on delete cascade,
  discord_id text not null,
  username text not null,
  answers jsonb not null default '{}'::jsonb,
  scores jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','denied')),
  total_score numeric(5,2),
  reviewer_id text,
  reviewer_name text,
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create unique index if not exists application_submissions_one_pending_idx
  on public.application_submissions (form_id, discord_id)
  where status = 'pending';
create index if not exists application_submissions_form_status_created_idx
  on public.application_submissions (form_id, status, created_at desc);

alter table public.application_forms enable row level security;
alter table public.application_submissions enable row level security;

grant select, insert, update, delete on public.application_forms to service_role;
grant select, insert, update, delete on public.application_submissions to service_role;

insert into public.application_forms (
  slug, title, subtitle, intro_en, intro_ar, fields, active, allowed_discord_role_ids
) values (
  'whitelist',
  'Character Application',
  'Season III - Project Eclipse character application.',
  'Welcome to Tunisian Phoenix RP! Before joining Los Santos, we would like to know a little about your character. Answer the following questions honestly and creatively. Your character does not need to have a complicated past or a connection to the main storyline.',
  'مرحباً بك في Tunisian Phoenix RP! قبل دخولك إلى Los Santos، نود التعرف قليلاً على شخصيتك. أجب عن الأسئلة التالية بصدق وإبداع. ليس من الضروري أن تكون لشخصيتك قصة معقدة أو ارتباط بالقصة الرئيسية للسيرفر.',
  '[{"key":"fullNameAgeOccupation","labelEn":"01. What is your character''s full name, age, and occupation?","labelAr":"ما الاسم الكامل لشخصيتك وعمرها ومهنتها؟","type":"textarea","required":true,"placeholderEn":"Full name, age, and occupation...","points":5,"rubricAr":"الاسم والعمر والمهنة واضحين ومناسبين"},{"key":"birthChildhood","labelEn":"02. Where was your character born, and how was their childhood?","labelAr":"أين وُلدت شخصيتك؟ وكيف كانت طفولتها؟","type":"textarea","required":true,"placeholderEn":"Birthplace and childhood...","points":10,"rubricAr":"طفولة مفهومة وخلفية واقعية"},{"key":"familyRelationships","labelEn":"03. Tell us about your character''s family and important relationships.","labelAr":"حدثنا عن عائلة شخصيتك وعلاقاتها بالأشخاص المهمين في حياتها.","type":"textarea","required":true,"placeholderEn":"Family and important relationships...","points":8,"rubricAr":"علاقات عائلية واجتماعية منطقية"},{"key":"lifeEvent","labelEn":"04. What is one important event or challenge that changed your character''s life?","labelAr":"ما أهم حدث أو تحدٍ مرّت به شخصيتك وغيّر حياتها؟","type":"textarea","required":true,"placeholderEn":"An important event or challenge...","points":12,"rubricAr":"حدث مؤثر يفسر تطور الشخصية"},{"key":"beforeLosSantos","labelEn":"05. What was your character doing before arriving in Los Santos, and why did they move to the city?","labelAr":"ماذا كانت تفعل شخصيتك قبل وصولها إلى Los Santos؟ ولماذا قررت الانتقال إلى المدينة؟","type":"textarea","required":true,"placeholderEn":"Before Los Santos and reason for moving...","points":12,"rubricAr":"سبب منطقي ومقنع للانتقال إلى المدينة"},{"key":"appearanceStyle","labelEn":"06. Describe your character''s physical appearance and clothing style.","labelAr":"صف المظهر الجسدي لشخصيتك وأسلوب ملابسها.","type":"textarea","required":true,"placeholderEn":"Physical appearance and clothing style...","points":5,"rubricAr":"وصف واضح ومناسب للشخصية"},{"key":"personality","labelEn":"07. How would you describe your character''s personality, strengths, weaknesses, and fears?","labelAr":"كيف تصف شخصية الفرد ونقاط قوته وضعفه ومخاوفه؟","type":"textarea","required":true,"placeholderEn":"Personality, strengths, weaknesses, and fears...","points":12,"rubricAr":"شخصية متوازنة ولها نقاط قوة وضعف"},{"key":"goalsAmbitions","labelEn":"08. What are your character''s main goals and ambitions in Los Santos?","labelAr":"ما أهم أهداف وطموحات شخصيتك في Los Santos؟","type":"textarea","required":true,"placeholderEn":"Goals and ambitions in Los Santos...","points":10,"rubricAr":"أهداف واضحة وقابلة للتحقيق داخل RP"},{"key":"projectEclipse","labelEn":"09. Would you like your character to participate in the Season 3 storyline? If yes, how could your character naturally become involved?","labelAr":"هل ترغب في مشاركة شخصيتك في قصة الموسم الثالث؟ إذا كانت الإجابة نعم، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟","type":"select","required":true,"options":["Yes — نعم","Maybe — ربما","No — لا، أفضل قصتي الخاصة"],"points":8,"rubricAr":"إجابة منطقية ومتوافقة مع Lore"},{"key":"projectEclipseDetails","labelEn":"If yes/maybe, how could your character naturally become involved?","labelAr":"إذا كانت الإجابة نعم أو ربما، كيف يمكن أن تدخل شخصيتك في الأحداث بطريقة طبيعية؟","type":"textarea","required":false,"placeholderEn":"Explain how your character could become involved (optional)...","points":0},{"key":"rpScenario","labelEn":"10. Imagine your character discovers something strange or suspicious in Los Santos. How would they react, and what would they do?","labelAr":"تخيل أن شخصيتك اكتشفت شيئاً غريباً أو مشبوهاً في Los Santos. كيف ستتصرف؟ وماذا ستفعل؟","type":"textarea","required":true,"placeholderEn":"Describe your character''s reaction and actions...","points":18,"rubricAr":"تفكير منطقي وقدرة على صناعة RP"},{"key":"finalConfirmation","labelEn":"Final Confirmation","labelAr":"التأكيد النهائي","type":"select","required":true,"options":["I confirm / أؤكد"],"points":0,"rubricEn":"I confirm that my character is fictional, original, and follows the server''s roleplay rules and storyline.","rubricAr":"أؤكد أن شخصيتي خيالية ومن إبداعي، وأنني سألتزم بقوانين السيرفر والقصة الرئيسية."}]'::jsonb,
  true,
  '{}'
) on conflict (slug) do nothing;

-- Durable staff release notification cooldown state.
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

 
-- Persistent application error incidents (also available as migration
-- 20261222000800_error_incident_logger.sql for existing installations).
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


-- Durable rate-limit counters and observability (service-role only).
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

create or replace function public.consume_rate_limit(p_bucket_key text, p_window_seconds integer, p_request_limit integer)
returns table(allowed boolean, request_count integer, window_started_at timestamptz)
language plpgsql security definer set search_path = public
as $$
declare v_now timestamptz := clock_timestamp(); v_bucket public.rate_limit_buckets%rowtype;
begin
  if p_bucket_key is null or length(p_bucket_key) <> 64 or p_window_seconds < 1 or p_window_seconds > 86400 or p_request_limit < 1 or p_request_limit > 100000 then
    raise exception 'invalid_rate_limit_parameters';
  end if;
  insert into public.rate_limit_buckets(bucket_key, window_started_at, request_count, updated_at)
  values (p_bucket_key, v_now, 1, v_now) on conflict (bucket_key) do nothing;
  select * into v_bucket from public.rate_limit_buckets where bucket_key = p_bucket_key for update;
  if v_bucket.window_started_at + make_interval(secs => p_window_seconds) <= v_now then
    update public.rate_limit_buckets set window_started_at = v_now, request_count = 1, updated_at = v_now
    where bucket_key = p_bucket_key returning * into v_bucket;
  else
    update public.rate_limit_buckets set request_count = request_count + 1, updated_at = v_now
    where bucket_key = p_bucket_key returning * into v_bucket;
  end if;
  return query select (v_bucket.request_count <= p_request_limit), v_bucket.request_count, v_bucket.window_started_at;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
