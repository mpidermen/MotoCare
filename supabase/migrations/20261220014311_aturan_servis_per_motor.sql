alter table public.aturan_servis
  add column if not exists motor_id uuid references public.motors(id) on delete cascade;

-- Assign existing user-level rules to the first motorcycle owned by each user.
update public.aturan_servis a
set motor_id = (
  select m.id from public.motors m
  where m.user_id = a.user_id
  order by m.created_at, m.id
  limit 1
)
where a.motor_id is null
  and exists (select 1 from public.motors m where m.user_id = a.user_id);

-- Remove the former one-rule-per-user uniqueness before copying to other motorcycles.
alter table public.aturan_servis drop constraint if exists aturan_servis_user_id_jenis_key;

-- Copy each user's existing settings to their other motorcycles.
insert into public.aturan_servis (user_id, motor_id, jenis, interval_km)
select a.user_id, m.id, a.jenis, a.interval_km
from public.aturan_servis a
join public.motors m on m.user_id = a.user_id
where a.motor_id is not null
  and m.id <> a.motor_id;

-- Ensure each motorcycle has the standard entries where they were not already configured.
insert into public.aturan_servis (user_id, motor_id, jenis, interval_km)
select m.user_id, m.id, d.jenis, d.interval_km
from public.motors m
cross join (values
  ('Ganti Oli Mesin', 3000),
  ('Ganti Oli Gardan', 8000),
  ('Servis CVT', 8000),
  ('Ganti Busi', 12000)
) as d(jenis, interval_km)
where not exists (
  select 1 from public.aturan_servis a
  where a.motor_id = m.id and a.jenis = d.jenis
);

create unique index if not exists aturan_servis_motor_id_jenis_key
  on public.aturan_servis (motor_id, jenis)
  where motor_id is not null;

drop policy if exists aturan_select_own on public.aturan_servis;
create policy aturan_select_own on public.aturan_servis
for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists aturan_insert_own on public.aturan_servis;
create policy aturan_insert_own on public.aturan_servis
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and motor_id is not null
  and exists (
    select 1 from public.motors m
    where m.id = motor_id and m.user_id = (select auth.uid())
  )
);

drop policy if exists aturan_update_own on public.aturan_servis;
create policy aturan_update_own on public.aturan_servis
for update to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and motor_id is not null
  and exists (
    select 1 from public.motors m
    where m.id = motor_id and m.user_id = (select auth.uid())
  )
);

drop policy if exists aturan_delete_own on public.aturan_servis;
create policy aturan_delete_own on public.aturan_servis
for delete to authenticated
using ((select auth.uid()) = user_id);

comment on column public.aturan_servis.motor_id is 'Motor yang memiliki aturan jenis servis dan interval kilometer ini.';
