-- Applied to the live database on Dec 29, 2026, at launch.
-- Order numbers customers see on the site (like DS-7K3QP). Not applied yet:
-- apply at go-live with the other pending migrations.
alter table public.orders add column if not exists order_ref text;
create unique index if not exists orders_order_ref_key on public.orders (order_ref) where order_ref is not null;
alter table public.orders
  add constraint orders_order_ref_format check (order_ref is null or order_ref ~ '^DS-[A-Z0-9]{5}$') not valid;
