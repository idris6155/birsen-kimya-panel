-- Personal encrypted ERP pilot snapshots. No panel record mutations.
create table public.panel_erp_snapshots (
 owner_id uuid not null default auth.uid() references auth.users(id),
 workspace_id uuid not null,
 revision integer not null check(revision between 1 and 100000),
 previous_revision integer generated always as (nullif(revision-1,0)) stored,
 created_at timestamptz not null default now(),
 salt text not null check(length(salt)=24),
 iv text not null check(length(iv)=16),
 ciphertext text not null check(octet_length(ciphertext) between 24 and 3000000),
 primary key(owner_id,workspace_id,revision),
 foreign key(owner_id,workspace_id,previous_revision)
 references public.panel_erp_snapshots(owner_id,workspace_id,revision)
);
alter table public.panel_erp_snapshots enable row level security;
revoke all on public.panel_erp_snapshots from public,anon,authenticated;
grant select on public.panel_erp_snapshots to authenticated;
grant insert(workspace_id,revision,salt,iv,ciphertext) on public.panel_erp_snapshots to authenticated;
create policy erp_personal_read on public.panel_erp_snapshots for select to authenticated using (
 owner_id=(select auth.uid()) and exists(select 1 from public.panel_members m where m.user_id=(select auth.uid()) and m.active and m.role in ('admin','editor'))
);
create policy erp_personal_append on public.panel_erp_snapshots for insert to authenticated with check (
 owner_id=(select auth.uid()) and exists(select 1 from public.panel_members m where m.user_id=(select auth.uid()) and m.active and m.role in ('admin','editor'))
);
