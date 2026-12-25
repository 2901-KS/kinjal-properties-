-- Kinjal Properties: Supabase schema
-- Run in Supabase SQL Editor. Create the first Auth user separately, then add its UUID below.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Shashank Shekhar',
  created_at timestamptz not null default now()
);

create or replace function public.is_kinjal_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()); $$;

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  locality text not null,
  address text,
  property_type text not null check (property_type in ('residential','commercial','plot')),
  intent text not null check (intent in ('buy','rent')),
  price numeric(14,2) not null check (price > 0),
  area_sqft numeric(12,2),
  bhk integer,
  bathrooms integer,
  description text not null,
  cover_image_url text,
  cover_image_path text,
  availability text not null default 'available' check (availability in ('available','reserved','sold','rented')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  customer_name text not null,
  phone text not null,
  message text,
  source text not null default 'website',
  status text not null default 'new' check (status in ('new','contacted','site_visit_scheduled','negotiation','converted','lost')),
  created_at timestamptz not null default now()
);

create index if not exists properties_public_idx on public.properties(is_published, availability, created_at desc);
create index if not exists properties_locality_idx on public.properties(locality);
create index if not exists leads_created_idx on public.leads(created_at desc);

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.leads enable row level security;

-- Admin identity is readable only by the signed-in user for their own row.
drop policy if exists "Admin can read own admin row" on public.admin_users;
create policy "Admin can read own admin row" on public.admin_users for select to authenticated using (user_id = auth.uid());

-- Public visitors can see only published, available/reserved inventory.
drop policy if exists "Public can view published properties" on public.properties;
create policy "Public can view published properties" on public.properties for select to anon, authenticated using (is_published = true and availability in ('available','reserved'));
drop policy if exists "Admins manage properties" on public.properties;
create policy "Admins manage properties" on public.properties for all to authenticated using (public.is_kinjal_admin()) with check (public.is_kinjal_admin());

-- Visitors may submit enquiries. They cannot read or update leads.
drop policy if exists "Public can submit leads" on public.leads;
create policy "Public can submit leads" on public.leads for insert to anon, authenticated with check (
  length(trim(customer_name)) between 2 and 100 and
  length(regexp_replace(phone, '[^0-9]', '', 'g')) between 10 and 15 and
  (property_id is null or exists(select 1 from public.properties p where p.id = property_id and p.is_published = true and p.availability in ('available','reserved')))
);
drop policy if exists "Admins read leads" on public.leads;
create policy "Admins read leads" on public.leads for select to authenticated using (public.is_kinjal_admin());
drop policy if exists "Admins update leads" on public.leads;
create policy "Admins update leads" on public.leads for update to authenticated using (public.is_kinjal_admin()) with check (public.is_kinjal_admin());

-- Storage bucket for property images. Public can view; admins can upload/update/delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images','property-images',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=8388608, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view property images" on storage.objects;
create policy "Public can view property images" on storage.objects for select using (bucket_id = 'property-images');
drop policy if exists "Admins upload property images" on storage.objects;
create policy "Admins upload property images" on storage.objects for insert to authenticated with check (bucket_id = 'property-images' and public.is_kinjal_admin());
drop policy if exists "Admins update property images" on storage.objects;
create policy "Admins update property images" on storage.objects for update to authenticated using (bucket_id = 'property-images' and public.is_kinjal_admin()) with check (bucket_id = 'property-images' and public.is_kinjal_admin());
drop policy if exists "Admins delete property images" on storage.objects;
create policy "Admins delete property images" on storage.objects for delete to authenticated using (bucket_id = 'property-images' and public.is_kinjal_admin());

-- After creating the first user in Supabase Authentication > Users, run:
-- insert into public.admin_users (user_id, display_name)
-- values ('PASTE-AUTH-USER-UUID-HERE', 'Shashank Shekhar');
