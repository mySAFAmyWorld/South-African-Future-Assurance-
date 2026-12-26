-- Education LEAP, sponsorship applications and organisation partnership registrations.
alter table public.education_leap_enquiries
  add column if not exists learner_email text,
  add column if not exists learner_phone text,
  add column if not exists programme_fee numeric(10,2) not null default 0,
  add column if not exists payment_frequency text not null default 'monthly';

create table if not exists public.safa_sponsor_applications (
  id uuid primary key default gen_random_uuid(),
  organisation_name text not null,
  registration_number text,
  contact_person text not null,
  email text not null,
  phone text not null,
  website text,
  sponsor_level text not null check (sponsor_level in ('main','semi_main','primary','general','donation','other')),
  annual_value numeric(12,2) not null default 0 check (annual_value >= 0),
  payment_frequency text not null check (payment_frequency in ('monthly','quarterly','yearly','once_off')),
  payment_amount numeric(12,2) not null default 0 check (payment_amount >= 0),
  contribution_description text,
  logo_path text,
  ambassador_programme boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','declined','active','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint safa_sponsor_tier_value check (
    (sponsor_level='main' and annual_value=100000) or
    (sponsor_level='semi_main' and annual_value=60000) or
    (sponsor_level='primary' and annual_value=30000) or
    (sponsor_level in ('general','donation','other'))
  )
);

create table if not exists public.safa_organisation_partnerships (
  id uuid primary key default gen_random_uuid(),
  organisation_name text not null,
  organisation_type text not null,
  registration_number text,
  website text,
  contact_person text not null,
  email text not null,
  phone text not null,
  province text,
  municipality text,
  mission text,
  collaboration_areas text[] not null default '{}',
  support_offered text,
  support_sought text,
  logo_path text,
  status text not null default 'pending' check (status in ('pending','reviewing','approved','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.safa_sponsor_applications enable row level security;
alter table public.safa_organisation_partnerships enable row level security;
grant insert, select on public.safa_sponsor_applications to anon, authenticated;
grant update on public.safa_sponsor_applications to authenticated;
grant insert, select on public.safa_organisation_partnerships to anon, authenticated;
grant update on public.safa_organisation_partnerships to authenticated;

drop policy if exists safa_sponsors_public_submit on public.safa_sponsor_applications;
create policy safa_sponsors_public_submit on public.safa_sponsor_applications for insert to anon, authenticated with check (true);
drop policy if exists safa_sponsors_public_approved_read on public.safa_sponsor_applications;
create policy safa_sponsors_public_approved_read on public.safa_sponsor_applications for select to anon, authenticated using (status in ('approved','active'));
drop policy if exists safa_sponsors_staff_read on public.safa_sponsor_applications;
create policy safa_sponsors_staff_read on public.safa_sponsor_applications for select to authenticated using (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin')));
drop policy if exists safa_sponsors_staff_update on public.safa_sponsor_applications;
create policy safa_sponsors_staff_update on public.safa_sponsor_applications for update to authenticated using (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin'))) with check (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin')));

drop policy if exists safa_org_partners_public_submit on public.safa_organisation_partnerships;
create policy safa_org_partners_public_submit on public.safa_organisation_partnerships for insert to anon, authenticated with check (true);
drop policy if exists safa_org_partners_public_approved_read on public.safa_organisation_partnerships;
create policy safa_org_partners_public_approved_read on public.safa_organisation_partnerships for select to anon, authenticated using (status='approved');
drop policy if exists safa_org_partners_staff_read on public.safa_organisation_partnerships;
create policy safa_org_partners_staff_read on public.safa_organisation_partnerships for select to authenticated using (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin')));
drop policy if exists safa_org_partners_staff_update on public.safa_organisation_partnerships;
create policy safa_org_partners_staff_update on public.safa_organisation_partnerships for update to authenticated using (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin'))) with check (exists (select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role in ('super_admin','admin')));

create schema if not exists private;
create or replace function private.enforce_safa_sponsor_capacity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  capacity integer;
  occupied integer;
begin
  if new.sponsor_level in ('main','semi_main','primary') then
    perform pg_advisory_xact_lock(hashtext('safa_sponsor_' || new.sponsor_level));
    capacity := case new.sponsor_level when 'main' then 1 when 'semi_main' then 2 when 'primary' then 4 end;
    select count(*) into occupied
    from public.safa_sponsor_applications s
    where s.sponsor_level = new.sponsor_level
      and s.status in ('pending','approved','active')
      and (tg_op = 'INSERT' or s.id <> new.id);
    if occupied >= capacity then
      raise exception 'All % sponsorship places are currently reserved. Please contact SAFA for another sponsorship option.', new.sponsor_level;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_safa_sponsor_capacity() from public;
drop trigger if exists safa_sponsor_capacity_guard on public.safa_sponsor_applications;
create trigger safa_sponsor_capacity_guard
before insert or update of sponsor_level, status on public.safa_sponsor_applications
for each row execute function private.enforce_safa_sponsor_capacity();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('safa-partner-logos','safa-partner-logos',true,5242880,array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists safa_partner_logos_public_read on storage.objects;
create policy safa_partner_logos_public_read on storage.objects for select to anon, authenticated using (bucket_id='safa-partner-logos');
drop policy if exists safa_partner_logos_public_upload on storage.objects;
create policy safa_partner_logos_public_upload on storage.objects for insert to anon, authenticated with check (bucket_id='safa-partner-logos');
