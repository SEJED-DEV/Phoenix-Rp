alter table public.application_forms
  add column if not exists excluded_discord_role_ids text[] not null default '{}',
  add column if not exists required_discord_role_ids text[] not null default '{}';

comment on column public.application_forms.allowed_discord_role_ids is 'At least one role is required when this list is non-empty.';
comment on column public.application_forms.excluded_discord_role_ids is 'Any matching role blocks an application.';
comment on column public.application_forms.required_discord_role_ids is 'Every listed role is required to apply.';
