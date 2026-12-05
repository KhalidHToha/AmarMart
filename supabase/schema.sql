-- AmarMart Supabase Schema (idempotent / safe to re-run)
-- Run inside Supabase Dashboard -> SQL Editor.
--
-- Works on a fresh project AND on databases created by older versions of this file.
-- `create table if not exists` does NOT add columns to an existing table, so every
-- column the app uses is added explicitly with `add column if not exists` BEFORE any
-- index, constraint, or policy that references it. This ordering prevents
-- ERROR 42703 (column does not exist).
--
-- Dropping/rebuilding tables is intentionally NOT done here, so existing orders and
-- products are preserved. To wipe everything instead, see the commented reset block
-- at the bottom of this file.

-- =====================================================================
-- 1. PRODUCTS
-- =====================================================================
create table if not exists public.products (
  id text primary key
);

alter table public.products add column if not exists name text not null default '';
alter table public.products add column if not exists brand text not null default 'AmarMart';
alter table public.products add column if not exists sub_category text not null default 'General';
alter table public.products add column if not exists category_key text not null default 'mens-fashion';
alter table public.products add column if not exists section text not null default 'trending-fashion';
alter table public.products add column if not exists is_flash_sale boolean not null default false;
alter table public.products add column if not exists price integer not null default 1;
alter table public.products add column if not exists original_price integer not null default 1;
alter table public.products add column if not exists discount_percent integer not null default 0;
alter table public.products add column if not exists warranty text not null default '12M Official';
alter table public.products add column if not exists badge_text text;
alter table public.products add column if not exists stock integer not null default 12;
alter table public.products add column if not exists in_stock boolean not null default true;
alter table public.products add column if not exists rating numeric(2,1) not null default 4.8;
alter table public.products add column if not exists review_count integer not null default 0;
alter table public.products add column if not exists visual_type text not null default 'phone-pro';
alter table public.products add column if not exists accent_color text not null default '#111827';
alter table public.products add column if not exists secondary_color text not null default '#BE185D';
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists specs jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists colors jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists sizes jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists tags jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists created_at timestamptz not null default now();

-- Catalog manager fields (product management upgrade). All additive and idempotent.
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists description text not null default '';
alter table public.products add column if not exists gallery_images text[] not null default '{}';
alter table public.products add column if not exists highlights text[] not null default '{}';
alter table public.products add column if not exists is_active boolean not null default true;
alter table public.products add column if not exists is_new boolean not null default false;
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists slug text;

-- Slugs are unique across the catalog. Partial index so legacy rows without a slug don't collide.
create unique index if not exists idx_products_slug_unique on public.products (slug) where slug is not null;

-- SKU must be unique when set. Partial index allows many NULLs for legacy rows.
create unique index if not exists idx_products_sku_unique on public.products (sku) where sku is not null;
create index if not exists idx_products_is_active on public.products (is_active);

