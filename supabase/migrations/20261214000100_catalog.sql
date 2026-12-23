-- Public catalog only. Staff and stock records live outside the Data API.
create schema dury_private;
revoke all on schema dury_private from public, anon, authenticated;

create table dury_private.staff (
  user_id uuid primary key references auth.users(id),
  role text not null check (role in ('owner','manager','inventory','cashier')),
  active boolean not null default true
);

create table public.categories (
  id text primary key,
  name text not null unique
);

create table public.products (
  id text primary key default gen_random_uuid()::text,
  sku text not null check (btrim(sku) <> ''),
  name text not null check (btrim(name) <> ''),
  category_id text not null references public.categories,
  collection text not null,
  price_pkr integer not null check (price_pkr > 0),
  original_price_pkr integer check (original_price_pkr >= price_pkr),
  subtitle text not null,
  description text not null,
  fabric text not null,
  craftsmanship text not null,
  care text not null,
  badge text,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now()
);
create unique index products_sku on public.products (lower(btrim(sku)));

create table public.product_images (
  product_id text references public.products,
  position integer check (position >= 0),
  url text not null check (url like '/images/%' or url like 'https://%'),
  cloudinary_public_id text,
  primary key (product_id, position)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products,
  size text not null,
  color text not null,
  color_hex text not null,
  sku text,
  active boolean not null default false,
  unique (product_id, size, color),
  unique (product_id, id)
);
create unique index variants_sku on public.product_variants (lower(btrim(sku)));

create table dury_private.locations (
  id text primary key,
  name text not null
);

-- A null variant is unallocated and cannot be reserved.
create table dury_private.inventory (
  id uuid primary key default gen_random_uuid(),
  location_id text not null references dury_private.locations,
  product_id text not null references public.products,
  variant_id uuid,
  on_hand integer not null default 0 check (on_hand >= 0),
  reserved integer not null default 0 check (reserved between 0 and on_hand),
  check (variant_id is not null or reserved = 0),
  foreign key (product_id, variant_id) references public.product_variants(product_id, id),
  unique nulls not distinct (location_id, product_id, variant_id)
);

create table dury_private.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid not null references dury_private.inventory,
  on_hand_delta integer not null,
  reserved_delta integer not null,
  reason text not null check (btrim(reason) <> ''),
  actor uuid references auth.users,
  created_at timestamptz not null default now(),
  check (on_hand_delta <> 0 or reserved_delta <> 0)
);

revoke all on all tables in schema dury_private from public, anon, authenticated;
alter table public.products enable row level security;
alter table public.categories enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;

revoke all on public.products, public.categories, public.product_images, public.product_variants
  from public, anon, authenticated;
grant select on public.products, public.categories, public.product_images, public.product_variants
  to anon, authenticated;

create policy published_products on public.products for select to anon, authenticated
  using (status = 'active');
create policy published_categories on public.categories for select to anon, authenticated
  using (exists (select 1 from public.products p where p.category_id = categories.id));
create policy published_images on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_images.product_id));
create policy published_variants on public.product_variants for select to anon, authenticated
  using (active and exists (select 1 from public.products p where p.id = product_variants.product_id));
