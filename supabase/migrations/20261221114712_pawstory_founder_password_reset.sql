-- MyPawStory founder recovery. Run this entire file in the site's Supabase SQL Editor.
-- A new request replaces the previous digest for that founder. No raw links are stored.
begin;

create table if not exists public.admin_password_resets (
  email text primary key references public.admin_credentials(email) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
alter table public.admin_password_resets enable row level security;
revoke all on public.admin_password_resets from public, anon, authenticated, service_role;
grant select, insert, update on public.admin_password_resets to service_role;

-- Keep admin_credentials read/insert only for the app. The private routine is the
-- only path for a reset to replace a password. Both writes commit or roll back together.
create schema if not exists pawstory_founder;
revoke all on schema pawstory_founder from public, anon, authenticated;
grant usage on schema pawstory_founder to service_role;

create or replace function pawstory_founder.redeem_reset(
  p_email text, p_token_hash text, p_password_hash text
) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.admin_password_resets
    where email = p_email and token_hash = p_token_hash and expires_at > clock_timestamp();
  if not found then
    return false;
  end if;

  update public.admin_credentials set password_hash = p_password_hash where email = p_email;
  return found;
end;
$$;
revoke all on function pawstory_founder.redeem_reset(text, text, text) from public, anon, authenticated;
grant execute on function pawstory_founder.redeem_reset(text, text, text) to service_role;

-- PostgREST sees only this restricted invoker. Keep pawstory_founder outside the exposed schemas.
create or replace function public.redeem_admin_password_reset(
  p_email text, p_token_hash text, p_password_hash text
) returns boolean
language sql security invoker set search_path = ''
as $$
  select pawstory_founder.redeem_reset(p_email, p_token_hash, p_password_hash);
$$;
revoke all on function public.redeem_admin_password_reset(text, text, text) from public, anon, authenticated;
grant execute on function public.redeem_admin_password_reset(text, text, text) to service_role;

notify pgrst, 'reload schema';
commit;

select 'MyPawStory password reset ready' as status;