-- Value constraints. Added only if missing, so re-runs don't fail.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_section_check') then
    alter table public.products add constraint products_section_check check (
      section in ('flash-sale','trending-fashion','smart-gadgets','home-lifestyle','essentials-beauty')
    );
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_price_check') then
    alter table public.products add constraint products_price_check check (price > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_stock_check') then
    alter table public.products add constraint products_stock_check check (stock >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_discount_check') then
    alter table public.products add constraint products_discount_check check (
      discount_percent >= 0 and discount_percent <= 99
    );
  end if;
end $$;

-- Indexes: only after the columns above are guaranteed to exist.
create index if not exists idx_products_section on public.products (section);
create index if not exists idx_products_category_key on public.products (category_key);
create index if not exists idx_products_flash_sale on public.products (is_flash_sale);

-- =====================================================================
-- 2. ORDERS
-- =====================================================================
create table if not exists public.orders (
  order_code text primary key
);

alter table public.orders add column if not exists customer_name text not null default '';
alter table public.orders add column if not exists phone text not null default '';
alter table public.orders add column if not exists district text not null default '';
alter table public.orders add column if not exists address text not null default '';
alter table public.orders add column if not exists delivery_zone text not null default 'inside-dhaka';
alter table public.orders add column if not exists delivery_charge integer not null default 0;
-- Gateway id (cod, bkash, nagad, paypal, or admin-created). No fixed list.
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists payment_method_title text;
alter table public.orders add column if not exists payment_gateway_type text;
alter table public.orders add column if not exists bkash_number text;
alter table public.orders add column if not exists trx_id text;
alter table public.orders add column if not exists payment_email text;
alter table public.orders add column if not exists payment_phone text;
alter table public.orders add column if not exists items jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists subtotal integer not null default 0;
alter table public.orders add column if not exists promo_discount integer not null default 0;
alter table public.orders add column if not exists total_amount integer not null default 0;
alter table public.orders add column if not exists status text not null default 'Pending';
alter table public.orders add column if not exists created_at timestamptz not null default now();

-- Replace constraints so they match the current app. Dropping first makes re-runs safe
-- and removes the old fixed payment_method check (cod/bkash only) that blocks new gateways.
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders drop constraint if exists orders_delivery_zone_check;
alter table public.orders drop constraint if exists orders_payment_gateway_type_check;
alter table public.orders drop constraint if exists orders_phone_check;

alter table public.orders add constraint orders_status_check check (
  status in ('Pending','Awaiting Payment','Confirmed','Shipped','Delivered','Cancelled')
);
alter table public.orders add constraint orders_delivery_zone_check check (
  delivery_zone in ('inside-dhaka','outside-dhaka')
);
alter table public.orders add constraint orders_payment_gateway_type_check check (
  payment_gateway_type is null or payment_gateway_type in ('local','international')
);
-- Phone is validated by the app; the DB check is kept permissive so legacy rows never block inserts.

create index if not exists idx_orders_phone on public.orders (phone);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

-- =====================================================================
-- 3. STORE SETTINGS (single row, id = 1)
-- =====================================================================
create table if not exists public.store_settings (
  id integer primary key default 1
);

alter table public.store_settings add column if not exists store_name text not null default 'AmarMart';
alter table public.store_settings add column if not exists helpline_number text not null default '+880 1812-345678';
alter table public.store_settings add column if not exists bkash_number text not null default '01711-000000';
alter table public.store_settings add column if not exists inside_dhaka_fee integer not null default 80;
alter table public.store_settings add column if not exists outside_dhaka_fee integer not null default 130;
alter table public.store_settings add column if not exists hero_headline text not null default 'সব কেনাকাটা এক ঠিকানায় — ফ্যাশন, গ্যাজেট ও হোম অ্যাপ্লায়েন্সে সর্বোচ্চ ৫০% ছাড়!';
alter table public.store_settings add column if not exists hero_subtext text not null default 'Men''s & Women''s Fashion · Official Smartphones & Gadgets · Home, Kitchen & Organic Grocery · 64 Districts COD';
alter table public.store_settings add column if not exists hero_banner_image text not null default '';
alter table public.store_settings add column if not exists appearance_config jsonb not null default '{}'::jsonb;
-- null = never configured (storefront uses defaults); [] = admin removed all methods.
alter table public.store_settings add column if not exists payment_gateways jsonb;
alter table public.store_settings add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'store_settings_single_row_check') then
    alter table public.store_settings add constraint store_settings_single_row_check check (id = 1);
  end if;
end $$;

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

-- =====================================================================
-- 4. TABLE GRANTS (required before RLS policies can apply)
-- Postgres checks table privileges BEFORE row-level policies. Without these grants the
-- anon role (used by the browser client) gets "permission denied for table" (42501),
-- even though the policies below allow access. Tables created by older scripts or
-- migrations often lack these grants, so they are granted explicitly here.
-- =====================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.products to anon, authenticated;
grant select, insert, update on public.orders to anon, authenticated;
grant select, insert, update on public.store_settings to anon, authenticated;

-- =====================================================================
-- 5. ROW LEVEL SECURITY & POLICIES
-- Policies are dropped and recreated so re-runs don't fail with "already exists".
-- =====================================================================
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "Public read products" on public.products;
drop policy if exists "Allow product insert" on public.products;
drop policy if exists "Allow product update" on public.products;
drop policy if exists "Allow product delete" on public.products;

create policy "Public read products" on public.products for select using (true);
create policy "Allow product insert" on public.products for insert with check (true);
create policy "Allow product update" on public.products for update using (true) with check (stock >= 0);
create policy "Allow product delete" on public.products for delete using (true);

drop policy if exists "Allow order insert" on public.orders;
drop policy if exists "Allow order read" on public.orders;
drop policy if exists "Allow order status update" on public.orders;

create policy "Allow order insert" on public.orders for insert with check (true);
create policy "Allow order read" on public.orders for select using (true);
create policy "Allow order status update" on public.orders for update
  using (true)
  with check (status in ('Pending','Awaiting Payment','Confirmed','Shipped','Delivered','Cancelled'));

drop policy if exists "Public read store_settings" on public.store_settings;
drop policy if exists "Allow store_settings insert" on public.store_settings;
drop policy if exists "Allow store_settings update" on public.store_settings;

create policy "Public read store_settings" on public.store_settings for select using (true);
create policy "Allow store_settings insert" on public.store_settings for insert with check (id = 1);
create policy "Allow store_settings update" on public.store_settings for update using (id = 1) with check (id = 1);

-- =====================================================================
-- 5. CUSTOMER ACCOUNTS
--
-- Security model. The browser uses the anon key, so the anon role must never read
-- customer rows directly: that would expose password hashes and phone numbers to anyone.
-- Instead:
--   * customers has RLS on and NO table grants to anon/authenticated.
--   * All access goes through security-definer functions that never return password_hash.
--   * A logged-in customer holds an opaque session token (customer_sessions), checked on
--     every call. A customer id alone cannot act for that customer.
--   * Admin functions require the admin secret stored in store_settings.admin_secret.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid()
);

