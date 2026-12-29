-- LOKA DZ media storage: separate buckets and per-user upload boundaries.
-- Run after migrations 0001 and 0002 in the Supabase SQL Editor.

alter table public.loka_listings
  add column if not exists image_urls text[] not null default '{}';

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
  ('loka-avatars','loka-avatars',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']),
  ('loka-listing-images','loka-listing-images',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']),
  ('loka-chat-files','loka-chat-files',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set
  public=excluded.public,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

-- Public can display profile and product images. Upload, replace and delete
-- are restricted to the authenticated LOKA account's own folder.
drop policy if exists "LOKA public reads avatars" on storage.objects;
create policy "LOKA public reads avatars" on storage.objects for select
using (bucket_id='loka-avatars');

drop policy if exists "LOKA users upload own avatar" on storage.objects;
create policy "LOKA users upload own avatar" on storage.objects for insert to authenticated
with check (bucket_id='loka-avatars'
  and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

drop policy if exists "LOKA users update own avatar" on storage.objects;
create policy "LOKA users update own avatar" on storage.objects for update to authenticated
using (bucket_id='loka-avatars' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka')
with check (bucket_id='loka-avatars' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

drop policy if exists "LOKA users delete own avatar" on storage.objects;
create policy "LOKA users delete own avatar" on storage.objects for delete to authenticated
using (bucket_id='loka-avatars' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

drop policy if exists "LOKA public reads listing images" on storage.objects;
create policy "LOKA public reads listing images" on storage.objects for select
using (bucket_id='loka-listing-images');

drop policy if exists "LOKA users upload own listing images" on storage.objects;
create policy "LOKA users upload own listing images" on storage.objects for insert to authenticated
with check (bucket_id='loka-listing-images'
  and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

drop policy if exists "LOKA users update own listing images" on storage.objects;
create policy "LOKA users update own listing images" on storage.objects for update to authenticated
using (bucket_id='loka-listing-images' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka')
with check (bucket_id='loka-listing-images' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

drop policy if exists "LOKA users delete own listing images" on storage.objects;
create policy "LOKA users delete own listing images" on storage.objects for delete to authenticated
using (bucket_id='loka-listing-images' and (storage.foldername(name))[1]=auth.uid()::text
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

-- Chat files remain private: only participants of the linked conversation can read.
drop policy if exists "LOKA participants read chat files" on storage.objects;
create policy "LOKA participants read chat files" on storage.objects for select to authenticated
using (bucket_id='loka-chat-files'
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka'
  and exists (
    select 1 from public.loka_conversations c
    where c.id::text=(storage.foldername(name))[1]
      and auth.uid() in (c.buyer_id,c.seller_id)
  ));

drop policy if exists "LOKA participants upload chat files" on storage.objects;
create policy "LOKA participants upload chat files" on storage.objects for insert to authenticated
with check (bucket_id='loka-chat-files'
  and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka'
  and exists (
    select 1 from public.loka_conversations c
    where c.id::text=(storage.foldername(name))[1]
      and auth.uid() in (c.buyer_id,c.seller_id)
  ));
