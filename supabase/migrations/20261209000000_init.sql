-- =============================================================================
-- Maya Medical Store — schema, row-level security, audit trail, storage.
--
-- Public disclosure required by the UPFSDA order (self-disclosure, 2026-27):
--   * pharmacist details (name, registration number, photo)
--   * stock details, updated weekly
--   * price list: manufacturer, brand, generic name, PTR, PTC
--
-- Security model (everything is enforced here, in Postgres; the website only
-- holds the public anon key):
--   * Anyone may READ the public disclosure (listed products, active
--     pharmacists, the pharmacy profile).
--   * Only users listed in public.admin_users may WRITE. (This file first
--     required two-factor auth too; 20261209020000 removes that.)
--   * admin_users can only be changed from the SQL editor (no API policy).
--   * Every insert / update / delete is written to an append-only audit log.
--   * Pharmacist photos: public to view, upload limited to admins, 2 MB,
--     JPEG / PNG / WebP only, and the bucket cannot be listed.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers live in a schema the Data API does not expose.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Who may edit the store. Add or remove rows only from the SQL editor.';

-- True when the caller is an admin AND signed in with a second factor.
-- (Replaced by 20261209020000_password_only_admin.sql: password only.)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
    and exists (
      select 1 from public.admin_users a
      where a.user_id = (select auth.uid())
    );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Pharmacy profile (exactly one row)
-- ---------------------------------------------------------------------------
create table public.pharmacy_profile (
  id               boolean primary key default true check (id),
  name             text not null default 'Maya Medical Store' check (char_length(name) between 2 and 120),
  address          text not null default '' check (char_length(address) <= 400),
  drug_license_no  text not null default '' check (char_length(drug_license_no) <= 120),
  gstin            text not null default '' check (gstin = '' or gstin ~ '^[0-9]{2}[A-Z0-9]{13}$'),
  phone            text not null default '' check (phone = '' or phone ~ '^[0-9+ ()-]{7,20}$'),
  email            text not null default '' check (email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  hours            text not null default '' check (char_length(hours) <= 120),
  stock_checked_at timestamptz,
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users (id) on delete set null
);

insert into public.pharmacy_profile (id) values (true);

-- ---------------------------------------------------------------------------
-- Pharmacists
-- ---------------------------------------------------------------------------
create table public.pharmacists (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null check (char_length(name) between 2 and 120),
  registration_number text not null check (char_length(registration_number) between 2 and 60),
  qualification       text not null default '' check (char_length(qualification) <= 80),
  shift               text not null default '' check (char_length(shift) <= 80),
  photo_path          text check (photo_path is null or photo_path ~ '^[0-9a-f-]{36}/[0-9a-z-]{1,64}\.(jpg|png|webp)$'),
  is_active           boolean not null default true,
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  updated_by          uuid references auth.users (id) on delete set null
);

create unique index pharmacists_registration_number_key
  on public.pharmacists (lower(registration_number));

-- ---------------------------------------------------------------------------
-- Products: price list + weekly stock
-- ---------------------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  category         text not null default 'medicine'
                     check (category in ('medicine', 'medical_device', 'nutraceutical')),
  manufacturer     text not null check (char_length(manufacturer) between 2 and 120),
  brand_name       text not null check (char_length(brand_name) between 1 and 120),
  generic_name     text not null check (char_length(generic_name) between 2 and 300),
  pack_size        text not null default '' check (char_length(pack_size) <= 60),
  ptr              numeric(10, 2) not null check (ptr >= 0 and ptr < 10000000),
  ptc              numeric(10, 2) not null check (ptc >= 0 and ptc < 10000000),
  stock_qty        integer not null default 0 check (stock_qty between 0 and 10000000),
  stock_updated_at timestamptz not null default now(),
  is_listed        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users (id) on delete set null
);

create index products_brand_idx on public.products (lower(brand_name));
create index products_generic_idx on public.products (lower(generic_name));

-- ---------------------------------------------------------------------------
-- Audit log (append-only; written only by the trigger below)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id    uuid,
  actor_email text,
  table_name  text not null,
  action      text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  row_id      text,
  old_data    jsonb,
  new_data    jsonb
);

create index audit_log_occurred_at_idx on public.audit_log (occurred_at desc);

