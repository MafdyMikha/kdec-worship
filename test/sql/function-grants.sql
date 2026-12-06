-- Synthetic accounts in an isolated database only. Never run in Supabase.
begin;
create function pg_temp.check_true(ok boolean,message text) returns void language plpgsql as $$begin if not coalesce(ok,false) then raise exception 'ASSERT: %',message;end if;end$$;
-- Returns the SQLSTATE a statement raises, or 'ok' when it succeeds.
create function pg_temp.sqlstate_of(statement text) returns text language plpgsql as $$begin execute statement;return 'ok';exception when others then return sqlstate;end$$;
grant execute on function pg_temp.check_true(boolean,text),pg_temp.sqlstate_of(text) to anon,authenticated;
select set_config('app.admin_user_update','1',true);
alter table auth.users disable trigger on_auth_user_created;
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000a1','grants-admin@example.invalid'),
 ('00000000-0000-0000-0000-0000000000a2','grants-member@example.invalid');
insert into public.profiles(id,email,name,status,access_level) values
 ('00000000-0000-0000-0000-0000000000a1','grants-admin@example.invalid','Admin','active','super_admin'),
 ('00000000-0000-0000-0000-0000000000a2','grants-member@example.invalid','Member','active','member');

-- No SECURITY DEFINER function except the invitation check is reachable signed out.
select pg_temp.check_true(not exists(
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.prosecdef and p.proname<>'validate_invitation'
     and has_function_privilege('anon',p.oid,'execute')),'anon cannot execute SECURITY DEFINER functions');
select pg_temp.check_true(has_function_privilege('anon','public.validate_invitation(text,text)','execute'),'anon keeps the invitation check');
select pg_temp.check_true(not has_function_privilege('authenticated','public.upsert_song_text_content(uuid,text,text,jsonb,text,text)','execute'),'members cannot call the song text writer');
select pg_temp.check_true(not has_function_privilege('authenticated','public.log_admin_action(text,text,text,jsonb,jsonb,jsonb)','execute'),'members cannot write audit entries directly');
select pg_temp.check_true(has_function_privilege('authenticated','public.save_song_library_entry(uuid,text,text,text,text,integer,text,text,text[],text[],text,text,text,jsonb,text)','execute'),'members keep the song save RPC');

-- A song manager still saves lyrics and chords through the public RPC.
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',true);
select set_config('app.grants_song',public.save_song_library_entry(null,'Grants song','','','G',72,'4/4','en','{}','{}','','','Line one','[]'::jsonb,'[G]Line one')::text,true);
reset role;
select pg_temp.check_true((select content='Line one' from public.song_lyrics where song_id=current_setting('app.grants_song')::uuid),'manager saves lyrics through the internal writer');

-- An ordinary member cannot reach the writer directly.
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a2',true);
select pg_temp.check_true(pg_temp.sqlstate_of(format('select public.upsert_song_text_content(%L,''en'',''Overwritten'',null,null,null)',current_setting('app.grants_song')))='42501','member is denied the song text writer');
select pg_temp.check_true(pg_temp.sqlstate_of('select public.log_admin_action(''forged'',''song'',''x'',null,null,null)')='42501','member is denied direct audit writes');
reset role;

-- A signed-out caller cannot reach it either.
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select pg_temp.check_true(pg_temp.sqlstate_of(format('select public.upsert_song_text_content(%L,''en'',''Overwritten'',null,null,null)',current_setting('app.grants_song')))='42501','anon is denied the song text writer');
select pg_temp.check_true(pg_temp.sqlstate_of('select public.is_admin()')='42501','anon is denied privileged helpers');
select pg_temp.check_true(pg_temp.sqlstate_of('select public.validate_invitation(''nope'',''nobody@example.invalid'')')='ok','anon can still validate an invitation');
reset role;
select pg_temp.check_true((select content='Line one' from public.song_lyrics where song_id=current_setting('app.grants_song')::uuid),'lyrics unchanged after denied calls');
-- Future functions must stay private until their creator explicitly grants access.
-- Per-schema revokes alone cannot remove PostgreSQL's global PUBLIC default.
create function public.grants_future_rpc() returns integer language sql security definer
set search_path=public,pg_temp as $$select 42$$;
select pg_temp.check_true(not has_function_privilege('anon','public.grants_future_rpc()','execute'),'new functions deny anon by default');
select pg_temp.check_true(not has_function_privilege('authenticated','public.grants_future_rpc()','execute'),'new functions deny authenticated by default');
set local role anon;
select pg_temp.check_true(pg_temp.sqlstate_of('select public.grants_future_rpc()')='42501','anon cannot execute a new function');
reset role;
set local role authenticated;
select pg_temp.check_true(pg_temp.sqlstate_of('select public.grants_future_rpc()')='42501','members cannot execute a new function without a grant');
reset role;
grant execute on function public.grants_future_rpc() to authenticated;
set local role authenticated;
select pg_temp.check_true(public.grants_future_rpc()=42,'explicit member RPC grants still work');
reset role;
select pg_temp.check_true(not has_function_privilege('anon','public.grants_future_rpc()','execute'),'explicit member grant does not grant anon access');
rollback;
