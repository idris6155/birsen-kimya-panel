-- Pilot only. No change to panel tables or Data API exposure.
begin;
create schema erp_pilot;
revoke all on schema erp_pilot from public, anon, authenticated;
grant usage on schema erp_pilot to authenticated;
create table erp_pilot.company (
 id uuid primary key default gen_random_uuid(), label text not null check(length(trim(label)) between 1 and 160)
);
create table erp_pilot.membership (
 company_id uuid references erp_pilot.company not null,
 user_id uuid references auth.users not null,
 role_name text not null check(role_name in ('reader','editor','reviewer')),
 primary key(company_id,user_id)
);
create index member_user on erp_pilot.membership(user_id);
create table erp_pilot.revision (
 company_id uuid references erp_pilot.company not null,
 project_id uuid not null, revision integer not null check(revision>=1),
 previous integer generated always as (nullif(revision-1,0)) stored,
 author uuid not null default auth.uid() references auth.users,
 created_at timestamptz not null default now(),
 dossier jsonb not null check(jsonb_typeof(dossier)='object' and dossier ? 'rows' and jsonb_typeof(dossier->'rows')='array' and octet_length(dossier::text)<=1000000),
 primary key(company_id,project_id,revision),
 foreign key(company_id,project_id,previous) references erp_pilot.revision(company_id,project_id,revision)
);
create table erp_pilot.review (
 company_id uuid not null,project_id uuid not null,revision integer not null,
 reviewer uuid not null default auth.uid() references auth.users,
 created_at timestamptz not null default now(),
 accepted boolean not null, evidence text not null check(length(trim(evidence)) between 1 and 500),
 primary key(company_id,project_id,revision),
 foreign key(company_id,project_id,revision) references erp_pilot.revision(company_id,project_id,revision)
);
revoke all on all tables in schema erp_pilot from public,anon,authenticated;
grant select on all tables in schema erp_pilot to authenticated;
grant insert(company_id,project_id,revision,dossier) on erp_pilot.revision to authenticated;
grant insert(company_id,project_id,revision,accepted,evidence) on erp_pilot.review to authenticated;
alter table erp_pilot.membership enable row level security;
alter table erp_pilot.company enable row level security;
alter table erp_pilot.revision enable row level security;
alter table erp_pilot.review enable row level security;
create policy own_membership on erp_pilot.membership for select to authenticated using(user_id=(select auth.uid()));
create policy visible_company on erp_pilot.company for select to authenticated using(id in(select company_id from erp_pilot.membership));
create policy visible_revision on erp_pilot.revision for select to authenticated using(company_id in(select company_id from erp_pilot.membership));
create policy visible_review on erp_pilot.review for select to authenticated using(company_id in(select company_id from erp_pilot.membership));
create policy append_revision on erp_pilot.revision for insert to authenticated with check(
 author=(select auth.uid()) and company_id in(select company_id from erp_pilot.membership where role_name='editor'));
create policy independent_review on erp_pilot.review for insert to authenticated with check(
 reviewer=(select auth.uid()) and company_id in(select company_id from erp_pilot.membership where role_name='reviewer')
 and exists(select from erp_pilot.revision r where r.company_id=review.company_id and r.project_id=review.project_id and r.revision=review.revision and r.author<>(select auth.uid())));
commit;
