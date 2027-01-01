-- Profile photos, each in a folder named after its owner, which erase-account
-- deletes. The bucket is public, so a photo shows without a signed link, but
-- only to who knows its address: names are random and nobody can list them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users can list their own photo"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can upload their own photo"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete their own photo"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

alter table public.profiles
  add column avatar_path text check (
    split_part(avatar_path, '/', 1) = id::text
    and char_length(avatar_path) <= 200
  );