alter table public.customers add column if not exists name text not null default '';
alter table public.customers add column if not exists phone text not null default '';
alter table public.customers add column if not exists email text;
alter table public.customers add column if not exists password_hash text not null default '';
alter table public.customers add column if not exists avatar_url text;
alter table public.customers add column if not exists district text not null default '';
alter table public.customers add column if not exists address text not null default '';
alter table public.customers add column if not exists is_blocked boolean not null default false;
alter table public.customers add column if not exists created_at timestamptz not null default now();

-- One account per phone number. Phone is the login identifier.
create unique index if not exists idx_customers_phone_unique on public.customers (phone);
create unique index if not exists idx_customers_email_unique on public.customers (lower(email)) where email is not null and email <> '';

create table if not exists public.customer_sessions (
  token text primary key,
  customer_id uuid not null references public.customers (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_customer_sessions_customer on public.customer_sessions (customer_id);

-- Link orders to a customer account. Guest orders keep customer_id null.
alter table public.orders add column if not exists customer_id uuid;
create index if not exists idx_orders_customer_id on public.orders (customer_id);

-- Lock down: no direct access for the browser roles. Functions below are the only path.
alter table public.customers enable row level security;
alter table public.customer_sessions enable row level security;
revoke all on public.customers from anon, authenticated;
revoke all on public.customer_sessions from anon, authenticated;

-- Admin secret lives in store_settings (single row). Set it once in the SQL editor:
--   update public.store_settings set admin_secret = 'choose-a-long-random-value' where id = 1;
alter table public.store_settings add column if not exists admin_secret text;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.normalize_bd_phone(raw text)
returns text
language sql
immutable
as $$
  select regexp_replace(coalesce(raw, ''), '[\s\-]', '', 'g')
$$;

-- Returns the customer id for a valid, unexpired session token, or null.
create or replace function public.session_customer(p_token text)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.customer_id
  from public.customer_sessions s
  join public.customers c on c.id = s.customer_id
  where s.token = p_token
    and s.expires_at > now()
    and c.is_blocked = false
  limit 1
$$;

create or replace function public.check_admin_secret(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.store_settings
    where id = 1 and admin_secret is not null and admin_secret <> ''
      and admin_secret = p_secret
  )
$$;

-- Public view of a customer: never includes password_hash.
create or replace function public.customer_public(c public.customers)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'phone', c.phone,
    'email', c.email,
    'avatarUrl', c.avatar_url,
    'district', c.district,
    'address', c.address,
    'isBlocked', c.is_blocked,
    'createdAt', c.created_at
  )
$$;

-- ---------------------------------------------------------------------
-- Customer functions (callable by anon through the API)
-- ---------------------------------------------------------------------
create or replace function public.register_customer(
  p_name text,
  p_phone text,
  p_email text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_bd_phone(p_phone);
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_customer public.customers;
  v_token text;
begin
  if char_length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Enter your full name.' using errcode = 'P0001';
  end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then
    raise exception 'Enter a valid 11-digit phone number (01xxxxxxxxx).' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_password, '')) < 6 then
    raise exception 'Password must be at least 6 characters.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.customers where phone = v_phone) then
    raise exception 'An account already exists for this phone number. Please log in.' using errcode = 'P0001';
  end if;

  insert into public.customers (name, phone, email, password_hash)
  values (
    trim(p_name),
    v_phone,
    v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf'))
  )
  returning * into v_customer;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.customer_sessions (token, customer_id, expires_at)
  values (v_token, v_customer.id, now() + interval '30 days');

  return jsonb_build_object('token', v_token, 'customer', public.customer_public(v_customer));
