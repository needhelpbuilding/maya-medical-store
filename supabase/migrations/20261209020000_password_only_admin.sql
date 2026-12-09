-- Maya Medical Store: admin sign-in with email + password only (no authenticator).
-- Run after 20261209000000_init.sql.
--
-- Writes still need a signed-in user listed in public.admin_users;
-- the second-factor (aal2) requirement is removed.

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;
