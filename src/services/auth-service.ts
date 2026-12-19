
import type { AuthError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import { hapusTokenPushTerdaftar } from '@/services/notifikasi';

// CODELAB 3: fungsi autentikasi (Sign Up, Sign In, Sign Out) + validasi form.

export const PASSWORD_MINIMAL = 6;

// ---------- Validasi form ----------

export function validasiNama(nama: string): string | null {
  if (nama.trim() === '') return 'Nama wajib diisi.';
  return null;
}

export function validasiEmail(email: string): string | null {
  const bersih = email.trim();

  if (bersih === '') return 'Email wajib diisi.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bersih)) {
    return 'Format email tidak valid.';
  }

  return null;
}

export function validasiPassword(password: string): string | null {
  if (password === '') return 'Kata sandi wajib diisi.';

  if (password.length < PASSWORD_MINIMAL) {
    return `Kata sandi minimal ${PASSWORD_MINIMAL} karakter.`;
  }

  return null;
}

// ---------- Pesan error ----------

function terjemahkanError(error: AuthError): string {
  const pesan = error.message.toLowerCase();

  if (pesan.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }

  if (
    pesan.includes('already registered') ||
    pesan.includes('already been registered')
  ) {
    return 'Email ini sudah terdaftar. Silakan masuk.';
  }

  if (pesan.includes('password should be at least')) {
    return `Kata sandi minimal ${PASSWORD_MINIMAL} karakter.`;
  }

  if (pesan.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk email Anda.';
  }

  if (pesan.includes('rate limit') || pesan.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.';
  }

  if (
    pesan.includes('invalid email') ||
    pesan.includes('unable to validate email')
  ) {
    return 'Format email tidak valid.';
  }

  if (pesan.includes('fetch') || pesan.includes('network')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
  }

  return `Terjadi kesalahan: ${error.message}`;
}

// ---------- Fungsi autentikasi ----------

export async function daftar(
  nama: string,
  email: string,
  password: string,
): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { nama: nama.trim() },
    },
  });

  if (error) throw new Error(terjemahkanError(error));

  return data.session !== null;
}

export async function masuk(
  email: string,
  password: string,
): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw new Error(terjemahkanError(error));
}

// Logout: hapus token push perangkat terlebih dahulu,
// kemudian akhiri sesi Supabase.
export async function keluar(): Promise<void> {
  try {
    await hapusTokenPushTerdaftar();
  } catch (error) {
    const pesan =
      error instanceof Error ? error.message : 'Kesalahan tidak diketahui.';

    throw new Error(
      `Logout dibatalkan karena token notifikasi belum berhasil dihapus. ${pesan}`,
    );
  }

  const { error } = await supabase.auth.signOut();

  if (error) throw new Error(terjemahkanError(error));
}
