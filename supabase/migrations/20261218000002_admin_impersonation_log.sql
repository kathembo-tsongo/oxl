-- "Sign in as" for OXL staff: every use is recorded. Rows are written only by the admin-impersonate
-- Edge Function (service role). Staff can read the log; nobody can change or delete it from the app.
create table if not exists public.admin_impersonations (
  id             uuid primary key default gen_random_uuid(),
  admin_user_id  uuid not null,
  target_user_id uuid not null,
  org_id         uuid not null references public.organisations(id) on delete cascade,
  created_at     timestamptz not null default now()
);
alter table public.admin_impersonations enable row level security;
create policy admin_impersonations_read on public.admin_impersonations for select to authenticated
  using (public.is_oxl_admin());
