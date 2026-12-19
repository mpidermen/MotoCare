-- Migration: device_push_tokens
-- Menyimpan Expo Push Token untuk setiap akun/perangkat.
-- RLS memastikan pengguna hanya dapat mengelola token miliknya sendiri.

create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists device_push_tokens_user_id_idx
  on public.device_push_tokens (user_id);

alter table public.device_push_tokens enable row level security;

drop policy if exists "Users can view their own push tokens"
  on public.device_push_tokens;
create policy "Users can view their own push tokens"
  on public.device_push_tokens
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own push tokens"
  on public.device_push_tokens;
create policy "Users can insert their own push tokens"
  on public.device_push_tokens
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own push tokens"
  on public.device_push_tokens;
create policy "Users can update their own push tokens"
  on public.device_push_tokens
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own push tokens"
  on public.device_push_tokens;
create policy "Users can delete their own push tokens"
  on public.device_push_tokens
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.device_push_tokens from anon;
grant select, insert, update, delete
  on public.device_push_tokens to authenticated;
grant all on public.device_push_tokens to service_role;
