-- Access is granted privately by the database administrator, never in browser code.
create table public.panel_erp_access (
 user_id uuid primary key references public.panel_members(user_id) on delete cascade,
 granted_at timestamptz not null default now()
);
alter table public.panel_erp_access enable row level security;
revoke all on public.panel_erp_access from public,anon,authenticated;
grant select(user_id) on public.panel_erp_access to authenticated;
create policy erp_self on public.panel_erp_access for select to authenticated
 using (user_id=(select auth.uid()) and exists(select 1 from public.panel_members m where m.user_id=(select auth.uid()) and m.active and m.role='admin'));
alter policy erp_personal_read on public.panel_erp_snapshots using (
 owner_id=(select auth.uid()) and exists(select 1 from public.panel_erp_access a where a.user_id=(select auth.uid())));
alter policy erp_personal_append on public.panel_erp_snapshots with check (
 owner_id=(select auth.uid()) and exists(select 1 from public.panel_erp_access a where a.user_id=(select auth.uid())));
