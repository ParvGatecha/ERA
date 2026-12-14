-- ==============================================================================
-- ERA Migration 001: Core Tables, Row Level Security (RLS), and Integrity RPCs
-- ==============================================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. PROFILES
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  username text unique,
  avatar_url text,
  credits integer not null default 3 check (credits >= 0),
  subscription_plan text not null default 'free'
    check (subscription_plan in ('free', 'starter', 'premium', 'era_plus')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. TEMPLATES
-- ------------------------------------------------------------------------------
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  category text not null,
  preview_image text not null,
  prompt_template text not null,
  credit_cost integer not null default 1 check (credit_cost > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. TRANSFORMATIONS
-- ------------------------------------------------------------------------------
create table if not exists public.transformations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  template_id uuid not null references public.templates(id) on delete restrict,
  original_image_path text,
  generated_image_path text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed', 'awaiting_provider')),
  generation_cost integer not null default 1 check (generation_cost >= 0),
  aspect_ratio text not null default '3:4'
    check (aspect_ratio in ('3:4', '4:5', '9:16', '1:1')),
  intensity integer not null default 75
    check (intensity between 1 and 100),
  finish text not null default 'Editorial Raw',
  likeness_permission_confirmed boolean not null default false,
  training_opt_out boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_transformations_user_created
  on public.transformations(user_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 4. GENERATION JOBS
-- ------------------------------------------------------------------------------
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  transformation_id uuid not null references public.transformations(id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_generation_jobs_user_created
  on public.generation_jobs(user_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 5. TRANSACTIONS
-- ------------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount >= 0),
  credits integer not null check (credits > 0),
  payment_provider text not null,
  payment_reference text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_created
  on public.transactions(user_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 6. SAVED COLLECTIONS
-- ------------------------------------------------------------------------------
create table if not exists public.saved_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ------------------------------------------------------------------------------
-- 7. COLLECTION ITEMS
-- ------------------------------------------------------------------------------
create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.saved_collections(id) on delete cascade,
  transformation_id uuid not null references public.transformations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (collection_id, transformation_id)
);

-- ==============================================================================
-- SECURITY TRIGGERS & ATOMIC CREDIT FUNCTIONS
-- ==============================================================================

-- Automatically create a profile & default collection when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_username text;
begin
  derived_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'creator_' || substr(new.id::text, 1, 8)
  );

  insert into public.profiles (id, email, username, avatar_url, credits, subscription_plan)
  values (
    new.id,
    coalesce(new.email, ''),
    derived_username || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data ->> 'avatar_url',
    3,
    'free'
  )
  on conflict (id) do nothing;

  insert into public.saved_collections (user_id, name)
  values (new.id, 'Favorites')
  on conflict (user_id, name) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent users from modifying credits or subscription_plan via client/anon JWT
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
     and current_user <> 'postgres' then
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

drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- Atomic credit deduction (callable only by service_role)
create or replace function public.deduct_user_credits(p_user_id uuid, p_amount integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining integer;
begin
  if p_amount <= 0 then
    raise exception 'Deduction amount must be positive';
  end if;

  update public.profiles
  set credits = credits - p_amount
  where id = p_user_id
    and credits >= p_amount
  returning credits into remaining;

  if not found then
    raise exception 'INSUFFICIENT_CREDITS' using errcode = 'P0001';
  end if;

  return remaining;
end;
$$;

revoke all on function public.deduct_user_credits(uuid, integer) from public, anon, authenticated;
grant execute on function public.deduct_user_credits(uuid, integer) to service_role;

-- Atomic credit refund (callable only by service_role)
create or replace function public.refund_user_credits(p_user_id uuid, p_amount integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_credits integer;
begin
  if p_amount <= 0 then
    raise exception 'Refund amount must be positive';
  end if;

  update public.profiles
  set credits = credits + p_amount
  where id = p_user_id
  returning credits into updated_credits;

  return updated_credits;
end;
$$;

revoke all on function public.refund_user_credits(uuid, integer) from public, anon, authenticated;
grant execute on function public.refund_user_credits(uuid, integer) to service_role;

-- Atomically mark a pending transaction completed & grant credits/plan (service_role only)
create or replace function public.apply_completed_transaction(
  p_payment_reference text,
  p_new_plan text default null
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
  set status = 'completed'
  where payment_reference = p_payment_reference
    and status = 'pending'
  returning * into tx;

  if not found then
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

revoke all on function public.apply_completed_transaction(text, text) from public, anon, authenticated;
grant execute on function public.apply_completed_transaction(text, text) to service_role;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

alter table public.profiles enable row level security;
alter table public.templates enable row level security;
alter table public.transformations enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.transactions enable row level security;
alter table public.saved_collections enable row level security;
alter table public.collection_items enable row level security;

-- PROFILES: users read & update only their own profile (credits/plan guarded by trigger)
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- TEMPLATES: public read-only catalog of active templates
create policy "templates_select_active"
  on public.templates for select
  to anon, authenticated
  using (is_active = true);

-- TRANSFORMATIONS: strict owner-only CRUD
create policy "transformations_select_own"
  on public.transformations for select
  to authenticated
  using (auth.uid() = user_id);

create policy "transformations_insert_own"
  on public.transformations for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "transformations_update_own"
  on public.transformations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "transformations_delete_own"
  on public.transformations for delete
  to authenticated
  using (auth.uid() = user_id);

-- GENERATION JOBS: users read their own job status; mutations performed server-side
create policy "generation_jobs_select_own"
  on public.generation_jobs for select
  to authenticated
  using (auth.uid() = user_id);

-- TRANSACTIONS: users read their own history; inserts/updates strictly server-side
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using (auth.uid() = user_id);

-- SAVED COLLECTIONS: strict owner-only CRUD
create policy "saved_collections_all_own"
  on public.saved_collections for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- COLLECTION ITEMS: user must own BOTH the collection and the transformation
create policy "collection_items_all_own"
  on public.collection_items for all
  to authenticated
  using (
    exists (
      select 1 from public.saved_collections sc
      where sc.id = collection_id and sc.user_id = auth.uid()
    )
    and exists (
      select 1 from public.transformations t
      where t.id = transformation_id and t.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.saved_collections sc
      where sc.id = collection_id and sc.user_id = auth.uid()
    )
    and exists (
      select 1 from public.transformations t
      where t.id = transformation_id and t.user_id = auth.uid()
    )
  );
