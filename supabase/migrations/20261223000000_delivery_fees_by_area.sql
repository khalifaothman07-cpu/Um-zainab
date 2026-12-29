-- Applied to the live database on Dec 29, 2026, at launch.
-- Delivery fees by area: 1 BD everywhere, 2.5 BD to Diyar Al Muharraq and
-- Durrat Al Bahrain (owner's rule, Dec 25). The site sends the area; the
-- database works out the fee so a browser can't set its own.
-- Every area has a fixed fee; an area not on the list is refused, so the
-- bill is always set. Orders with no area (the old site, pickup) keep the old rule.

alter table public.orders add column if not exists delivery_area text;

create table if not exists public.delivery_fees (
  area text primary key,
  fee_bd numeric not null check (fee_bd >= 0)
);
alter table public.delivery_fees enable row level security;

drop policy if exists "Anyone can read delivery fees" on public.delivery_fees;
create policy "Anyone can read delivery fees" on public.delivery_fees
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage delivery fees" on public.delivery_fees;
create policy "Admins manage delivery fees" on public.delivery_fees
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

delete from public.delivery_fees;
insert into public.delivery_fees (area, fee_bd) values
  ('East Riffa', 1),
  ('West Riffa', 1),
  ('Riffa Views', 1),
  ('Bukuwara', 1),
  ('Hajiyat', 1),
  ('Al Hunainiyah', 1),
  ('Isa Town', 1),
  ('A''ali', 1),
  ('Awali', 1),
  ('Hamad Town', 1),
  ('Sanad', 1),
  ('Askar', 1),
  ('Eker', 1),
  ('Nuwaidrat', 1),
  ('Ma''ameer', 1),
  ('Jurdab', 1),
  ('Salmabad', 1),
  ('Tubli', 1),
  ('Sitra', 1),
  ('Jaw', 1),
  ('Zallaq', 1),
  ('Sakhir', 1),
  ('Buri', 1),
  ('Dar Kulaib', 1),
  ('Shahrakan', 1),
  ('Jid Ali', 1),
  ('Kawarah', 1),
  ('Manama', 1),
  ('Adliya', 1),
  ('Juffair', 1),
  ('Seef', 1),
  ('Hoora', 1),
  ('Gudaibiya', 1),
  ('Zinj', 1),
  ('Mahooz', 1),
  ('Umm Al Hassam', 1),
  ('Gufool', 1),
  ('Salmaniya', 1),
  ('Bilad Al Qadeem', 1),
  ('Sanabis', 1),
  ('Jidhafs', 1),
  ('Karbabad', 1),
  ('Karranah', 1),
  ('Saar', 1),
  ('Janabiya', 1),
  ('Budaiya', 1),
  ('Barbar', 1),
  ('Bani Jamra', 1),
  ('Diraz', 1),
  ('Hamala', 1),
  ('Muharraq', 1),
  ('Arad', 1),
  ('Hidd', 1),
  ('Busaiteen', 1),
  ('Amwaj', 1),
  ('Galali', 1),
  ('Samaheej', 1),
  ('Al Dair', 1),
  ('Dilmunia', 1),
  ('Diyar Al Muharraq', 2.5),
  ('Durrat Al Bahrain', 2.5)
on conflict (area) do update set fee_bd = excluded.fee_bd;

create or replace function public.enforce_new_order_defaults()
returns trigger
language plpgsql
set search_path = public
as $function$
declare
  area_fee numeric;
begin
  if not public.is_admin() then
    new.payment_status := 'pending';
    new.order_status := 'new';
    new.quoted_amount_bd := null;
    new.admin_notes := null;
    new.user_id := auth.uid();

    -- Orders need 24 hours' notice: the earliest date is tomorrow, Bahrain time.
    if new.needed_by is not null and new.needed_by < (now() at time zone 'Asia/Bahrain')::date + 1 then
      raise exception 'Orders need 24 hours notice';
    end if;

    if new.delivery_method = 'pickup' then
      new.delivery_fee_bd := 0;
    elsif new.delivery_area is not null then
      select fee_bd into area_fee from public.delivery_fees where area = new.delivery_area;
      if area_fee is null then
        raise exception 'Unknown delivery area: %', new.delivery_area;
      end if;
      new.delivery_fee_bd := case
        when coalesce(new.subtotal_bd, 0) >= 15 then 0
        else area_fee
      end;
    else
      new.delivery_fee_bd := case
        when coalesce(new.subtotal_bd, 0) >= 15 then 0
        else 2
      end;
    end if;

    new.total_bd := coalesce(new.subtotal_bd, 0) + new.delivery_fee_bd;
    new.meets_minimum := coalesce(new.subtotal_bd, 0) >= 6;
  end if;
  return new;
end;
$function$;
