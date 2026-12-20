import { supabase } from '@/lib/supabase';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  cariIkon,
  aturanServis,
  type AturanServis,
  type DataMotor,
  type DataServis,
  type Motor,
  type RiwayatServis,
} from '@/data/motocare';

// CODELAB 5: semua pembacaan dan penulisan data MotoCare ke Supabase (PostgreSQL) ada di file ini.
// Context (motocare-context.tsx) yang memanggil fungsi-fungsi ini; halaman tidak langsung ke database.
//
// Keamanan: kolom user_id diisi otomatis database (DEFAULT auth.uid()) dan Row Level Security
// (supabase/schema.sql) hanya mengizinkan pengguna membaca/mengubah baris miliknya sendiri.
// Jadi tidak perlu menulis filter user_id di sini.

// ---------- Bentuk baris di database (snake_case) ----------

interface MotorRow {
  id: string;
  nama: string;
  merek: string;
  model: string | null;
  kilometer_saat_ini: number;
}

interface RiwayatRow {
  id: number;
  motor_id: string;
  jenis: string;
  tanggal: string; // 'YYYY-MM-DD'
  kilometer: number;
  catatan: string;
  foto_path: string | null;
}

interface AturanRow {
  id: number;
  motor_id: string | null;
  jenis: string;
  interval_km: number;
}

// ---------- Pengubah baris database <-> tipe aplikasi (camelCase) ----------

const keMotor = (r: MotorRow): Motor => ({
  id: r.id,
  nama: r.nama,
  merek: r.merek,
  model: r.model ?? undefined,
  kilometerSaatIni: r.kilometer_saat_ini,
});

const keRiwayat = (r: RiwayatRow): RiwayatServis => ({
  id: r.id,
  motorId: r.motor_id,
  jenis: r.jenis,
  tanggal: r.tanggal,
  kilometer: r.kilometer,
  catatan: r.catatan,
  fotoPath: r.foto_path,
});

const keAturan = (r: AturanRow): AturanServis => ({
  id: r.id,
  motorId: r.motor_id ?? undefined,
  jenis: r.jenis,
  intervalKm: r.interval_km,
  ikon: cariIkon(r.jenis),
});

// ---------- Penanganan error ----------

export interface GalatSupabase {
  message: string;
  code?: string;
}

// Mengubah error Supabase/PostgreSQL menjadi pesan yang mudah dipahami
export function buatError(galat: GalatSupabase): Error {
  const pesan = galat.message.toLowerCase();

  if (galat.code === 'PGRST205' || galat.code === '42P01' || pesan.includes('schema cache')) {
    return new Error('Tabel database belum dibuat. Jalankan supabase/schema.sql di Supabase SQL Editor.');
  }
  if (galat.code === '42501' || pesan.includes('row-level security')) {
    return new Error('Akses ditolak oleh keamanan database (RLS). Pastikan Anda sudah login.');
  }
  if (pesan.includes('fetch') || pesan.includes('network')) {
    return new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
  }
  return new Error(`Gagal memproses data: ${galat.message}`);
}

// ---------- SELECT ----------

export async function ambilDaftarMotor(): Promise<Motor[]> {
  const { data, error } = await supabase
    .from('motors')
    .select('id, nama, merek, model, kilometer_saat_ini')
    .order('created_at', { ascending: true })
    .returns<MotorRow[]>();
  if (error) throw buatError(error);
  return data.map(keMotor);
}

// Semua riwayat milik pengguna (semua motor); context yang menyaring per motor aktif
export async function ambilSemuaRiwayat(): Promise<RiwayatServis[]> {
  const { data, error } = await supabase
    .from('riwayat_servis')
    .select('id, motor_id, jenis, tanggal, kilometer, catatan, foto_path')
    .order('tanggal', { ascending: false })
    .returns<RiwayatRow[]>();
  if (error) throw buatError(error);
  return data.map(keRiwayat);
}

export async function ambilAturan(): Promise<AturanServis[]> {
  const { data, error } = await supabase
    .from('aturan_servis')
    .select('id, motor_id, jenis, interval_km')
    .order('id', { ascending: true })
    .returns<AturanRow[]>();
  if (error) throw buatError(error);
  return data.map(keAturan);
}

// ---------- INSERT ----------

export async function simpanMotorBaru(data: DataMotor): Promise<Motor> {
  const { data: baris, error } = await supabase
    .from('motors')
    .insert({
      nama: data.nama,
      merek: data.merek,
      model: data.model ? data.model : null,
      kilometer_saat_ini: data.kilometerSaatIni,
    })
    .select('id, nama, merek, model, kilometer_saat_ini')
    .single<MotorRow>();
  if (error) throw buatError(error);

  const { error: aturanError } = await supabase.from('aturan_servis').insert(
    aturanServis.map((aturan) => ({
      motor_id: baris.id,
      jenis: aturan.jenis,
      interval_km: aturan.intervalKm,
    })),
  );
  if (aturanError) {
    await supabase.from('motors').delete().eq('id', baris.id);
    throw buatError(aturanError);
  }
  return keMotor(baris);
}

