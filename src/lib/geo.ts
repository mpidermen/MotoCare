// MODUL 5 (GPS): fungsi murni untuk menghitung jarak dari titik-titik koordinat.
// Dipisah dari layar supaya mudah dipahami dan diuji.

export interface Titik {
  latitude: number;
  longitude: number;
}

// Bacaan dengan akurasi lebih buruk dari ini (radius ketidakpastian, meter) diabaikan
export const AKURASI_MAKS_M = 30;
// Kecepatan di atas ini (m/s, sekitar 200 km/jam) tidak masuk akal untuk motor -> dianggap lonjakan GPS
export const KECEPATAN_MAKS_MS = 55;
// Perpindahan lebih kecil dari ini dianggap goyangan sinyal saat diam
export const GERAK_MIN_M = 5;

const RADIUS_BUMI_M = 6371000;
const keRadian = (derajat: number) => (derajat * Math.PI) / 180;

// Rumus Haversine: jarak garis lurus (meter) antara dua koordinat di permukaan bumi
export function jarakMeter(a: Titik, b: Titik): number {
  const dLat = keRadian(b.latitude - a.latitude);
  const dLon = keRadian(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(keRadian(a.latitude)) * Math.cos(keRadian(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIUS_BUMI_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface BacaanGps {
  titik: Titik;
  akurasi: number | null; // coords.accuracy (meter); null = tidak diketahui
  waktu: number; // timestamp dalam milidetik
}

export type AlasanDitolak = 'akurasi' | 'lonjakan' | 'diam';

export interface HasilBacaan {
  diterima: boolean;
  jarakM: number; // tambahan jarak (meter) kalau diterima, selain itu 0
  alasan?: AlasanDitolak;
}

// Menentukan apakah satu bacaan GPS dipakai untuk menambah jarak.
// `terakhir` = bacaan terakhir yang DITERIMA (null = ini bacaan pertama).
export function nilaiBacaan(terakhir: BacaanGps | null, baru: BacaanGps): HasilBacaan {
  // 1. Akurasi buruk / tidak diketahui -> jangan dipercaya
  if (baru.akurasi === null || baru.akurasi > AKURASI_MAKS_M) {
    return { diterima: false, jarakM: 0, alasan: 'akurasi' };
  }
  // 2. Bacaan pertama: hanya jadi titik awal, jarak belum bertambah
  if (terakhir === null) return { diterima: true, jarakM: 0 };

  const jarak = jarakMeter(terakhir.titik, baru.titik);
  const detik = (baru.waktu - terakhir.waktu) / 1000;

  // 3. Lompatan tidak masuk akal (sinyal memantul) -> abaikan
  if (detik > 0 && jarak / detik > KECEPATAN_MAKS_MS) {
    return { diterima: false, jarakM: 0, alasan: 'lonjakan' };
  }
  // 4. Hampir tidak bergerak -> goyangan sinyal, jangan ditambahkan
  if (jarak < GERAK_MIN_M) return { diterima: false, jarakM: 0, alasan: 'diam' };

  return { diterima: true, jarakM: jarak };
}
