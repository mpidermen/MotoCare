import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

// ---------- Tipe data ----------

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface Motor {
  id: string; // Modul 4: id dari database Supabase (uuid)
  nama: string;
  merek: string;
  model?: string; // Modul 3: opsional, diketik pengguna (contoh: "Vario 150")
  kilometerSaatIni: number;
}

export interface RiwayatServis {
  id: number;
  motorId: string; // Modul 4: servis ini milik motor yang mana
  jenis: string;
  tanggal: string; // format 'YYYY-MM-DD'
  kilometer: number;
  catatan: string;
}

// Data yang diisi pengguna di form (id dan motorId dibuat oleh sistem)
export type DataMotor = Omit<Motor, 'id'>;
export type DataServis = Omit<RiwayatServis, 'id' | 'motorId'>;

// Aturan interval: tiap jenis servis diulang setiap sekian kilometer
export interface AturanServis {
  jenis: string;
  intervalKm: number;
  ikon: IconName;
}

export type StatusServis = 'aman' | 'segera' | 'perlu' | 'belum';

export interface Pengingat {
  jenis: string;
  ikon: IconName;
  intervalKm: number;
  servisTerakhirKm: number | null; // null = belum pernah tercatat
  targetKm: number | null;
  sisaKm: number | null; // negatif = sudah lewat
  progress: number; // 0..1, seberapa jauh interval sudah terpakai
  status: StatusServis;
}

// ---------- MODUL 5: tipe untuk estimasi perjalanan dan jadwal notifikasi ----------

// Status hasil simulasi perjalanan (GPS). Terpisah dari StatusServis karena hanya perkiraan.
export type StatusSimulasi = 'aman' | 'mendekati' | 'perlu' | 'belum';

export interface HasilSimulasi {
  jenis: string;
  ikon: IconName;
  intervalKm: number;
  jarakSejakServisKm: number | null; // dari kilometer MANUAL; null = belum pernah tercatat
  jarakSetelahKm: number | null; // jarakSejakServisKm + estimasi perjalanan
  sisaSetelahKm: number | null; // negatif = diperkirakan sudah lewat
  status: StatusSimulasi;
}

// Jadwal pengingat notifikasi yang disimpan di tabel pengingat_servis
export type TipePengingat = 'waktu' | 'km';

export interface JadwalPengingat {
  id: number;
  motorId: string;
  jenis: string;
  tipe: TipePengingat;
  waktuPengingat: string | null; // ISO; hanya untuk tipe 'waktu' = notifikasi berikutnya
  ulangHari: number | null; // kosong = sekali saja
  aktif: boolean;
  notificationIds: string[]; // id notifikasi terjadwal di HP ini
  statusTerakhir: 'segera' | 'perlu' | null; // tipe 'km': status yang sudah pernah diberi notifikasi
}

// Data yang diisi pengguna di form pengingat
export type DataPengingat = Pick<
  JadwalPengingat,
  'motorId' | 'jenis' | 'tipe' | 'waktuPengingat' | 'ulangHari' | 'aktif'
>;

// ---------- ATURAN BAWAAN ----------
// Daftar jenis servis + ikonnya. Nilai intervalKm di sini adalah nilai bawaan (sama dengan yang
// diisi otomatis ke tabel aturan_servis di Supabase saat akun dibuat). Data motor dan riwayat
// servis TIDAK lagi ditulis di sini: semuanya diambil dari Supabase.

export const aturanServis: AturanServis[] = [
  { jenis: 'Ganti Oli Mesin', intervalKm: 3000, ikon: 'oil' },
  { jenis: 'Ganti Oli Gardan', intervalKm: 8000, ikon: 'cog' },
  { jenis: 'Servis CVT', intervalKm: 8000, ikon: 'engine' },
  { jenis: 'Ganti Busi', intervalKm: 12000, ikon: 'flash' },
];

// ---------- Fungsi bantuan ----------

// Batas "Segera Servis": sisa kilometer sampai target servis
export const BATAS_SEGERA_KM = 500;

const NAMA_BULAN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

