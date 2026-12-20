create table if not exists public.notifikasi_pengguna (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  judul text not null,
  isi text not null,
  data jsonb not null default '{}'::jsonb,
  dibuat_pada timestamptz not null default now(),
  dibaca_pada timestamptz
);
create index if not exists notifikasi_pengguna_user_created_idx on public.notifikasi_pengguna (user_id, dibuat_pada desc);
alter table public.notifikasi_pengguna enable row level security;
drop policy if exists "notifikasi_select_own" on public.notifikasi_pengguna;
create policy "notifikasi_select_own" on public.notifikasi_pengguna for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "notifikasi_update_own" on public.notifikasi_pengguna;
create policy "notifikasi_update_own" on public.notifikasi_pengguna for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "notifikasi_delete_own" on public.notifikasi_pengguna;
create policy "notifikasi_delete_own" on public.notifikasi_pengguna for delete to authenticated using ((select auth.uid()) = user_id);
comment on table public.notifikasi_pengguna is 'Kotak masuk notifikasi MotoCare per pengguna. Penulisan dilakukan Edge Function dengan service role.';
