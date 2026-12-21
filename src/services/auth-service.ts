import type { AuthError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { hapusTokenPushTerdaftar } from "@/services/notifikasi";

function terjemahkanError(error: AuthError): string {
  const pesan = error.message.toLowerCase();

  if (pesan.includes("invalid login credentials")) {
    return "Email atau password salah.";
  }

  if (pesan.includes("email not confirmed")) {
    return "Email belum dikonfirmasi.";
  }

  if (pesan.includes("user already registered")) {
    return "Email sudah terdaftar.";
  }

  if (pesan.includes("password")) {
    return "Password tidak memenuhi ketentuan.";
  }

  return error.message;
}

export function validasiEmail(email: string): string | null {
  const nilai = email.trim();

  if (!nilai) return "Email wajib diisi.";

  const pola = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!pola.test(nilai)) return "Format email tidak valid.";

  return null;
}

export function validasiNama(nama: string): string | null {
  if (!nama.trim()) return "Nama wajib diisi.";

  if (nama.trim().length < 3) {
    return "Nama minimal 3 karakter.";
  }

  return null;
}

export function validasiPassword(password: string): string | null {
  if (!password) return "Password wajib diisi.";

  if (password.length < 8) {
    return "Password minimal 8 karakter.";
  }

  return null;
}

export async function masuk(email: string, password: string) {
  const errorEmail = validasiEmail(email);
  if (errorEmail) throw new Error(errorEmail);

  const errorPassword = validasiPassword(password);
  if (errorPassword) throw new Error(errorPassword);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw new Error(terjemahkanError(error));

  return data;
}

export async function daftar(nama: string, email: string, password: string) {
  const errorNama = validasiNama(nama);
  if (errorNama) throw new Error(errorNama);

  const errorEmail = validasiEmail(email);
  if (errorEmail) throw new Error(errorEmail);

  const errorPassword = validasiPassword(password);
  if (errorPassword) throw new Error(errorPassword);

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        nama: nama.trim(),
        full_name: nama.trim(),
      },
    },
  });

  if (error) throw new Error(terjemahkanError(error));

  return data;
}

export async function keluar(): Promise<void> {
  const {
    data: { user },
    error: errorUser,
  } = await supabase.auth.getUser();

  if (errorUser) {
    throw new Error(terjemahkanError(errorUser));
  }

  if (user) {
    try {
      await hapusTokenPushTerdaftar(user.id);
    } catch (error) {
      const pesan =
        error instanceof Error ? error.message : "Kesalahan tidak diketahui.";

      throw new Error(
        `Logout dibatalkan karena token notifikasi belum berhasil dihapus. ${pesan}`,
      );
    }
  }

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(terjemahkanError(error));
  }
}
