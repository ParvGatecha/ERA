-- ==============================================================================
-- ERA Migration 002: Private Storage Buckets & Per-User Path Policies
-- Separate private buckets & paths:
--   1) era-originals/{user_id}/{transformation_id}.{ext}
--   2) era-generated/{user_id}/{transformation_id}.{ext}
--   3) era-avatars/{user_id}/avatar.{ext}
-- ==============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'era-originals',
    'era-originals',
    false,
    15728640, -- 15 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'era-generated',
    'era-generated',
    false,
    20971520, -- 20 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'era-avatars',
    'era-avatars',
    false,
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Helper: first path folder segment must match auth.uid()
-- Original uploads: owner can read, upload, delete their own folder
create policy "originals_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'era-originals'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "originals_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'era-originals'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "originals_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'era-originals'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Generated images: owner can read & delete; inserts performed by service_role worker
create policy "generated_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'era-generated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "generated_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'era-generated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- User avatars: owner can read, upload, update, delete their own avatar folder
create policy "avatars_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'era-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'era-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'era-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'era-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
