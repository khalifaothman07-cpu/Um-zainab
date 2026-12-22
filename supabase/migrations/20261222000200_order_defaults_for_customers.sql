-- New orders from anyone who isn't an admin (guests and signed-in customers)
-- always start as new and unpaid, whatever the browser sends.
create or replace function public.enforce_new_order_defaults()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if not public.is_admin() then
    new.payment_status := 'pending';
    new.order_status := 'new';
    new.quoted_amount_bd := null;
    new.admin_notes := null;
    new.user_id := auth.uid();

    new.delivery_fee_bd := case
      when new.delivery_method = 'pickup' then 0
      when coalesce(new.subtotal_bd, 0) >= 15 then 0
      else 2
    end;

    new.total_bd := coalesce(new.subtotal_bd, 0) + new.delivery_fee_bd;
    new.meets_minimum := coalesce(new.subtotal_bd, 0) >= 6;
  end if;
  return new;
end;
$function$;
