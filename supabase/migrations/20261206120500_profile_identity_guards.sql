-- L5 / L8: Close two small gaps on public.profiles.
--
-- L5: A member could change the contact email on their own profile row from the
--     browser console (the app shows it read-only). The login email is not
--     affected, but the shown/contact email could be made to differ from it.
-- L8: Privileged fields (access level, admin flag, role, status...) were
--     protected on UPDATE only. Direct INSERTs from the browser could set them
--     if a login ever existed without a profile.
--
-- Accounts are created by the sign-up trigger and edited by admin_update_user;
-- both keep working. The app never writes these fields directly.
-- Safe to run more than once.

begin;

create or replace function public.protect_profile_identity()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  -- Database-side workflows (sign-up trigger, SQL editor, service role) have no
  -- browser user; the admin workflow sets app.admin_user_update for its update.
  if auth.uid() is null or coalesce(current_setting('app.admin_user_update', true), '') = '1' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.email is distinct from old.email then
    raise exception 'The account email cannot be changed here' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' and (
    coalesce(new.access_level, 'member') <> 'member' or coalesce(new.is_admin, false)
    or coalesce(new.status, 'inactive') <> 'inactive'
  ) then
    raise exception 'New profiles must start as inactive members' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.protect_profile_identity() from public, anon, authenticated;

drop trigger if exists protect_profile_identity on public.profiles;
create trigger protect_profile_identity before insert or update on public.profiles
  for each row execute function public.protect_profile_identity();

commit;
