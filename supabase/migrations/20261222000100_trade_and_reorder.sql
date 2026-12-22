-- Approved business accounts, their trade prices, and structured order lines
-- (so customers can repeat an order with one tap).

alter table public.orders add column if not exists account_type text check (account_type in ('individual', 'business'));
alter table public.orders add column if not exists order_lines jsonb;

create table if not exists public.approved_businesses (
  user_id uuid primary key references auth.users (id) on delete cascade,
  approved_at timestamptz not null default now()
);
alter table public.approved_businesses enable row level security;

create or replace function public.is_approved_business()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.approved_businesses where user_id = auth.uid());
$$;
grant execute on function public.is_approved_business() to anon, authenticated;

drop policy if exists "Admins manage approvals" on public.approved_businesses;
create policy "Admins manage approvals" on public.approved_businesses
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.trade_prices (
  slug text primary key,
  price_bd numeric(10, 3) not null check (price_bd >= 0),
  unit_label text not null default 'per piece',
  min_qty integer check (min_qty is null or min_qty > 0),
  updated_at timestamptz not null default now()
);
alter table public.trade_prices enable row level security;

drop policy if exists "Approved businesses read trade prices" on public.trade_prices;
create policy "Approved businesses read trade prices" on public.trade_prices
  for select to authenticated using (public.is_approved_business() or public.is_admin());
drop policy if exists "Admins manage trade prices" on public.trade_prices;
create policy "Admins manage trade prices" on public.trade_prices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
