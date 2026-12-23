-- Delivery fees by area, counted out from Riffa: 0.5 BD in Riffa and 0.5 BD
-- more for each ring of areas further out. The site sends the area; the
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
  ('East Riffa', 0.5),
  ('West Riffa', 0.5),
  ('Riffa Views', 0.5),
  ('Bukuwara', 0.5),
  ('Hajiyat', 0.5),
  ('Al Hunainiyah', 0.5),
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
  ('Tubli', 1.5),
  ('Sitra', 1.5),
  ('Jaw', 1.5),
  ('Zallaq', 1.5),
  ('Sakhir', 1.5),
  ('Buri', 1.5),
  ('Dar Kulaib', 1.5),
  ('Shahrakan', 1.5),
  ('Jid Ali', 1.5),
  ('Kawarah', 1.5),
  ('Manama', 2),
  ('Adliya', 2),
  ('Juffair', 2),
  ('Seef', 2),
  ('Hoora', 2),
  ('Gudaibiya', 2),
  ('Zinj', 2),
  ('Mahooz', 2),
  ('Umm Al Hassam', 2),
  ('Gufool', 2),
  ('Salmaniya', 2),
  ('Bilad Al Qadeem', 2),
  ('Sanabis', 2),
  ('Jidhafs', 2),
  ('Karbabad', 2),
  ('Karranah', 2),
  ('Saar', 2),
  ('Janabiya', 2),
  ('Budaiya', 2),
  ('Barbar', 2),
  ('Bani Jamra', 2),
  ('Diraz', 2),
  ('Hamala', 2),
  ('Muharraq', 2),
  ('Arad', 2),
  ('Hidd', 2),
  ('Busaiteen', 2),
  ('Diyar Al Muharraq', 2.5),
  ('Durrat Al Bahrain', 2.5),
  ('Amwaj', 2.5),
  ('Galali', 2.5),
  ('Samaheej', 2.5),
  ('Al Dair', 2.5),
  ('Dilmunia', 2.5)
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
