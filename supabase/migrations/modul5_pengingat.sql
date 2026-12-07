-- =====================================================================
-- MotoCare - Modul 5: tabel pengingat servis (notifikasi lokal)
-- Cara pakai: Supabase Dashboard > SQL Editor > New query > tempel seluruh isi file ini > Run.
-- Aman dijalankan ulang (IF NOT EXISTS / DROP ... IF EXISTS). Tidak mengubah tabel lama.
-- Isi yang sama juga sudah ditambahkan di bagian 5 supabase/schema.sql.
--
-- Mengapa tabel baru? Konfigurasi pengingat (motor mana, jenis servis, jadwal, aktif/nonaktif)
-- belum punya tempat di tabel yang ada (motors, riwayat_servis, aturan_servis).
-- Notifikasi itu sendiri tetap dijadwalkan di HP; tabel ini hanya menyimpan pengaturannya.
-- =====================================================================

create table if not exists public.pengingat_servis (
  id               bigint generated always as identity primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  motor_id         uuid not null references public.motors (id) on delete cascade,
  jenis            text not null,
  -- 'waktu' = notifikasi pada tanggal/jam tertentu; 'km' = peringatan saat kilometer manual diperbarui
  tipe             text not null check (tipe in ('waktu', 'km')),
  -- tipe 'waktu': kapan notifikasi berikutnya; ulang_hari kosong = sekali saja
  waktu_pengingat  timestamptz,
  ulang_hari       integer check (ulang_hari is null or (ulang_hari > 0 and ulang_hari <= 365)),
  aktif            boolean not null default true,
  -- id notifikasi terjadwal di HP (dipakai untuk membatalkan / mengganti, supaya tidak dobel)
  notification_ids text[] not null default '{}',
  -- tipe 'km': status terakhir yang sudah diberi notifikasi ('segera' / 'perlu'), supaya tidak dobel
  status_terakhir  text check (status_terakhir is null or status_terakhir in ('segera', 'perlu')),
  created_at       timestamptz not null default now(),
  check (tipe = 'km' or waktu_pengingat is not null)
);

create index if not exists pengingat_servis_user_id_idx  on public.pengingat_servis (user_id);
create index if not exists pengingat_servis_motor_id_idx on public.pengingat_servis (motor_id);

-- Satu pengingat kilometer per (motor, jenis servis): mencegah pengingat ganda
create unique index if not exists pengingat_servis_km_unik
  on public.pengingat_servis (motor_id, jenis) where tipe = 'km';

alter table public.pengingat_servis enable row level security;

grant select, insert, update, delete on public.pengingat_servis to authenticated;

drop policy if exists "pengingat_select_own" on public.pengingat_servis;
drop policy if exists "pengingat_insert_own" on public.pengingat_servis;
drop policy if exists "pengingat_update_own" on public.pengingat_servis;
drop policy if exists "pengingat_delete_own" on public.pengingat_servis;

create policy "pengingat_select_own" on public.pengingat_servis for select to authenticated
  using ((select auth.uid()) = user_id);
-- Untuk INSERT / UPDATE, motor yang dituju juga harus milik pengguna yang sama
create policy "pengingat_insert_own" on public.pengingat_servis for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.motors m where m.id = motor_id and m.user_id = (select auth.uid()))
  );
create policy "pengingat_update_own" on public.pengingat_servis for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.motors m where m.id = motor_id and m.user_id = (select auth.uid()))
  );
create policy "pengingat_delete_own" on public.pengingat_servis for delete to authenticated
  using ((select auth.uid()) = user_id);
