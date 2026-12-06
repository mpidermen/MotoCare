-- MotoCare: dokumentasi foto riwayat servis
-- Jalankan sekali di Supabase Dashboard > SQL Editor.
alter table public.riwayat_servis
  add column if not exists foto_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto-servis', 'foto-servis', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

drop policy if exists "foto_servis_select_own" on storage.objects;
drop policy if exists "foto_servis_insert_own" on storage.objects;
drop policy if exists "foto_servis_update_own" on storage.objects;
drop policy if exists "foto_servis_delete_own" on storage.objects;

create policy "foto_servis_select_own"
on storage.objects for select to authenticated
using (
  bucket_id = 'foto-servis'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "foto_servis_insert_own"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'foto-servis'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "foto_servis_update_own"
on storage.objects for update to authenticated
using (
  bucket_id = 'foto-servis'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'foto-servis'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "foto_servis_delete_own"
on storage.objects for delete to authenticated
using (
  bucket_id = 'foto-servis'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
