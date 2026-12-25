-- Hardening. Applied to the live database on Dec 25, 2026 (16:43 Bahrain) at Khalifa's request,
-- ahead of go-live. Safe for the current live site, which never inserts order_items.

-- 1. Size limits on what a customer can type, so nobody can stuff huge text
--    into an order. NOT VALID keeps existing rows as they are.
alter table public.orders
  add constraint orders_customer_name_len check (char_length(customer_name) <= 120) not valid,
  add constraint orders_phone_len check (char_length(phone) <= 40) not valid,
  add constraint orders_address_len check (delivery_address is null or char_length(delivery_address) <= 500) not valid,
  add constraint orders_items_len check (items_requested is null or char_length(items_requested) <= 5000) not valid,
  add constraint orders_notes_len check (notes is null or char_length(notes) <= 2000) not valid;

-- 2. Spam brake: at most 3 orders from one phone number in 10 minutes, and at
--    most 30 orders from the public in 10 minutes. Admins are never limited.
create or replace function public.throttle_new_orders()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if public.is_admin() then
    return new;
  end if;
  if (select count(*) from public.orders
      where phone = new.phone and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Too many orders from this number. Please message us on WhatsApp.';
  end if;
  if (select count(*) from public.orders
      where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'We are getting a lot of orders right now. Please message us on WhatsApp.';
  end if;
  return new;
end;
$function$;

revoke execute on function public.throttle_new_orders() from public, anon, authenticated;

drop trigger if exists orders_throttle on public.orders;
create trigger orders_throttle
  before insert on public.orders
  for each row execute function public.throttle_new_orders();

-- 3. Only admins, or the customer who owns the order, can add order items.
drop policy if exists "Anyone can add items to an order" on public.order_items;
create policy "Admins and owners add order items" on public.order_items
  for insert to authenticated
  with check (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = auth.uid())
  );

-- 4. Close the advisor warnings: trigger-only functions can't be called from
--    the public API, and set_updated_at gets a fixed search_path.
revoke execute on function public.notify_new_order() from public, anon, authenticated;
alter function public.set_updated_at() set search_path = public;
