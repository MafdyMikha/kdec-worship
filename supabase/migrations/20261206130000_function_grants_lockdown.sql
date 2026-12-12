-- KDEC Worship — database function grants lockdown
-- Runs after the other supabase/migrations files (filename order), which in
-- turn follow MIGRATION_ministry_insights.sql. Rerunnable. No table, policy, or
-- data changes. Already applied to the live project on 2026-12-06.
--
-- Why: earlier migrations revoke EXECUTE only from PUBLIC. On Supabase, new
-- functions in the public schema are also granted directly to anon and
-- authenticated through default privileges, so those grants survived. As a
-- result SECURITY DEFINER functions (which bypass RLS) were callable over
-- /rest/v1/rpc by signed-out visitors, and internal helpers such as
-- upsert_song_text_content and log_admin_action were callable by any caller
-- without a permission check.

begin;

-- 1. Song text writer: add an explicit permission check.
create or replace function public.upsert_song_text_content(
  p_song_id uuid,
  p_language text,
  p_lyrics text,
  p_lyrics_sections jsonb,
  p_pro_chords text,
  p_chart_key text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lyrics_id uuid;
  v_chart_id uuid;
  v_version integer;
begin
  -- Defence in depth: callers check this too, but this writer must never be
  -- reachable without song-management permission.
  if auth.uid() is null or not public.has_permission('songs.manage') then
    raise exception 'You do not have permission to edit song content' using errcode='42501';
  end if;
  if p_song_id is null or not exists(select 1 from public.songs where id=p_song_id) then
    raise exception 'Song not found' using errcode='P0002';
  end if;
  if p_language not in ('en','ar','both','other') then
    raise exception 'Unsupported song language' using errcode='22023';
  end if;
  if p_lyrics_sections is not null and jsonb_typeof(p_lyrics_sections) <> 'array' then
    raise exception 'Lyrics sections must be an array' using errcode='22023';
  end if;
  if p_lyrics is not null and char_length(p_lyrics) > 2000000 then
    raise exception 'Lyrics are limited to 2,000,000 characters' using errcode='22023';
  end if;
  if p_pro_chords is not null and char_length(p_pro_chords) > 2000000 then
    raise exception 'Pro Chords are limited to 2,000,000 characters' using errcode='22023';
  end if;

  if p_lyrics is not null then
    if btrim(p_lyrics) = '' then
      delete from public.song_lyrics where song_id=p_song_id;
    else
      update public.song_lyrics set is_primary=false where song_id=p_song_id and is_primary;
      select id into v_lyrics_id
        from public.song_lyrics
       where song_id=p_song_id and language=p_language
       order by updated_at desc limit 1
       for update;
      if v_lyrics_id is null then
        insert into public.song_lyrics(song_id,language,content,sections,is_primary,created_by)
        values(p_song_id,p_language,p_lyrics,coalesce(p_lyrics_sections,'[]'::jsonb),true,auth.uid());
      else
        update public.song_lyrics
           set content=p_lyrics,sections=coalesce(p_lyrics_sections,'[]'::jsonb),is_primary=true,version=version+1
         where id=v_lyrics_id;
      end if;
    end if;
  end if;

  if p_pro_chords is not null then
    select id into v_chart_id
      from public.song_charts
     where song_id=p_song_id and is_inline
     limit 1 for update;
    if btrim(p_pro_chords) = '' then
      if v_chart_id is not null then delete from public.song_charts where id=v_chart_id; end if;
    else
      if v_chart_id is null then
        insert into public.song_charts(song_id,arrangement_name,chart_key,chart_type,notes,is_inline,is_primary,created_by)
        values(
          p_song_id,'Manual chords',coalesce(p_chart_key,''),'txt','',true,
          not exists(select 1 from public.song_charts where song_id=p_song_id and is_primary),auth.uid()
        ) returning id into v_chart_id;
        v_version:=1;
      else
        update public.song_charts set chart_key=coalesce(p_chart_key,''),chart_type='txt' where id=v_chart_id;
        select coalesce(max(version),0)+1 into v_version from public.song_chart_versions where chart_id=v_chart_id;
      end if;
      insert into public.song_chart_versions(
        chart_id,version,storage_path,original_filename,mime_type,file_size,raw_content,parsed_data,uploaded_by
      ) values (
        v_chart_id,v_version,null,'manual-chords.txt','text/plain;charset=utf-8',octet_length(p_pro_chords),p_pro_chords,null,auth.uid()
      );
    end if;
  end if;
end;
$$;

-- 2. Internal helpers are only called from other SECURITY DEFINER functions
--    (which run as the owner), never directly by the client.
revoke all on function public.upsert_song_text_content(uuid,text,text,jsonb,text,text) from public, anon, authenticated;
revoke all on function public.log_admin_action(text,text,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.refresh_song_usage(uuid[]) from public, anon, authenticated;
revoke all on function public.refresh_profile_role_snapshot(uuid) from public, anon, authenticated;
revoke all on function public.refresh_invitation_role_snapshot(uuid) from public, anon, authenticated;

-- 3. Signed-out visitors may call only the invitation check. Every other
--    SECURITY DEFINER function in public loses its anon grant; member RPCs keep
--    their authenticated grant.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosecdef
       and p.proname <> 'validate_invitation'
  loop
    -- Keep member access explicit before dropping the PUBLIC grant it may rely on.
    if has_function_privilege('authenticated', f, 'execute') then
      execute format('grant execute on function %s to authenticated', f);
    end if;
    execute format('revoke execute on function %s from public, anon', f);
  end loop;
end $$;

-- 4. Stop future functions from being granted to clients by default for the
--    role running this migration. PostgreSQL's built-in PUBLIC EXECUTE grant is
--    global: a per-schema REVOKE cannot subtract it. Remove global defaults,
--    then remove any additional public-schema grants (including Supabase's).
--    Run later function migrations as this same role; other creating roles need
--    their own default-privilege lockdown. New client RPCs need explicit grants.
alter default privileges revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- 5. Self-check: fail the whole migration if anything is still exposed.
do $$
declare v_exposed text;
begin
  select string_agg(p.oid::regprocedure::text, ', ') into v_exposed
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef
     and p.proname <> 'validate_invitation'
     and has_function_privilege('anon', p.oid, 'execute');
  if v_exposed is not null then
    raise exception 'SECURITY DEFINER functions still executable by anon: %', v_exposed;
  end if;
  select string_agg(p.oid::regprocedure::text, ', ') into v_exposed
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('upsert_song_text_content','log_admin_action','refresh_song_usage','refresh_profile_role_snapshot','refresh_invitation_role_snapshot')
     and has_function_privilege('authenticated', p.oid, 'execute');
  if v_exposed is not null then
    raise exception 'Internal helpers still executable by authenticated: %', v_exposed;
  end if;
end $$;

notify pgrst, 'reload schema';
commit;
