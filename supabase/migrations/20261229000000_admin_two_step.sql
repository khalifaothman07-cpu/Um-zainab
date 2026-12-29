-- Admins need two-step sign-in (authenticator app). is_admin(), which every
-- admin rule in the database uses, is now only true once the sign-in has
-- passed 2FA (assurance level aal2). is_admin_account() only says whether the
-- signed-in user is on the admins list, so the dashboard knows to ask for 2FA.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function public.is_admin_account()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke execute on function public.is_admin_account() from public, anon;
grant execute on function public.is_admin_account() to authenticated;