// 12450 -> "12.450"
export function formatKm(km: number): string {
  return Math.round(km).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// '2026-08-22' -> "22 Agu 2026"
export function formatTanggal(tanggal: string): string {
  const [tahun, bulan, hari] = tanggal.split('-').map(Number);
  return `${hari} ${NAMA_BULAN[bulan - 1]} ${tahun}`;
}

// Tanggal hari ini dalam format 'YYYY-MM-DD' (waktu lokal perangkat)
export function tanggalHariIni(): string {
  const sekarang = new Date();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');
  const hari = String(sekarang.getDate()).padStart(2, '0');
  return `${sekarang.getFullYear()}-${bulan}-${hari}`;
}

// Servis dengan tanggal paling baru (kalau tanggal sama, ambil yang paling akhir diinput = id terbesar).
// Tanggal servis diisi otomatis hari ini, jadi servis yang diinput di hari yang sama punya tanggal sama.
export function cariServisTerakhir(riwayat: RiwayatServis[]): RiwayatServis | null {
  if (riwayat.length === 0) return null;
  return urutkanRiwayat(riwayat)[0];
}

// Riwayat diurutkan dari yang terbaru (tanggal sama -> yang paling akhir diinput di atas)
export function urutkanRiwayat(riwayat: RiwayatServis[]): RiwayatServis[] {
  return [...riwayat].sort((a, b) => {
    if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
    return b.id - a.id;
  });
}

// Jarak tempuh sejak servis terakhir = kilometer saat ini - kilometer saat servis
export function hitungJarakSejakServis(kilometerSaatIni: number, servis: RiwayatServis): number {
  return Math.max(0, kilometerSaatIni - servis.kilometer);
}

// Cari ikon untuk suatu jenis servis (default: kunci inggris)
export function cariIkon(jenis: string): IconName {
  const aturan = aturanServis.find((a) => a.jenis === jenis);
  return aturan ? aturan.ikon : 'wrench';
}

// Hitung pengingat untuk setiap aturan berdasarkan kilometer saat ini dan riwayat.
// Status dihitung dari data, bukan angka acak.
export function hitungPengingat(
  kilometerSaatIni: number,
  riwayat: RiwayatServis[],
  daftarAturan: AturanServis[] = aturanServis,
): Pengingat[] {
  return daftarAturan.map((aturan) => {
    const servisJenisIni = riwayat.filter((r) => r.jenis === aturan.jenis);

    // Belum pernah tercatat -> tidak bisa menghitung target
    if (servisJenisIni.length === 0) {
      return {
        jenis: aturan.jenis,
        ikon: aturan.ikon,
        intervalKm: aturan.intervalKm,
        servisTerakhirKm: null,
        targetKm: null,
        sisaKm: null,
        progress: 0,
        status: 'belum' as StatusServis,
      };
    }

    const kmTerakhir = Math.max(...servisJenisIni.map((r) => r.kilometer));
    const targetKm = kmTerakhir + aturan.intervalKm;
    const sisaKm = targetKm - kilometerSaatIni;
    const progress = Math.min(1, Math.max(0, (kilometerSaatIni - kmTerakhir) / aturan.intervalKm));

    let status: StatusServis = 'aman';
    if (sisaKm <= 0) status = 'perlu';
    else if (sisaKm <= BATAS_SEGERA_KM) status = 'segera';

    return {
      jenis: aturan.jenis,
      ikon: aturan.ikon,
      intervalKm: aturan.intervalKm,
      servisTerakhirKm: kmTerakhir,
      targetKm,
      sisaKm,
      progress,
      status,
    };
  });
}

// MODUL 5: simulasi "kalau saya menempuh sekian km lagi, bagaimana status servisnya?".
// Ini HANYA perhitungan di layar: tidak mengubah kilometer motor maupun riwayat servis.
//  - jarak sejak servis memakai kilometer MANUAL (kilometerSaatIni) seperti hitungPengingat
//  - estimasi perjalanan (dari GPS / rencana) hanya ditambahkan pada hitungan simulasi
export function simulasiPerjalanan(
  kilometerSaatIni: number,
  estimasiKm: number,
  riwayat: RiwayatServis[],
  daftarAturan: AturanServis[] = aturanServis,
  batasMendekatiKm: number = BATAS_SEGERA_KM,
): HasilSimulasi[] {
  const tambahan = Math.max(0, estimasiKm);
  return daftarAturan.map((aturan) => {
    const servisJenisIni = riwayat.filter((r) => r.jenis === aturan.jenis);
    if (servisJenisIni.length === 0) {
      return {
        jenis: aturan.jenis,
        ikon: aturan.ikon,
        intervalKm: aturan.intervalKm,
        jarakSejakServisKm: null,
        jarakSetelahKm: null,
        sisaSetelahKm: null,
        status: 'belum' as StatusSimulasi,
      };
    }
    const kmTerakhir = Math.max(...servisJenisIni.map((r) => r.kilometer));
    const jarakSejak = Math.max(0, kilometerSaatIni - kmTerakhir);
    const jarakSetelah = jarakSejak + tambahan;
    const sisaSetelah = aturan.intervalKm - jarakSetelah;

    let status: StatusSimulasi = 'aman';
    if (sisaSetelah <= 0) status = 'perlu';
    else if (sisaSetelah <= batasMendekatiKm) status = 'mendekati';

    return {
      jenis: aturan.jenis,
      ikon: aturan.ikon,
      intervalKm: aturan.intervalKm,
      jarakSejakServisKm: jarakSejak,
      jarakSetelahKm: jarakSetelah,
      sisaSetelahKm: sisaSetelah,
      status,
    };
  });
}

export const LABEL_SIMULASI: Record<StatusSimulasi, string> = {
  aman: 'Masih Aman',
  mendekati: 'Mendekati',
  perlu: 'Perlu Servis',
  belum: 'Belum Ada Data',
};

const URUTAN_STATUS: Record<StatusServis, number> = { perlu: 0, segera: 1, aman: 2, belum: 3 };

// Urutkan pengingat: yang paling mendesak tampil paling atas
export function urutkanPengingat(daftar: Pengingat[]): Pengingat[] {
  return [...daftar].sort((a, b) => {
    if (URUTAN_STATUS[a.status] !== URUTAN_STATUS[b.status]) {
      return URUTAN_STATUS[a.status] - URUTAN_STATUS[b.status];
    }
    return (a.sisaKm ?? Infinity) - (b.sisaKm ?? Infinity);
  });
}

// Status keseluruhan motor = status terburuk dari semua pengingat
export function hitungStatusKeseluruhan(daftar: Pengingat[]): StatusServis {
  if (daftar.some((p) => p.status === 'perlu')) return 'perlu';
  if (daftar.some((p) => p.status === 'segera')) return 'segera';
  if (daftar.some((p) => p.status === 'aman')) return 'aman';
  return 'belum';
}

export const LABEL_STATUS: Record<StatusServis, string> = {
  aman: 'Aman',
  segera: 'Segera Servis',
  perlu: 'Perlu Servis',
  belum: 'Belum Ada Data',
};