end;
$$;

create or replace function public.login_customer(p_phone text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := public.normalize_bd_phone(p_phone);
  v_customer public.customers;
  v_token text;
begin
  select * into v_customer from public.customers where phone = v_phone;
  -- Same message for "no account" and "wrong password", so accounts cannot be enumerated.
  if not found or v_customer.password_hash <> extensions.crypt(coalesce(p_password, ''), v_customer.password_hash) then
    raise exception 'Phone number or password is incorrect.' using errcode = 'P0001';
  end if;
  if v_customer.is_blocked then
    raise exception 'This account has been suspended. Please contact the helpline.' using errcode = 'P0001';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.customer_sessions (token, customer_id, expires_at)
  values (v_token, v_customer.id, now() + interval '30 days');

  return jsonb_build_object('token', v_token, 'customer', public.customer_public(v_customer));
end;
$$;

create or replace function public.logout_customer(p_token text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.customer_sessions where token = p_token
$$;

create or replace function public.get_customer(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.session_customer(p_token);
  v_customer public.customers;
begin
  if v_id is null then
    return null;
  end if;
  select * into v_customer from public.customers where id = v_id;
  return public.customer_public(v_customer);
end;
$$;

create or replace function public.update_customer_profile(
  p_token text,
  p_name text,
  p_phone text,
  p_email text,
  p_district text,
  p_address text,
  p_avatar_url text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.session_customer(p_token);
  v_phone text := public.normalize_bd_phone(p_phone);
  v_customer public.customers;
begin
  if v_id is null then
    raise exception 'Please log in again.' using errcode = 'P0001';
  end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Enter your full name.' using errcode = 'P0001';
  end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then
    raise exception 'Enter a valid 11-digit phone number (01xxxxxxxxx).' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.customers where phone = v_phone and id <> v_id) then
    raise exception 'That phone number is already used by another account.' using errcode = 'P0001';
  end if;

  update public.customers set
    name = trim(p_name),
    phone = v_phone,
    email = nullif(lower(trim(coalesce(p_email, ''))), ''),
    district = coalesce(p_district, ''),
    address = coalesce(p_address, ''),
    avatar_url = nullif(p_avatar_url, '')
  where id = v_id
  returning * into v_customer;

  return public.customer_public(v_customer);
end;
$$;

create or replace function public.change_customer_password(
  p_token text,
  p_current text,
  p_next text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid := public.session_customer(p_token);
  v_hash text;
begin
  if v_id is null then
    raise exception 'Please log in again.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_next, '')) < 6 then
    raise exception 'New password must be at least 6 characters.' using errcode = 'P0001';
  end if;
  select password_hash into v_hash from public.customers where id = v_id;
  if v_hash <> extensions.crypt(coalesce(p_current, ''), v_hash) then
    raise exception 'Current password is incorrect.' using errcode = 'P0001';
  end if;
  update public.customers
    set password_hash = extensions.crypt(p_next, extensions.gen_salt('bf'))
    where id = v_id;
  -- Sign out every other session after a password change.
  delete from public.customer_sessions where customer_id = v_id and token <> p_token;
end;
$$;

-- Returns the customer's orders. Matches on the account id, or on phone for orders placed
-- before the customer registered. Never returns other customers' rows.
create or replace function public.list_customer_orders(p_token text)
returns setof public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.session_customer(p_token);
  v_phone text;
begin
  if v_id is null then
    return;
  end if;
  select phone into v_phone from public.customers where id = v_id;
  return query
    select o.* from public.orders o
    where o.customer_id = v_id or (o.customer_id is null and o.phone = v_phone)
    order by o.created_at desc;
end;
$$;

-- ---------------------------------------------------------------------
-- Admin functions (require the admin secret)
-- ---------------------------------------------------------------------
create or replace function public.admin_list_customers(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_secret(p_secret) then
    raise exception 'Admin access denied.' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(t) order by t."createdAt" desc)
    from (
      select
        c.id,
        c.name,
        c.phone,
        c.email,
        c.district,
        c.address,
        c.avatar_url as "avatarUrl",
        c.is_blocked as "isBlocked",
        c.created_at as "createdAt",
        (select count(*) from public.orders o
           where o.customer_id = c.id or (o.customer_id is null and o.phone = c.phone)) as "orderCount",
        (select coalesce(sum(o.total_amount), 0) from public.orders o
           where (o.customer_id = c.id or (o.customer_id is null and o.phone = c.phone))
             and o.status <> 'Cancelled') as "totalSpent"
      from public.customers c
    ) t
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_set_customer_blocked(p_secret text, p_id uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_secret(p_secret) then
    raise exception 'Admin access denied.' using errcode = '42501';
  end if;
  update public.customers set is_blocked = p_blocked where id = p_id;
  if p_blocked then
    -- A blocked customer is signed out everywhere immediately.
    delete from public.customer_sessions where customer_id = p_id;
  end if;
end;
$$;

create or replace function public.admin_delete_customer(p_secret text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_admin_secret(p_secret) then
    raise exception 'Admin access denied.' using errcode = '42501';
  end if;
  -- Keep order history: detach orders from the deleted account rather than removing them.
  update public.orders set customer_id = null where customer_id = p_id;
  delete from public.customers where id = p_id;
end;
$$;

-- Grants: only the functions are callable. The tables stay closed to anon/authenticated.
grant execute on function public.register_customer(text, text, text, text) to anon, authenticated;
grant execute on function public.login_customer(text, text) to anon, authenticated;
grant execute on function public.logout_customer(text) to anon, authenticated;
grant execute on function public.get_customer(text) to anon, authenticated;
grant execute on function public.update_customer_profile(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.change_customer_password(text, text, text) to anon, authenticated;
grant execute on function public.list_customer_orders(text) to anon, authenticated;
grant execute on function public.admin_list_customers(text) to anon, authenticated;
grant execute on function public.admin_set_customer_blocked(text, uuid, boolean) to anon, authenticated;
grant execute on function public.admin_delete_customer(text, uuid) to anon, authenticated;

-- Revoke the default PUBLIC execute on helpers that must never be called from the browser.
revoke execute on function public.session_customer(text) from public, anon, authenticated;
revoke execute on function public.check_admin_secret(text) from public, anon, authenticated;
revoke execute on function public.customer_public(public.customers) from public, anon, authenticated;

-- =====================================================================
-- OPTIONAL: FULL RESET (destroys ALL data). Uncomment and run ONLY if you want a clean slate.
-- =====================================================================
-- drop table if exists public.orders cascade;
-- drop table if exists public.products cascade;
-- drop table if exists public.store_settings cascade;
-- Then re-run this whole file.
