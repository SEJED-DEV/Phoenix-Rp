-- Add explicit role ordering (Discord hierarchy seed). Zero-based.
alter table public.staff_roles
  add column if not exists sort_order integer not null default 0;

create index if not exists staff_roles_sort_order_idx on public.staff_roles (sort_order);

-- Seed from live Discord positions (desc), Owner first, built-ins last.
update public.staff_roles set sort_order = 0 where id = '46751056-1797-4d86-ad84-c71cd4544d50'; -- Owner
update public.staff_roles set sort_order = 1 where id = 'd9e60ae7-7904-49c1-80b9-7f47d11edccb'; -- ♕ | Founder
update public.staff_roles set sort_order = 2 where id = '608876eb-d0ab-449c-8f11-15a76865b37d'; -- ♕ | Co_Founder
update public.staff_roles set sort_order = 3 where id = '6c51b37b-82cb-4888-b694-fd95274e28d3'; -- Server Supervisor
update public.staff_roles set sort_order = 4 where id = '6efbf821-98c0-414a-9fc7-9df518913a1a'; -- Server Manager
update public.staff_roles set sort_order = 5 where id = '8749f454-ba64-45ae-b757-081c83dc96eb'; -- Developer
update public.staff_roles set sort_order = 6 where id = '3519da7f-bb98-43af-99a8-ddf291a018c0'; -- High Rank
update public.staff_roles set sort_order = 7 where id = 'd312e22d-a656-4407-a561-40d324e2cfa7'; -- ☑️| Head Whitelister
update public.staff_roles set sort_order = 8 where id = '8422c2b8-a754-45aa-b395-c656cd44be49'; -- 🛡️ | Admin
update public.staff_roles set sort_order = 9 where id = 'd29c53c7-3161-4447-93cf-3249bbe48c63'; -- Whitelister
update public.staff_roles set sort_order = 10 where id = 'cd1287b0-0d17-4c46-9280-8a39cd44bc2f'; -- 🎬 | Media Manager
update public.staff_roles set sort_order = 11 where id = 'b60614ab-8968-4780-bcac-2b78ea4a00d2'; -- 🎟️ | Tickets access
update public.staff_roles set sort_order = 12 where id = '44824775-6aaf-48a8-8b53-7577e22ebdd5'; -- 🛡️ | Support Team
update public.staff_roles set sort_order = 13 where id = '2de704e7-0bfe-4577-8a81-631c4d0d67ea'; -- 🛠️ | PC Checker
update public.staff_roles set sort_order = 14 where id = '52716faa-ff7f-4947-a4a0-a1cfd1285cf6'; -- 🎨 | Designer
update public.staff_roles set sort_order = 15 where id = '09a9cacf-51ea-432c-98e5-2a3d794cdf7a'; -- 👮 | Staff Team
update public.staff_roles set sort_order = 16 where id = 'bf997d0e-6345-4982-ab7e-0a837ad76032'; -- 📋 | Staff Accepted
update public.staff_roles set sort_order = 17 where id = '20d57a03-5e16-4038-a564-78da8aaa072a'; -- TP | discord-logs-access
update public.staff_roles set sort_order = 18 where id = '2e0bf8c0-14ed-47b9-8eeb-28351308e9bf'; -- Admin
update public.staff_roles set sort_order = 19 where id = '9419864c-1555-41ae-aa09-1cff3bd3c26c'; -- User

-- Any unmapped custom role appends after the current max (stable, not all-zero).
with ranked as (
  select id,
         (select coalesce(max(sort_order), -1) from public.staff_roles) + row_number() over (order by name, id) as next_order
  from public.staff_roles
  where id not in (
    '46751056-1797-4d86-ad84-c71cd4544d50',
    'd9e60ae7-7904-49c1-80b9-7f47d11edccb',
    '608876eb-d0ab-449c-8f11-15a76865b37d',
    '6c51b37b-82cb-4888-b694-fd95274e28d3',
    '6efbf821-98c0-414a-9fc7-9df518913a1a',
    '8749f454-ba64-45ae-b757-081c83dc96eb',
    '3519da7f-bb98-43af-99a8-ddf291a018c0',
    'd312e22d-a656-4407-a561-40d324e2cfa7',
    '8422c2b8-a754-45aa-b395-c656cd44be49',
    'd29c53c7-3161-4447-93cf-3249bbe48c63',
    'cd1287b0-0d17-4c46-9280-8a39cd44bc2f',
    'b60614ab-8968-4780-bcac-2b78ea4a00d2',
    '44824775-6aaf-48a8-8b53-7577e22ebdd5',
    '2de704e7-0bfe-4577-8a81-631c4d0d67ea',
    '52716faa-ff7f-4947-a4a0-a1cfd1285cf6',
    '09a9cacf-51ea-432c-98e5-2a3d794cdf7a',
    'bf997d0e-6345-4982-ab7e-0a837ad76032',
    '20d57a03-5e16-4038-a564-78da8aaa072a',
    '2e0bf8c0-14ed-47b9-8eeb-28351308e9bf',
    '9419864c-1555-41ae-aa09-1cff3bd3c26c'
  )
)
update public.staff_roles r
set sort_order = ranked.next_order
from ranked
where r.id = ranked.id;
