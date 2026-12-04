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
-- OPTIONAL: FULL RESET (destroys ALL data). Uncomment and run ONLY if you want a clean slate.
-- =====================================================================
-- drop table if exists public.orders cascade;
-- drop table if exists public.products cascade;
-- drop table if exists public.store_settings cascade;
-- Then re-run this whole file.
