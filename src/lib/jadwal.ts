// MODUL 5 (Notifikasi): fungsi murni untuk jadwal pengingat berbasis waktu dan format tampilan.

const MS_PER_HARI = 24 * 60 * 60 * 1000;

// Berapa jadwal ke depan yang dipasang untuk pengingat berulang.
// Dipasang beberapa sekaligus supaya tetap berbunyi walau aplikasi lama tidak dibuka.
export const JUMLAH_JADWAL_ULANG = 4;

// Daftar waktu notifikasi yang masih akan datang.
//  - ulangHari kosong: hanya `awal` itu sendiri, dan hanya kalau belum lewat
//  - ulangHari = N: `awal`, lalu setiap N hari; yang sudah lewat dilewati
export function hitungJadwalMendatang(
  awal: Date,
  ulangHari: number | null,
  sekarang: Date = new Date(),
  jumlah: number = JUMLAH_JADWAL_ULANG,
): Date[] {
  if (ulangHari === null || ulangHari <= 0) {
    return awal.getTime() > sekarang.getTime() ? [new Date(awal)] : [];
  }
  const langkah = ulangHari * MS_PER_HARI;
  let waktu = awal.getTime();
  if (waktu <= sekarang.getTime()) {
    // lompat langsung ke kelipatan berikutnya yang belum lewat
    const lewat = Math.floor((sekarang.getTime() - waktu) / langkah) + 1;
    waktu += lewat * langkah;
  }
  const hasil: Date[] = [];
  for (let i = 0; i < jumlah; i++) hasil.push(new Date(waktu + i * langkah));
  return hasil;
}

const dua = (n: number) => String(n).padStart(2, '0');

// Date -> 'YYYY-MM-DD' (waktu lokal)
export function tanggalLokal(d: Date): string {
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

// Date -> 'HH:MM' (waktu lokal)
export function jamLokal(d: Date): string {
  return `${dua(d.getHours())}:${dua(d.getMinutes())}`;
}

// 'YYYY-MM-DD' + 'HH:MM' -> Date lokal, atau null kalau formatnya salah / tanggal tidak ada
export function gabungTanggalJam(tanggal: string, jam: string): Date | null {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal.trim());
  const j = /^(\d{1,2}):(\d{2})$/.exec(jam.trim());
  if (!t || !j) return null;
  const [tahun, bulan, hari] = [Number(t[1]), Number(t[2]), Number(t[3])];
  const [jamN, menit] = [Number(j[1]), Number(j[2])];
  if (jamN > 23 || menit > 59) return null;
  const hasil = new Date(tahun, bulan - 1, hari, jamN, menit, 0, 0);
  // Date "membulatkan" tanggal tidak valid (31 Feb -> Mar): tolak kalau berubah
  if (hasil.getFullYear() !== tahun || hasil.getMonth() !== bulan - 1 || hasil.getDate() !== hari) {
    return null;
  }
  return hasil;
}
