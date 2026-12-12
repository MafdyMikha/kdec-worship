-- Security regression checks. LOCAL ISOLATED DATABASE ONLY, never Supabase.
-- Load order: supabase-roles-stub.sql, auth-stub.sql, storage-stub.sql,
-- supabase-schema-FULL.sql, then this file. Any failed check raises an error.
\set ON_ERROR_STOP on
set client_min_messages = notice;
\o /dev/null

-- Fixture: 1 super admin, 2 admin, 3 leader, 4 member.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'super@example.invalid'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@example.invalid'),
  ('00000000-0000-0000-0000-0000000000a3', 'leader@example.invalid'),
  ('00000000-0000-0000-0000-0000000000a4', 'member@example.invalid');
update profiles set status = 'active',
  access_level = case email when 'super@example.invalid' then 'super_admin' when 'admin@example.invalid' then 'admin'
                            when 'leader@example.invalid' then 'leader' else 'member' end,
  is_admin = email in ('super@example.invalid', 'admin@example.invalid')
 where email like '%@example.invalid';

create function pg_temp.as_user(p_role text, p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user, ''), false);
  execute format('set role %I', p_role);
end $$;

-- Runs p_sql as the given role/user and fails the suite unless it raises.
create function pg_temp.expect_denied(p_label text, p_role text, p_user text, p_sql text) returns void language plpgsql as $$
begin
  begin
    perform pg_temp.as_user(p_role, p_user);
    execute p_sql;
    reset role;
  exception when others then
    reset role;
    raise notice 'ok: % (%)', p_label, sqlerrm;
    return;
  end;
  raise exception 'SECURITY CHECK FAILED: % was allowed', p_label;
end $$;

create function pg_temp.expect_allowed(p_label text, p_role text, p_user text, p_sql text) returns void language plpgsql as $$
begin
  perform pg_temp.as_user(p_role, p_user);
  execute p_sql;
  reset role;
  raise notice 'ok: %', p_label;
exception when others then
  reset role;
  raise exception 'CHECK FAILED: % was refused (%)', p_label, sqlerrm;
end $$;

-- 1. RLS is enabled on every table in public.
do $$ declare missing text; begin
  select string_agg(relname, ', ') into missing from pg_class
   where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
  if missing is not null then raise exception 'RLS disabled on: %', missing; end if;
end $$;

-- 2. Signed-out visitors can execute only validate_invitation.
do $$ declare extra text; begin
  select string_agg(p.oid::regprocedure::text, ', ') into extra from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname <> 'validate_invitation'
     and has_function_privilege('anon', p.oid, 'execute')
     and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e');
  if extra is not null then raise exception 'anon can execute: %', extra; end if;
end $$;

-- 3. Signed-out visitors read no rows from any table.
do $$ declare t text; n bigint; begin
  for t in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' loop
    begin
      perform pg_temp.as_user('anon', null);
      execute format('select count(*) from public.%I', t) into n;
      reset role;
      if n > 0 then raise exception 'anon can read % rows from %', n, t; end if;
    exception when insufficient_privilege then reset role;
    end;
  end loop;
end $$;

-- 4. Internal helpers and the push dispatcher are not callable from the browser.
select pg_temp.expect_denied('member forges audit log', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$select public.log_admin_action('user.updated','profile','x',null,'{}')$q$);
select pg_temp.expect_denied('member claims push jobs', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$select public.claim_push_jobs(5)$q$);
select pg_temp.expect_denied('anon claims push jobs', 'anon', null, $q$select public.claim_push_jobs(5)$q$);

-- 5. Members cannot raise their own access or change their email.
select pg_temp.expect_denied('member promotes self', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$update public.profiles set access_level = 'super_admin' where id = auth.uid()$q$);
select pg_temp.expect_denied('member changes email', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$update public.profiles set email = 'x@example.invalid' where id = auth.uid()$q$);
select pg_temp.expect_allowed('member edits own phone', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$update public.profiles set phone = '+20 100 123 4567' where id = auth.uid()$q$);
select pg_temp.expect_denied('member saves junk phone', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$update public.profiles set phone = '<script>' where id = auth.uid()$q$);

-- 6. Invitations: only through the admin functions; only Super Admins invite Admins.
select pg_temp.expect_denied('admin inserts invitation directly', 'authenticated', '00000000-0000-0000-0000-0000000000a2',
  $q$insert into public.invitations(code,email,role,roles,method,status,created_by,expires_at,access_level)
     values ('ABC','x@example.invalid','Vocalist','["Vocalist"]','email','pending',auth.uid(),now()+interval '10 years','admin')$q$);
select pg_temp.expect_denied('admin creates admin invitation', 'authenticated', '00000000-0000-0000-0000-0000000000a2',
  $q$select public.admin_create_invitation('y@example.invalid', array(select id from public.worship_roles where active limit 1),
     (select id from public.worship_roles where active limit 1), 'admin', 'email', repeat('AB',16))$q$);
select pg_temp.expect_denied('weak invitation code', 'authenticated', '00000000-0000-0000-0000-0000000000a1',
  $q$select public.admin_create_invitation('z@example.invalid', array(select id from public.worship_roles where active limit 1),
     (select id from public.worship_roles where active limit 1), 'member', 'email', '12345678')$q$);
select pg_temp.expect_allowed('super admin creates admin invitation', 'authenticated', '00000000-0000-0000-0000-0000000000a1',
  $q$select public.admin_create_invitation('new-admin@example.invalid', array(select id from public.worship_roles where active limit 1),
     (select id from public.worship_roles where active limit 1), 'admin', 'email', repeat('CD',16))$q$);
select pg_temp.expect_denied('member reads invitations', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  $q$do $d$ begin if (select count(*) from public.invitations) = 0 then raise exception 'no rows visible'; end if; end $d$$q$);

-- 7. QR check-in only from 60 minutes before the start until the end.
create function pg_temp.qr(p_start interval, p_end interval) returns text language plpgsql as $$
declare st timestamp := (now() at time zone 'Africa/Cairo') + p_start; en timestamp := (now() at time zone 'Africa/Cairo') + p_end; sid uuid; tok text;
begin
  insert into public.attendance_sessions(name,label,session_date,session_time,end_time,session_end_date,active,created_by,expires_at)
  values ('check','check',st::date,st::time,en::time,en::date,true,'00000000-0000-0000-0000-0000000000a2',now()+interval '2 days') returning id into sid;
  insert into public.attendance_qr_codes(session_id,occurrence_date) values (sid, st::date) returning token into tok;
  return tok;
end $$;
select pg_temp.expect_denied('check-in 2 hours early', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  format('select public.check_in_attendance(%L)', pg_temp.qr('2 hours', '4 hours')));
select pg_temp.expect_denied('check-in after the end', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  format('select public.check_in_attendance(%L)', pg_temp.qr('-3 hours', '-1 hour')));
select pg_temp.expect_allowed('check-in during the event', 'authenticated', '00000000-0000-0000-0000-0000000000a4',
  format('select public.check_in_attendance(%L)', pg_temp.qr('-1 hour', '1 hour')));

\o
select 'security-hardening checks passed' as result;