-- ---------------------------------------------------------------------------
-- Triggers: server-owned columns and the audit trail
-- ---------------------------------------------------------------------------

-- Clients cannot forge who changed a row or when.
create or replace function private.stamp_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());

  if tg_op = 'UPDATE' and tg_table_name in ('products', 'pharmacists') then
    new.created_at := old.created_at;
    new.id := old.id;
  end if;

  if tg_table_name = 'products' then
    if tg_op = 'INSERT' or new.stock_qty is distinct from old.stock_qty then
      new.stock_updated_at := now();
    else
      new.stock_updated_at := old.stock_updated_at;
    end if;
  end if;

  return new;
end;
$$;

create or replace function private.write_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_log (actor_id, actor_email, table_name, action, row_id, old_data, new_data)
  values (
    (select auth.uid()),
    (select auth.jwt() ->> 'email'),
    tg_table_name,
    tg_op,
    v_row ->> 'id',
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return null;
end;
$$;

revoke all on function private.stamp_row() from public;
revoke all on function private.write_audit() from public;

create trigger pharmacy_profile_stamp before update on public.pharmacy_profile
  for each row execute function private.stamp_row();
create trigger pharmacists_stamp before insert or update on public.pharmacists
  for each row execute function private.stamp_row();
create trigger products_stamp before insert or update on public.products
  for each row execute function private.stamp_row();

create trigger pharmacy_profile_audit after update on public.pharmacy_profile
  for each row execute function private.write_audit();
create trigger pharmacists_audit after insert or update or delete on public.pharmacists
  for each row execute function private.write_audit();
create trigger products_audit after insert or update or delete on public.products
  for each row execute function private.write_audit();

-- ---------------------------------------------------------------------------
-- Privileges: start from nothing, then grant only what is needed.
-- ---------------------------------------------------------------------------
revoke all on public.admin_users, public.pharmacy_profile, public.pharmacists,
              public.products, public.audit_log
  from anon, authenticated;

grant select on public.pharmacy_profile, public.pharmacists, public.products to anon, authenticated;
grant update (name, address, drug_license_no, gstin, phone, email, hours, stock_checked_at)
  on public.pharmacy_profile to authenticated;
grant insert, update, delete on public.pharmacists, public.products to authenticated;
grant select on public.admin_users to authenticated;
grant select on public.audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.admin_users      enable row level security;
alter table public.pharmacy_profile enable row level security;
alter table public.pharmacists      enable row level security;
alter table public.products         enable row level security;
alter table public.audit_log        enable row level security;

alter table public.admin_users      force row level security;
alter table public.pharmacy_profile force row level security;
alter table public.pharmacists      force row level security;
alter table public.products         force row level security;
alter table public.audit_log        force row level security;

-- admin_users: a signed-in user may only see whether they themselves are an admin.
create policy "read own admin row" on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

-- pharmacy_profile
create policy "public reads profile" on public.pharmacy_profile
  for select to anon, authenticated
  using (true);
create policy "admins update profile" on public.pharmacy_profile
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- pharmacists
create policy "public reads active pharmacists" on public.pharmacists
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy "admins insert pharmacists" on public.pharmacists
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "admins update pharmacists" on public.pharmacists
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "admins delete pharmacists" on public.pharmacists
  for delete to authenticated
  using ((select private.is_admin()));

-- products
create policy "public reads listed products" on public.products
  for select to anon, authenticated
  using (is_listed or (select private.is_admin()));
create policy "admins insert products" on public.products
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "admins update products" on public.products
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "admins delete products" on public.products
  for delete to authenticated
  using ((select private.is_admin()));

-- audit_log: admins read; nobody writes through the API.
create policy "admins read audit log" on public.audit_log
  for select to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage: pharmacist photos
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pharmacist-photos', 'pharmacist-photos', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket: files are served by URL without a policy. No public SELECT
-- policy, so the bucket cannot be listed by visitors.
create policy "admins read photo objects" on storage.objects
  for select to authenticated
  using (bucket_id = 'pharmacist-photos' and (select private.is_admin()));
create policy "admins upload photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pharmacist-photos' and (select private.is_admin()));
create policy "admins update photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'pharmacist-photos' and (select private.is_admin()))
  with check (bucket_id = 'pharmacist-photos' and (select private.is_admin()));
create policy "admins delete photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pharmacist-photos' and (select private.is_admin()));
