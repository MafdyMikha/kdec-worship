-- READ-ONLY. Run in Supabase SQL Editor BEFORE the files in supabase/migrations.
-- Every row must say ok = true. If any row is false, stop: an earlier upgrade
-- from SUPABASE-SETUP.md is missing on this database.
select check_name, ok from (values
  ('table attendance_qr_codes',           to_regclass('public.attendance_qr_codes') is not null),
  ('table invitation_worship_roles',      to_regclass('public.invitation_worship_roles') is not null),
  ('table admin_audit_logs',              to_regclass('public.admin_audit_logs') is not null),
  ('function admin_create_invitation',    to_regprocedure('public.admin_create_invitation(text,uuid[],uuid,text,text,text)') is not null),
  ('function log_admin_action',           to_regprocedure('public.log_admin_action(text,text,text,jsonb,jsonb,jsonb)') is not null),
  ('function refresh_profile_role_snapshot',    to_regprocedure('public.refresh_profile_role_snapshot(uuid)') is not null),
  ('function refresh_invitation_role_snapshot', to_regprocedure('public.refresh_invitation_role_snapshot(uuid)') is not null),
  ('function refresh_song_usage',         to_regprocedure('public.refresh_song_usage(uuid[])') is not null),
  ('function resolve_attendance_code',    to_regprocedure('public.resolve_attendance_code(text)') is not null),
  ('function manage_attendance_qr',       to_regprocedure('public.manage_attendance_qr(uuid,date,text)') is not null),
  ('function attendance_occurrence_valid', exists(select 1 from pg_proc where proname = 'attendance_occurrence_valid' and pronamespace = 'public'::regnamespace)),
  ('function validate_invitation',        to_regprocedure('public.validate_invitation(text,text)') is not null),
  ('columns events.*', (select count(*) = 5 from information_schema.columns where table_schema = 'public' and table_name = 'events'
                          and column_name in ('title','title_ar','description','description_ar','location'))),
  ('columns announcements.*', (select count(*) = 2 from information_schema.columns where table_schema = 'public' and table_name = 'announcements'
                          and column_name in ('title','content'))),
  ('columns profiles.*', (select count(*) = 8 from information_schema.columns where table_schema = 'public' and table_name = 'profiles'
                          and column_name in ('name','email','phone','whatsapp','notes','access_level','is_admin','status'))),
  ('columns attendance_sessions.*', (select count(*) = 4 from information_schema.columns where table_schema = 'public' and table_name = 'attendance_sessions'
                          and column_name in ('session_time','end_time','session_end_date','expires_at'))),
  ('column services.attendance_enabled', exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'services' and column_name = 'attendance_enabled'))
) as checks(check_name, ok)
order by ok, check_name;
