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
