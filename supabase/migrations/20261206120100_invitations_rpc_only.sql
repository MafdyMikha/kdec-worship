-- H2: Invitations may only be created, cancelled or renewed through the
-- admin_create_invitation / admin_cancel_invitation / admin_renew_invitation
-- functions. Those functions enforce "only a Super Admin can invite an Admin",
-- validate the email and roles, and fix the 7-day expiry.
--
-- Before this migration the table policy was FOR ALL, so anyone holding
-- invitations.manage could insert or edit rows directly and mint an
-- Admin-level invitation with any code and any expiry.
--
-- Safe to run more than once. No visible change: the app already writes only
-- through the functions above and reads with a plain SELECT.

begin;

drop policy if exists "Authorized users can manage invitations" on public.invitations;
drop policy if exists "Authorized users can read invitations" on public.invitations;
create policy "Authorized users can read invitations" on public.invitations
  for select to authenticated
  using (public.has_permission('invitations.manage'));

revoke insert, update, delete, truncate on public.invitations from anon, authenticated;
revoke insert, update, delete, truncate on public.invitation_worship_roles from anon, authenticated;

-- New invitation codes must be long random hex (the app sends 32 hex chars,
-- 128 bits). Checked on INSERT only so existing invitations keep working.
create or replace function public.guard_invitation_code_strength()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.code is null or new.code !~ '^[0-9A-Fa-f]{32,128}$' then
    raise exception 'Invitation codes must be at least 32 random hex characters' using errcode = '22023';
  end if;
  return new;
end $$;
revoke all on function public.guard_invitation_code_strength() from public, anon, authenticated;

drop trigger if exists guard_invitation_code_strength on public.invitations;
create trigger guard_invitation_code_strength
  before insert on public.invitations
  for each row execute function public.guard_invitation_code_strength();

commit;
