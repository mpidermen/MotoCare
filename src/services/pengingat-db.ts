import { supabase } from '@/lib/supabase';
import { buatError } from '@/services/motocare-db';
import type { DataPengingat, JadwalPengingat, TipePengingat } from '@/data/motocare';

// MODUL 5: baca dan tulis konfigurasi pengingat servis ke tabel pengingat_servis (Supabase).
// Pola sama seperti motocare-db.ts: user_id diisi otomatis database dan dijaga RLS.

interface PengingatRow {
  id: number;
  motor_id: string;
  jenis: string;
  tipe: TipePengingat;
  waktu_pengingat: string | null;
  ulang_hari: number | null;
  aktif: boolean;
  notification_ids: string[];
  status_terakhir: 'segera' | 'perlu' | null;
}

const KOLOM = 'id, motor_id, jenis, tipe, waktu_pengingat, ulang_hari, aktif, notification_ids, status_terakhir';

const kePengingat = (r: PengingatRow): JadwalPengingat => ({
  id: r.id,
  motorId: r.motor_id,
  jenis: r.jenis,
  tipe: r.tipe,
  waktuPengingat: r.waktu_pengingat,
  ulangHari: r.ulang_hari,
  aktif: r.aktif,
  notificationIds: r.notification_ids ?? [],
  statusTerakhir: r.status_terakhir,
});

// Pesan khusus kalau tabel pengingat belum dibuat (SQL modul 5 belum dijalankan)
function galatPengingat(galat: { message: string; code?: string }): Error {
  if (galat.code === '23505') {
    return new Error('Pengingat kilometer untuk jenis servis ini sudah ada pada motor ini.');
  }
  if (galat.code === 'PGRST205' || galat.code === '42P01') {
    return new Error(
      'Tabel pengingat belum dibuat. Jalankan supabase/migrations/modul5_pengingat.sql di Supabase SQL Editor.',
    );
  }
  return buatError(galat);
}

export async function ambilPengingat(): Promise<JadwalPengingat[]> {
  const { data, error } = await supabase
    .from('pengingat_servis')
    .select(KOLOM)
    .order('created_at', { ascending: true })
    .returns<PengingatRow[]>();
  if (error) throw galatPengingat(error);
  return data.map(kePengingat);
}

export async function simpanPengingatBaru(data: DataPengingat): Promise<JadwalPengingat> {
  const { data: baris, error } = await supabase
    .from('pengingat_servis')
    .insert({
      motor_id: data.motorId,
      jenis: data.jenis,
      tipe: data.tipe,
      waktu_pengingat: data.tipe === 'waktu' ? data.waktuPengingat : null,
      ulang_hari: data.tipe === 'waktu' ? data.ulangHari : null,
      aktif: data.aktif,
    })
    .select(KOLOM)
    .single<PengingatRow>();
  if (error) throw galatPengingat(error);
  return kePengingat(baris);
}

// Ubah sebagian kolom (hanya yang diisi). Dipakai untuk edit form, id notifikasi, dan status km.
export interface PerubahanPengingat {
  jenis?: string;
  waktuPengingat?: string | null;
  ulangHari?: number | null;
  aktif?: boolean;
  notificationIds?: string[];
  statusTerakhir?: 'segera' | 'perlu' | null;
}

export async function perbaruiPengingat(id: number, ubah: PerubahanPengingat): Promise<void> {
  const nilai: Record<string, unknown> = {};
  if (ubah.jenis !== undefined) nilai.jenis = ubah.jenis;
  if (ubah.waktuPengingat !== undefined) nilai.waktu_pengingat = ubah.waktuPengingat;
  if (ubah.ulangHari !== undefined) nilai.ulang_hari = ubah.ulangHari;
  if (ubah.aktif !== undefined) nilai.aktif = ubah.aktif;
  if (ubah.notificationIds !== undefined) nilai.notification_ids = ubah.notificationIds;
  if (ubah.statusTerakhir !== undefined) nilai.status_terakhir = ubah.statusTerakhir;

  const { error } = await supabase.from('pengingat_servis').update(nilai).eq('id', id);
  if (error) throw galatPengingat(error);
}

export async function hapusPengingatDb(id: number): Promise<void> {
  const { error } = await supabase.from('pengingat_servis').delete().eq('id', id);
  if (error) throw galatPengingat(error);
}
