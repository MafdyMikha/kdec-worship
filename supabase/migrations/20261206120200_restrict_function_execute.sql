-- H1 (revised) / M1: Signed-out visitors could call almost every app function,
-- and any signed-in member could call internal helpers directly, for example
-- log_admin_action, which writes forged entries into the admin audit log.
--
-- Cause: earlier migrations ran "revoke ... from public", but on Supabase the
-- anon role also has its own explicit EXECUTE grant on new functions.
--
-- This migration:
--   1. removes EXECUTE from PUBLIC and anon on every function in the public
--      schema, except validate_invitation (the sign-up page needs it).
--      Signed-in (authenticated) and service_role access is kept exactly as
--      it was, so the app and the push Edge Function keep working;
--   2. removes EXECUTE from authenticated on four internal helpers that are
--      only ever called from inside other (security definer) functions;
--   3. stops future functions from being callable by PUBLIC/anon by default.
-- Functions that belong to extensions (pgcrypto etc.) are left alone.
-- Safe to run more than once.

begin;

do $$
declare
  f record;
  keep_authenticated boolean;
  keep_service boolean;
begin
  for f in
    select p.oid, p.oid::regprocedure as signature
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname <> 'validate_invitation'
       and not exists (
         select 1 from pg_depend d
          where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
       )
  loop
    keep_authenticated := has_function_privilege('authenticated', f.oid, 'execute');
    keep_service := has_function_privilege('service_role', f.oid, 'execute');
    execute format('revoke execute on function %s from public, anon', f.signature);
    if keep_authenticated then execute format('grant execute on function %s to authenticated', f.signature); end if;
    if keep_service then execute format('grant execute on function %s to service_role', f.signature); end if;
  end loop;
end $$;

revoke execute on function
  public.log_admin_action(text, text, text, jsonb, jsonb, jsonb),
  public.refresh_profile_role_snapshot(uuid),
  public.refresh_invitation_role_snapshot(uuid),
  public.refresh_song_usage(uuid[])
from authenticated;

-- The sign-up page checks an invitation before the account exists.
grant execute on function public.validate_invitation(text, text) to anon, authenticated;

-- New functions: not executable by PUBLIC/anon unless a migration grants it.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon;

commit;
