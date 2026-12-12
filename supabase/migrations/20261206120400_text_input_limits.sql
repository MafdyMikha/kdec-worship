-- M6: Database-side limits on user-entered text.
--
-- The forms limit input, but someone calling the database directly could save
-- megabytes of text or junk in a phone number. These triggers reject values
-- that are too long, and phone numbers with characters other than digits,
-- spaces, + - ( ) and dots (Arabic digits are allowed).
--
-- Each value is checked only when it is inserted or changed, so existing rows
-- never block an unrelated edit. Limits (characters):
--   announcements: title 200, content 10000
--   events:        title/title_ar 200, description/description_ar 10000, location 300
--   profiles:      name 120, phone/whatsapp 32, notes 2000
-- Safe to run more than once.

begin;

create or replace function public.check_text_limit(p_value text, p_old text, p_is_insert boolean, p_max integer, p_label text)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  if p_value is not null and (p_is_insert or p_value is distinct from p_old) and char_length(p_value) > p_max then
    raise exception '% must be % characters or fewer', p_label, p_max using errcode = '22001';
  end if;
end $$;

create or replace function public.guard_announcement_text()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare ins boolean := tg_op = 'INSERT';
begin
  perform public.check_text_limit(new.title, case when ins then null else old.title end, ins, 200, 'Title');
  perform public.check_text_limit(new.content, case when ins then null else old.content end, ins, 10000, 'Message');
  return new;
end $$;

create or replace function public.guard_event_text()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare ins boolean := tg_op = 'INSERT';
begin
  perform public.check_text_limit(new.title, case when ins then null else old.title end, ins, 200, 'Title');
  perform public.check_text_limit(new.title_ar, case when ins then null else old.title_ar end, ins, 200, 'Arabic title');
  perform public.check_text_limit(new.description, case when ins then null else old.description end, ins, 10000, 'Description');
  perform public.check_text_limit(new.description_ar, case when ins then null else old.description_ar end, ins, 10000, 'Arabic description');
  perform public.check_text_limit(new.location, case when ins then null else old.location end, ins, 300, 'Location');
  return new;
end $$;

create or replace function public.guard_profile_text()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare ins boolean := tg_op = 'INSERT';
begin
  perform public.check_text_limit(new.name, case when ins then null else old.name end, ins, 120, 'Name');
  perform public.check_text_limit(new.phone, case when ins then null else old.phone end, ins, 32, 'Phone');
  perform public.check_text_limit(new.whatsapp, case when ins then null else old.whatsapp end, ins, 32, 'WhatsApp number');
  perform public.check_text_limit(new.notes, case when ins then null else old.notes end, ins, 2000, 'Notes');
  if (ins or new.phone is distinct from old.phone) and coalesce(new.phone, '') !~ '^[-0-9٠-٩۰-۹+() .]*$' then
    raise exception 'Phone may contain only digits, spaces and + - ( ) .' using errcode = '22023';
  end if;
  if (ins or new.whatsapp is distinct from old.whatsapp) and coalesce(new.whatsapp, '') !~ '^[-0-9٠-٩۰-۹+() .]*$' then
    raise exception 'WhatsApp number may contain only digits, spaces and + - ( ) .' using errcode = '22023';
  end if;
  return new;
end $$;

revoke all on function public.check_text_limit(text, text, boolean, integer, text),
  public.guard_announcement_text(), public.guard_event_text(), public.guard_profile_text()
  from public, anon, authenticated;
-- The triggers run with the editor's rights and call this pure helper.
grant execute on function public.check_text_limit(text, text, boolean, integer, text) to authenticated, service_role;

drop trigger if exists guard_announcement_text on public.announcements;
create trigger guard_announcement_text before insert or update on public.announcements
  for each row execute function public.guard_announcement_text();

drop trigger if exists guard_event_text on public.events;
create trigger guard_event_text before insert or update on public.events
  for each row execute function public.guard_event_text();

drop trigger if exists guard_profile_text on public.profiles;
create trigger guard_profile_text before insert or update on public.profiles
  for each row execute function public.guard_profile_text();

commit;
