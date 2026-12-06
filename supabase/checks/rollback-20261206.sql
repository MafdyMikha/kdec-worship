-- EMERGENCY ROLLBACK for the five 20261206* security migrations.
-- Only run this if the app breaks after the migrations and you need the
-- previous database behaviour back. It restores the definitions and
-- permissions captured from the live project just before the migrations ran.
begin;

-- 5: profile identity guard
drop trigger if exists protect_profile_identity on public.profiles;
drop function if exists public.protect_profile_identity();

-- 4: text limits
drop trigger if exists guard_announcement_text on public.announcements;
drop trigger if exists guard_event_text on public.events;
drop trigger if exists guard_profile_text on public.profiles;
drop function if exists public.guard_announcement_text();
drop function if exists public.guard_event_text();
drop function if exists public.guard_profile_text();
drop function if exists public.check_text_limit(text,text,boolean,integer,text);

-- 3: attendance QR window (previous: midnight until 6 hours after the end)
CREATE OR REPLACE FUNCTION public.resolve_attendance_code(p_qr_code text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
declare s attendance_sessions; q attendance_qr_codes; v_expiry timestamptz; svc services;
begin
 if not public.is_active_member() then raise exception 'Active membership is required' using errcode='42501'; end if;
 select * into q from attendance_qr_codes where token=btrim(p_qr_code);
 if not found or q.revoked then raise exception 'This attendance code has been revoked or is invalid.'; end if;
 select * into strict s from attendance_sessions where id=q.session_id;
 if not s.active then raise exception 'This attendance session is closed.'; end if;
 if s.service_id is not null then
 select * into svc from services where id=s.service_id;
 if svc.id is null or svc.status='cancelled' or svc.archived_at is not null or svc.published_at is null or not svc.attendance_enabled then raise exception 'Publish and enable attendance for this event first.'; end if;
 end if;
 if not attendance_occurrence_valid(s,q.occurrence_date) then raise exception 'This code is not valid for this occurrence.'; end if;
 v_expiry:=least(s.expires_at,((q.occurrence_date+(s.session_end_date-s.session_date)+s.end_time) at time zone 'Africa/Cairo')+interval '6 hours');
 if clock_timestamp()<q.occurrence_date::timestamp at time zone 'Africa/Cairo' or clock_timestamp()>=v_expiry then raise exception 'This attendance code is not active yet or has expired.'; end if;
 return (to_jsonb(s)-'qr_code')||jsonb_build_object('qr_code',q.token,'occurrence_date',q.occurrence_date,'session_date',q.occurrence_date,'session_end_date',q.occurrence_date+(s.session_end_date-s.session_date),'expires_at',v_expiry,'service_title',svc.title,'service_date',svc.date,'service_time',svc.time);
end$function$;

CREATE OR REPLACE FUNCTION public.manage_attendance_qr(p_session uuid, p_date date DEFAULT NULL::date, p_action text DEFAULT 'get'::text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
declare s attendance_sessions; q attendance_qr_codes; day date; v_expiry timestamptz;
begin
 if not public.is_active_member() or not(public.has_permission('services.edit') or public.has_permission('reports.view')) then raise exception 'Attendance management permission required' using errcode='42501'; end if;
 if p_action not in ('get','rotate','revoke','close') then raise exception 'Invalid QR action'; end if;
 select * into strict s from attendance_sessions where id=p_session for update;
 if p_action='close' then update attendance_sessions set active=false where id=s.id; update attendance_qr_codes set revoked=true,updated_at=clock_timestamp() where session_id=s.id; return jsonb_build_object('closed',true); end if;
 if not s.active then raise exception 'This attendance session is closed.'; end if;
 day:=coalesce(p_date,s.session_date);
 if not attendance_occurrence_valid(s,day) then raise exception 'This code is not valid for this occurrence.'; end if;
 v_expiry:=least(s.expires_at,((day+(s.session_end_date-s.session_date)+s.end_time) at time zone 'Africa/Cairo')+interval '6 hours');
 if v_expiry<=clock_timestamp() then raise exception 'This attendance code is not active yet or has expired.'; end if;
 insert into attendance_qr_codes(session_id,occurrence_date) values(s.id,day) on conflict do nothing;
 if p_action='rotate' then update attendance_qr_codes set token=encode(uuid_send(gen_random_uuid())||uuid_send(gen_random_uuid()),'hex'),revoked=false,version=version+1,updated_at=clock_timestamp() where session_id=s.id and occurrence_date=day; end if;
 if p_action='revoke' then update attendance_qr_codes set revoked=true,updated_at=clock_timestamp() where session_id=s.id and occurrence_date=day; end if;
 select * into q from attendance_qr_codes where session_id=s.id and occurrence_date=day;
 return jsonb_build_object('qr_code',q.token,'occurrence_date',day,'revoked',q.revoked,'version',q.version,'expires_at',v_expiry);
end$function$;

-- 2: function permissions. Before the migration, only these trigger functions
-- were executable by PUBLIC/anon; every other grant is unchanged.
grant execute on function public.handle_updated_at(), public.validate_rehearsal_schedule(),
  public.protect_fixed_weekly_service(), public.guard_attendance_session_schedule() to public, anon;
alter default privileges in schema public grant execute on functions to anon;

-- 1: invitations
drop trigger if exists guard_invitation_code_strength on public.invitations;
drop function if exists public.guard_invitation_code_strength();
drop policy if exists "Authorized users can read invitations" on public.invitations;
create policy "Authorized users can manage invitations" on public.invitations for all to authenticated
  using (has_permission('invitations.manage')) with check (has_permission('invitations.manage'));
grant insert, update, delete, truncate on public.invitations, public.invitation_worship_roles to anon, authenticated;

notify pgrst, 'reload schema';
commit;
