-- Customer accounts for Dessora (individuals and businesses).
--
-- Before this, the only people with logins were the shop's own admins, and
-- the /admin dashboard treated any signed-in user as an admin. Once customers
-- can sign up, that would let a customer read every order. So this migration:
--   1. adds an explicit `admins` list (seeded with every account that exists
--      today, which are all admin accounts since customers couldn't sign up),
--   2. rewrites the order policies so only admins see or change all orders,
--   3. adds `customer_profiles` for saved details, and links orders to the
--      customer who placed them so they can see their own order history.

-- 1. Admins ---------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

insert into public.admins (user_id)
select id from auth.users
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "Admins can see the admin list" on public.admins;
create policy "Admins can see the admin list" on public.admins
  for select to authenticated using (public.is_admin());

-- 2. Orders -----------------------------------------------------------------
alter table public.orders
  add column if not exists user_id uuid references auth.users (id) on delete set null default auth.uid();
create index if not exists orders_user_id_idx on public.orders (user_id);

-- Replace every existing policy on orders / order_items with explicit ones.
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('orders', 'order_items')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.orders enable row level security;

-- Anyone (guest or signed in) can place an order or inquiry. A signed-in
-- customer's order is stamped with their own id; nobody can file an order
-- under someone else's account.
create policy "Anyone can place an order" on public.orders
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

create policy "Customers see their own orders" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "Admins update orders" on public.orders
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins delete orders" on public.orders
  for delete to authenticated
  using (public.is_admin());

do $$
begin
  if to_regclass('public.order_items') is not null then
    execute 'alter table public.order_items enable row level security';
    execute $p$create policy "Anyone can add items to an order" on public.order_items
      for insert to anon, authenticated with check (true)$p$;
    execute $p$create policy "Admins and owners see order items" on public.order_items
      for select to authenticated using (
        public.is_admin()
        or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
      )$p$;
    execute $p$create policy "Admins manage order items" on public.order_items
      for update to authenticated using (public.is_admin()) with check (public.is_admin())$p$;
  end if;
end $$;

-- The old menu tables let any signed-in user edit them; limit that to admins.
do $$
declare t text;
begin
  foreach t in array array['products', 'product_option_groups', 'product_options'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I', 'admin can manage ' || case t when 'products' then 'products' when 'product_option_groups' then 'option groups' else 'options' end, t);
      execute format('create policy "Admins manage %s" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
    end if;
  end loop;
end $$;

-- 3. Customer profiles ----------------------------------------------------------
create table if not exists public.customer_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  account_type text not null default 'individual' check (account_type in ('individual', 'business')),
  full_name text,
  phone text,
  email text,
  -- individuals
  delivery_method text check (delivery_method in ('pickup', 'delivery')),
  address text,
  payment_method text check (payment_method in ('cash', 'benefitpay')),
  -- businesses
  business_name text,
  business_type text,
  location text,
  updated_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;

create policy "Customers read their own profile" on public.customer_profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "Customers create their own profile" on public.customer_profiles
  for insert to authenticated with check (id = auth.uid());
create policy "Customers update their own profile" on public.customer_profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Customers delete their own profile" on public.customer_profiles
  for delete to authenticated using (id = auth.uid());
