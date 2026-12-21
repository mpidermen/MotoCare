create or replace function public.ubah_jenis_servis(
  p_aturan_id bigint,
  p_motor_id uuid,
  p_jenis_baru text,
  p_interval_km integer
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_jenis_lama text;
begin
  if auth.uid() is null then
    raise exception 'Sesi pengguna tidak valid.';
  end if;
  if p_jenis_baru is null or length(btrim(p_jenis_baru)) = 0 then
    raise exception 'Nama jenis servis wajib diisi.';
  end if;
  if p_interval_km is null or p_interval_km <= 0 then
    raise exception 'Interval kilometer harus lebih dari 0.';
  end if;

  select a.jenis into v_jenis_lama
  from public.aturan_servis a
  where a.id = p_aturan_id
    and a.motor_id = p_motor_id
    and a.user_id = auth.uid()
  for update;

  if v_jenis_lama is null then
    raise exception 'Aturan servis tidak ditemukan.';
  end if;

  update public.aturan_servis
  set jenis = btrim(p_jenis_baru),
      interval_km = p_interval_km
  where id = p_aturan_id
    and motor_id = p_motor_id
    and user_id = auth.uid();

  update public.pengingat_servis
  set jenis = case when v_jenis_lama <> btrim(p_jenis_baru) then btrim(p_jenis_baru) else jenis end,
      status_terakhir = null
  where motor_id = p_motor_id
    and user_id = auth.uid()
    and jenis = v_jenis_lama;

  if v_jenis_lama <> btrim(p_jenis_baru) then
    update public.riwayat_servis
    set jenis = btrim(p_jenis_baru)
    where motor_id = p_motor_id
      and user_id = auth.uid()
      and jenis = v_jenis_lama;
  end if;
end;
$$;

revoke all on function public.ubah_jenis_servis(bigint, uuid, text, integer) from public;
grant execute on function public.ubah_jenis_servis(bigint, uuid, text, integer) to authenticated;