export async function simpanServisBaru(motorId: string, data: DataServis): Promise<RiwayatServis> {
  const { data: baris, error } = await supabase
    .from('riwayat_servis')
    .insert({
      motor_id: motorId,
      jenis: data.jenis,
      tanggal: data.tanggal,
      kilometer: data.kilometer,
      catatan: data.catatan,
      foto_path: data.fotoPath ?? null,
    })
    .select('id, motor_id, jenis, tanggal, kilometer, catatan, foto_path')
    .single<RiwayatRow>();
  if (error) throw buatError(error);
  return keRiwayat(baris);
}


export async function simpanAturanBaru(
  motorId: string,
  jenis: string,
  intervalKm: number,
): Promise<AturanServis> {
  const { data, error } = await supabase
    .from('aturan_servis')
    .insert({ motor_id: motorId, jenis: jenis.trim(), interval_km: intervalKm })
    .select('id, motor_id, jenis, interval_km')
    .single<AturanRow>();
  if (error) throw buatError(error);
  return keAturan(data);
}

export async function ubahAturanDb(
  id: number,
  motorId: string,
  jenis: string,
  intervalKm: number,
): Promise<void> {
  const { error } = await supabase.rpc('ubah_jenis_servis', {
    p_aturan_id: id,
    p_motor_id: motorId,
    p_jenis_baru: jenis.trim(),
    p_interval_km: intervalKm,
  });
  if (error) throw buatError(error);
}

export async function hapusAturanDb(id: number, motorId: string): Promise<void> {
  const { error } = await supabase
    .from('aturan_servis')
    .delete()
    .eq('id', id)
    .eq('motor_id', motorId);
  if (error) throw buatError(error);
}

// ---------- UPDATE ----------

export async function perbaruiMotor(id: string, data: DataMotor): Promise<void> {
  const { error } = await supabase
    .from('motors')
    .update({
      nama: data.nama,
      merek: data.merek,
      model: data.model ? data.model : null,
      kilometer_saat_ini: data.kilometerSaatIni,
    })
    .eq('id', id);
  if (error) throw buatError(error);
}

export async function perbaruiKilometer(id: string, kilometer: number): Promise<void> {
  const { error } = await supabase.from('motors').update({ kilometer_saat_ini: kilometer }).eq('id', id);
  if (error) throw buatError(error);
}

// ---------- DELETE ----------

export async function hapusMotorDb(id: string): Promise<void> {
  // Riwayat servis motor ini ikut terhapus otomatis (ON DELETE CASCADE di schema.sql)
  const { error } = await supabase.from('motors').delete().eq('id', id);
  if (error) throw buatError(error);
}

export async function hapusServisDb(id: number): Promise<void> {
  const { error } = await supabase.from('riwayat_servis').delete().eq('id', id);
  if (error) throw buatError(error);
}


// ---------- FOTO DOKUMENTASI SERVIS (Supabase Storage) ----------
// Bucket bersifat private. Path selalu diawali UUID pengguna yang sedang login.
const BUCKET_FOTO_SERVIS = 'foto-servis';




export async function unggahFotoServis(
  uri: string,
  motorId: string,
  mimeType = 'image/jpeg',
): Promise<string> {
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError || !auth.user) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
  }

  try {
    // Kompres foto dan ubah format menjadi JPEG.
    const fotoKompres = await ImageManipulator.manipulateAsync(
      uri,
      [
        {
          resize: {
            width: 1280,
          },
        },
      ],
      {
        compress: 0.7,
        format: ImageManipulator.SaveFormat.JPEG,
      },
    );

    // Baca file hasil kompresi.
    const response = await fetch(fotoKompres.uri);

    if (!response.ok) {
      throw new Error('Foto hasil kompresi tidak dapat dibaca.');
    }

    const blob = await response.blob();

    const fileBlob = new Blob([blob], {
      type: 'image/jpeg',
    });

    // Buat path penyimpanan.
    const path = `${auth.user.id}/${motorId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.jpg`;

    // Upload foto yang sudah dikompres.
    const { error } = await supabase.storage
      .from(BUCKET_FOTO_SERVIS)
      .upload(path, fileBlob, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) {
      throw buatError(error);
    }

    return path;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Gagal mengompres atau mengunggah foto servis.');
  }
}




export async function ambilUrlFotoServis(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET_FOTO_SERVIS)
    .createSignedUrl(path, 60 * 60);
  if (error) throw buatError(error);
  return data.signedUrl;
}

export async function hapusFotoServis(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET_FOTO_SERVIS).remove([path]);
  if (error) throw buatError(error);
}
