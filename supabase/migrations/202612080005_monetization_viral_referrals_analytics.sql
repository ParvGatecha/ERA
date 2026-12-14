-- ==============================================================================
-- ERA Migration 005: Monetization, Razorpay Webhooks, Public Shares, Referrals & Analytics
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PROFILES: Introductory Credit (1), Referral Code & Attribution
-- ------------------------------------------------------------------------------
alter table public.profiles
  alter column credits set default 1;

alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references public.profiles(id) on delete set null;

-- Backfill referral codes for any existing profiles
update public.profiles
set referral_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
where referral_code is null;

-- ------------------------------------------------------------------------------
-- 2. TEMPLATES & COLLECTIONS: Exclusive / Premium Flags for ERA Plus
-- ------------------------------------------------------------------------------
alter table public.templates
  add column if not exists is_exclusive boolean not null default false;

update public.templates
set is_exclusive = true
where slug in ('futuristic', 'fantasy');

alter table public.saved_collections
  add column if not exists is_premium boolean not null default false;

-- Update handle_new_user to grant 1 introductory credit & generate referral_code
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_username text;
  generated_ref text;
begin
  derived_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'creator_' || substr(new.id::text, 1, 8)
  );

  generated_ref := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.profiles (
    id,
    email,
    username,
    avatar_url,
    credits,
    subscription_plan,
    referral_code
  )
  values (
    new.id,
    coalesce(new.email, ''),
    derived_username || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data ->> 'avatar_url',
    1,
    'free',
    generated_ref
  )
  on conflict (id) do nothing;

  insert into public.saved_collections (user_id, name, is_premium)
  values (new.id, 'Favorites', false)
  on conflict (user_id, name) do nothing;

  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 3. TRANSACTIONS & WEBHOOK IDEMPOTENCY
-- ------------------------------------------------------------------------------
alter table public.transactions
  add column if not exists plan_id text,
  add column if not exists provider_order_id text unique,
  add column if not exists provider_payment_id text unique,
  add column if not exists failure_reason text;

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  processed_at timestamptz not null default now(),
  unique (provider, event_id)
);

alter table public.payment_webhook_events enable row level security;

create or replace function public.apply_completed_transaction(
  p_payment_reference text,
  p_new_plan text default null,
  p_provider_payment_id text default null
)
returns public.transactions
language plpgsql
security definer
set search_path = ''
as $$
declare
  tx public.transactions;
begin
  update public.transactions
  set
    status = 'completed',
    provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id)
  where payment_reference = p_payment_reference
    and status = 'pending'
  returning * into tx;

  if not found then
    -- Check if already completed (idempotent webhook/verify protection)
    select * into tx
    from public.transactions
    where payment_reference = p_payment_reference
      and status = 'completed';

    if found then
      return tx;
    end if;

    raise exception 'TRANSACTION_NOT_PENDING_OR_MISSING' using errcode = 'P0002';
  end if;

  update public.profiles
  set
    credits = credits + tx.credits,
    subscription_plan = coalesce(p_new_plan, subscription_plan)
  where id = tx.user_id;

  return tx;
end;
$$;

revoke all on function public.apply_completed_transaction(text, text, text) from public, anon, authenticated;
grant execute on function public.apply_completed_transaction(text, text, text) to service_role;

-- ------------------------------------------------------------------------------
-- 4. OPT-IN VIRAL PUBLIC SHARES (Generated Images Only — Never Originals)
-- ------------------------------------------------------------------------------
create table if not exists public.public_shares (
  id uuid primary key default gen_random_uuid(),
  share_slug text not null unique,
  transformation_id uuid not null unique references public.transformations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  template_id uuid not null references public.templates(id) on delete restrict,
  public_image_path text not null,
  is_active boolean not null default true,
  view_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_public_shares_slug
  on public.public_shares(share_slug) where is_active = true;

alter table public.public_shares enable row level security;

create policy "public_shares_select_active"
  on public.public_shares for select
  to anon, authenticated
  using (is_active = true);

create policy "public_shares_owner_manage"
  on public.public_shares for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Public read-only bucket strictly for opt-in shared generated portraits
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'era-public-shares',
  'era-public-shares',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "public_shares_bucket_select"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'era-public-shares');

-- ------------------------------------------------------------------------------
-- 5. REFERRAL SYSTEM (Attribution, Qualifying Action & Abuse Prevention)
-- ------------------------------------------------------------------------------
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null unique references public.profiles(id) on delete cascade,
  referral_code text not null,
  status text not null default 'pending'
    check (status in ('pending', 'qualified', 'rejected')),
  reward_credits integer not null default 2 check (reward_credits >= 0),
  qualifying_transformation_id uuid references public.transformations(id) on delete set null,
  signup_ip_hash text,
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  check (referrer_id <> referred_user_id)
);

create index if not exists idx_referrals_referrer
  on public.referrals(referrer_id, created_at desc);

alter table public.referrals enable row level security;

create policy "referrals_select_involved"
  on public.referrals for select
  to authenticated
  using (auth.uid() = referrer_id or auth.uid() = referred_user_id);

create or replace function public.qualify_referral_reward(
  p_referred_user_id uuid,
  p_qualifying_transformation_id uuid default null,
  p_reward_credits integer default 2
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  ref_row public.referrals;
begin
  update public.referrals
  set
    status = 'qualified',
    reward_credits = p_reward_credits,
    qualifying_transformation_id = p_qualifying_transformation_id,
    qualified_at = now()
  where referred_user_id = p_referred_user_id
    and status = 'pending'
  returning * into ref_row;

  if not found then
    return false;
  end if;

  update public.profiles
  set credits = credits + p_reward_credits
  where id = ref_row.referrer_id;

  return true;
end;
$$;

revoke all on function public.qualify_referral_reward(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.qualify_referral_reward(uuid, uuid, integer) to service_role;

-- ------------------------------------------------------------------------------
-- 6. INTERNAL ANALYTICS EVENTS (Mirrors PostHog for Admin Dashboard)
-- ------------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  user_id uuid references public.profiles(id) on delete set null,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_name_created
  on public.analytics_events(event_name, created_at desc);

alter table public.analytics_events enable row level security;
