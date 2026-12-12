-- READ-ONLY. Run in Supabase SQL Editor AFTER the files in supabase/migrations.
-- Every row must say ok = true.
select check_name, ok, detail from (
  select 'RLS enabled on every table' as check_name,
         count(*) = 0 as ok, coalesce(string_agg(relname, ', '), '') as detail
    from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity
  union all
  select 'signed-out visitors can only call validate_invitation',
         count(*) = 0, coalesce(string_agg(p.proname, ', '), '')
    from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname <> 'validate_invitation'
     and has_function_privilege('anon', p.oid, 'execute')
     and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
  union all
  select 'members cannot call log_admin_action',
         not has_function_privilege('authenticated', 'public.log_admin_action(text,text,text,jsonb,jsonb,jsonb)', 'execute'), ''
  union all
  select 'browser cannot insert/update invitations directly',
         not has_table_privilege('authenticated', 'public.invitations', 'insert')
         and not has_table_privilege('authenticated', 'public.invitations', 'update'), ''
  union all
  select 'invitation code strength trigger',
         exists (select 1 from pg_trigger where tgname = 'guard_invitation_code_strength' and not tgisinternal), ''
  union all
  select 'QR check-in window (60 min before start)',
         pg_get_functiondef('public.resolve_attendance_code(text)'::regprocedure) like '%60 minutes%', ''
  union all
  select 'text limit triggers',
         (select count(*) = 3 from pg_trigger where tgname in ('guard_announcement_text','guard_event_text','guard_profile_text') and not tgisinternal), ''
  union all
  select 'profile identity trigger',
         exists (select 1 from pg_trigger where tgname = 'protect_profile_identity' and not tgisinternal), ''
  union all
  select 'push dispatcher still allowed for the server (service_role)',
         has_function_privilege('service_role', 'public.claim_push_jobs(integer)', 'execute'), ''
) checks
order by ok, check_name;
