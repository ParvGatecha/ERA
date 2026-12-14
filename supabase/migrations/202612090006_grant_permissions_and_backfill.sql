-- ==============================================================================
-- ERA Migration 006: Schema/Table Privilege Grants & Auth User Backfill
-- Fixes PostgreSQL 42501 ("permission denied for table ...") when RLS-enabled
-- tables are created without explicit default table grants for PostgREST roles.
-- ==============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Service role (server-side API routes & webhooks only)
grant all on all tables in schema public to postgres, service_role;
grant all on all sequences in schema public to postgres, service_role;
grant all on all routines in schema public to postgres, service_role;

alter default privileges in schema public
  grant all on tables to postgres, service_role;
alter default privileges in schema public
  grant all on sequences to postgres, service_role;
alter default privileges in schema public
  grant all on routines to postgres, service_role;

-- Public catalog & opt-in share pages (still protected by RLS policies)
grant select on public.templates to anon, authenticated;
grant select on public.public_shares to anon, authenticated;

-- Authenticated user-scoped tables (strictly filtered by RLS auth.uid() checks)
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.transformations to authenticated;
grant select on public.generation_jobs to authenticated;
grant select on public.transactions to authenticated;
grant select, insert, update, delete on public.saved_collections to authenticated;
grant select, insert, update, delete on public.collection_items to authenticated;
grant select, insert, delete on public.public_shares to authenticated;
grant select on public.referrals to authenticated;

-- Allow SQL Editor admin roles alongside service_role inside billing trigger
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    if new.credits is distinct from old.credits then
      raise exception 'Direct modification of credits is forbidden'
        using errcode = '42501';
    end if;
    if new.subscription_plan is distinct from old.subscription_plan then
      raise exception 'Direct modification of subscription_plan is forbidden'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- Backfill profiles & Favorites collections for any auth.users registered earlier
insert into public.profiles (
  id,
  email,
  username,
  avatar_url,
  credits,
  subscription_plan,
  referral_code
)
select
  u.id,
  coalesce(u.email, u.id::text || '@users.era.local'),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(split_part(coalesce(u.email, ''), '@', 1)), ''),
    'creator_' || substr(u.id::text, 1, 8)
  ) || '_' || substr(u.id::text, 1, 4),
  u.raw_user_meta_data ->> 'avatar_url',
  1,
  'free',
  upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
from auth.users u
on conflict (id) do nothing;

insert into public.saved_collections (user_id, name, is_premium)
select p.id, 'Favorites', false
from public.profiles p
on conflict (user_id, name) do nothing;
