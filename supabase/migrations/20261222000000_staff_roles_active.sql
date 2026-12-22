alter table public.staff_roles
  add column if not exists is_active boolean not null default true;

create index if not exists staff_roles_active_sort_order_idx
  on public.staff_roles (is_active, sort_order);
