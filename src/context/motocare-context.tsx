import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import {
  aturanServis as aturanBawaan,
  type AturanServis,
  type DataMotor,
  type DataPengingat,
  type DataServis,
  type JadwalPengingat,
  type Motor,
  type RiwayatServis,
} from '@/data/motocare';
import {
  ambilAturan,
  ambilDaftarMotor,
  ambilSemuaRiwayat,
  hapusMotorDb,
  hapusServisDb,
  hapusFotoServis as hapusFotoServisStorage,
  perbaruiKilometer,
  perbaruiMotor,
  simpanMotorBaru,
  simpanServisBaru,
  simpanAturanBaru,
  ubahAturanDb,
  hapusAturanDb,
} from '@/services/motocare-db';
import { cekIzin, mintaIzin, type StatusIzin } from '@/services/notifikasi';
import {
  ambilPengingat,
  hapusPengingatDb,
  perbaruiPengingat,
  simpanPengingatBaru,
} from '@/services/pengingat-db';
import {
  batalkanNotifikasiPengingat,
  evaluasiPengingatKm,
  pasangJadwalWaktu,
  sinkronkanSemua,
  type PembaruanJadwal,
  type PembaruanStatusKm,
} from '@/services/pengingat-service';

// Context menyimpan data motor & riwayat milik pengguna yang sedang login, diambil dari Supabase.
// Semua halaman membacanya lewat useMotoCare() tanpa prop drilling.
//
// OPTIMISTIC UI: saat pengguna menambah/mengubah/menghapus, tampilan langsung diperbarui lebih dulu,
// baru data dikirim ke Supabase. Kalau pengiriman GAGAL, tampilan dikembalikan (rollback) dan
// error dilempar supaya halaman bisa menampilkan pesannya.

// Dipakai saat pengguna belum punya motor, supaya halaman tidak perlu memeriksa null di mana-mana.
// Halaman yang butuh motor memakai `adaMotor` untuk tahu apakah motornya nyata.
const MOTOR_KOSONG: Motor = { id: '', nama: '', merek: '', kilometerSaatIni: 0 };

type MotoCareContextType = {
  motor: Motor; // motor yang sedang dipilih (MOTOR_KOSONG kalau belum punya motor)
  adaMotor: boolean;
  daftarMotor: Motor[];
  riwayat: RiwayatServis[]; // riwayat milik motor yang sedang dipilih
  aturan: AturanServis[];
  isLoading: boolean; // true saat pertama kali mengambil data
  isRefreshing: boolean; // true saat pull-to-refresh
  error: string | null; // pesan error kalau pengambilan data gagal
  muatUlang: () => Promise<void>;
  pilihMotor: (id: string) => void;
  tambahMotor: (data: DataMotor) => Promise<void>;
  ubahMotor: (data: DataMotor) => Promise<void>;
  ubahKilometer: (kilometerBaru: number) => Promise<void>;
  hapusMotor: () => Promise<void>;
  tambahServis: (data: DataServis) => Promise<void>;
  hapusServis: (id: number) => Promise<void>;
  tambahAturan: (jenis: string, intervalKm: number) => Promise<void>;
  ubahAturan: (id: number, jenis: string, intervalKm: number) => Promise<void>;
  hapusAturan: (id: number) => Promise<void>;
  // Modul 5: pengingat servis (notifikasi lokal)
  jadwalPengingat: JadwalPengingat[]; // semua pengingat akun ini (halaman menyaring per motor)
  errorPengingat: string | null; // gagal memuat pengingat tidak mengganggu fitur lain
  izinNotifikasi: StatusIzin;
  mintaIzinNotifikasi: () => Promise<StatusIzin>;
  tambahPengingat: (data: DataPengingat) => Promise<void>;
  ubahPengingat: (id: number, ubah: PerubahanForm) => Promise<void>;
  hapusPengingat: (id: number) => Promise<void>;
};

// Bagian pengingat yang boleh diubah dari form
export type PerubahanForm = Partial<
  Pick<JadwalPengingat, 'jenis' | 'waktuPengingat' | 'ulangHari' | 'aktif'>
>;

const MotoCareContext = createContext<MotoCareContextType | null>(null);

function pesanDari(galat: unknown): string {
  return galat instanceof Error ? galat.message : 'Terjadi kesalahan yang tidak diketahui.';
}

export function MotoCareProvider({ children }: { children: ReactNode }) {
  const [daftarMotor, setDaftarMotor] = useState<Motor[]>([]);
  const [semuaRiwayat, setSemuaRiwayat] = useState<RiwayatServis[]>([]);
  const [semuaAturan, setSemuaAturan] = useState<AturanServis[]>([]);
  const [motorAktifId, setMotorAktifId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modul 5: pengingat servis
  const [jadwal, setJadwal] = useState<JadwalPengingat[]>([]);
  const [errorPengingat, setErrorPengingat] = useState<string | null>(null);
  const [izin, setIzin] = useState<StatusIzin>('belum');

  // Penghitung untuk id sementara (data yang belum dikonfirmasi database)
  const penghitung = useRef(0);
  // Penanda provider masih terpasang, supaya setState tidak dipanggil setelah dilepas
  const terpasang = useRef(true);

  // Simpan hasil sinkron notifikasi (id notifikasi dan jadwal berikutnya) ke database dan state
  const simpanPerubahanJadwal = useCallback(async (perubahan: PembaruanJadwal[]) => {
    for (const u of perubahan) {
      await perbaruiPengingat(u.id, {
        notificationIds: u.notificationIds,
        waktuPengingat: u.waktuPengingat,
      });
    }
    if (perubahan.length > 0 && terpasang.current) {
      setJadwal((prev) =>
        prev.map((p) => {
          const u = perubahan.find((x) => x.id === p.id);
          return u ? { ...p, notificationIds: u.notificationIds, waktuPengingat: u.waktuPengingat } : p;
        }),
      );
    }
  }, []);

  // Pengingat dimuat TERPISAH dari data utama: kalau tabelnya belum dibuat, dashboard tetap jalan.
  const muatPengingat = useCallback(
    async (motorDb: Motor[]) => {
      try {
        const daftar = await ambilPengingat();
        if (!terpasang.current) return;
        setJadwal(daftar);
        setErrorPengingat(null);
        setIzin(await cekIzin());
        // Samakan notifikasi di HP dengan database (pasang yang belum, batalkan yang yatim)
        await simpanPerubahanJadwal(await sinkronkanSemua(daftar, motorDb));
      } catch (galat) {
        if (terpasang.current) setErrorPengingat(pesanDari(galat));
      }
    },
    [simpanPerubahanJadwal],
  );

  // SELECT: ambil motor, riwayat, dan aturan sekaligus (paralel dengan Promise.all)
  const muatData = useCallback(async () => {
    try {
      const [motorDb, riwayatDb, aturanDb] = await Promise.all([
        ambilDaftarMotor(),
        ambilSemuaRiwayat(),
        ambilAturan(),
      ]);
      if (!terpasang.current) return;
      setDaftarMotor(motorDb);
      setSemuaRiwayat(riwayatDb);
      setSemuaAturan(aturanDb);
      // Pertahankan motor yang sedang dipilih kalau masih ada; kalau tidak, pilih yang pertama
      setMotorAktifId((lama) => (motorDb.some((m) => m.id === lama) ? lama : (motorDb[0]?.id ?? '')));
      setError(null);
      void muatPengingat(motorDb); // tidak ditunggu: tidak menahan tampilan dashboard
    } catch (galat) {
      if (terpasang.current) setError(pesanDari(galat));
    }
  }, [muatPengingat]);

  // Dipanggil sekali saat provider dipasang (setelah login)
  useEffect(() => {
    terpasang.current = true;
    muatData().finally(() => {
      if (terpasang.current) setIsLoading(false);
    });
    return () => {
      terpasang.current = false;
    };
  }, [muatData]);

  // Pull-to-refresh / tombol "Coba lagi"
  const muatUlang = async () => {
    setIsRefreshing(true);
    await muatData();
    if (terpasang.current) setIsRefreshing(false);
  };

  const motor = daftarMotor.find((m) => m.id === motorAktifId) ?? daftarMotor[0] ?? MOTOR_KOSONG;
  const adaMotor = motor.id !== '';
  const riwayat = semuaRiwayat.filter((r) => r.motorId === motor.id);
  const aturan = semuaAturan.filter((a) => a.motorId === motor.id);

  const periksaAdaMotor = () => {
    if (!adaMotor) throw new Error('Belum ada motor. Tambahkan motor terlebih dahulu.');
  };

  // ---------- Modul 5: pengingat servis ----------

  // Simpan perubahan status pengingat km (supaya notifikasi tidak dikirim berulang)
  const terapkanStatusKm = async (pembaruan: PembaruanStatusKm[]) => {
    for (const u of pembaruan) {
      await perbaruiPengingat(u.id, { statusTerakhir: u.statusTerakhir });
      setJadwal((prev) =>
        prev.map((p) => (p.id === u.id ? { ...p, statusTerakhir: u.statusTerakhir } : p)),
      );
    }
  };

  // Evaluasi pengingat berdasarkan kilometer. Gagal di sini TIDAK boleh menggagalkan pembaruan kilometer.
  const jalankanEvaluasiKm = async (
    motorEval: Motor,
    riwayatEval: RiwayatServis[],
    kirim: boolean,
  ) => {
    try {
      const pembaruan = await evaluasiPengingatKm({
        jadwal,
        motor: motorEval,
        riwayat: riwayatEval,
        aturan,
        kirim,
      });
      await terapkanStatusKm(pembaruan);
    } catch (error) {
      // Pengingat hanya fitur tambahan; kegagalannya tidak membatalkan pembaruan kilometer.
      console.warn('Evaluasi pengingat kilometer gagal:', error);
    }
  };

  // Pastikan izin notifikasi ada (menampilkan dialog izin kalau masih boleh ditanya)
  const pastikanIzin = async () => {
    let status = await cekIzin();
    if (status === 'belum') status = await mintaIzin();
    setIzin(status);
    if (status === 'belum' || status === 'ditolak') {
      throw new Error(
        'Izin notifikasi belum diberikan. Izinkan notifikasi untuk MotoCare agar pengingat bisa berbunyi.',
      );
    }
  };

  const mintaIzinNotifikasi = async (): Promise<StatusIzin> => {
    const status = await mintaIzin();
    setIzin(status);
    if (status === 'diizinkan') {
      try {
        await simpanPerubahanJadwal(await sinkronkanSemua(jadwal, daftarMotor));
      } catch (galat) {
        setErrorPengingat(pesanDari(galat));
      }
    }
    return status;
  };

  // Pasang notifikasi untuk satu pengingat waktu, lalu simpan id notifikasinya
  const terapkanJadwal = async (p: JadwalPengingat) => {
    const namaMotor = daftarMotor.find((m) => m.id === p.motorId)?.nama ?? 'motor kamu';
    const hasil = await pasangJadwalWaktu(p, namaMotor);
    await perbaruiPengingat(p.id, {
      notificationIds: hasil.notificationIds,
      waktuPengingat: hasil.waktuPengingat,
    });
    setJadwal((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...hasil } : x)));
  };

  // INSERT pengingat
  const tambahPengingat = async (data: DataPengingat) => {
    if (!daftarMotor.some((m) => m.id === data.motorId)) throw new Error('Motor tidak ditemukan.');
    if (data.aktif) await pastikanIzin();
    const baru = await simpanPengingatBaru(data);
    setJadwal((prev) => [...prev, baru]);
    if (baru.tipe === 'waktu') await terapkanJadwal(baru);
  };

  // UPDATE pengingat (juga dipakai untuk mengaktifkan / menonaktifkan)
  const ubahPengingat = async (id: number, ubah: PerubahanForm) => {
    const lama = jadwal.find((p) => p.id === id);
    if (!lama) return;
    const baru: JadwalPengingat = { ...lama, ...ubah };
    if (baru.aktif) await pastikanIzin();

    const jenisBerubah = ubah.jenis !== undefined && ubah.jenis !== lama.jenis;
    await perbaruiPengingat(id, {
      ...ubah,
      ...(jenisBerubah ? { statusTerakhir: null } : {}),
    });
    const tersimpan: JadwalPengingat = jenisBerubah ? { ...baru, statusTerakhir: null } : baru;
    setJadwal((prev) => prev.map((p) => (p.id === id ? tersimpan : p)));

    // Jadwal berubah: batalkan yang lama dan pasang yang baru (juga membatalkan saat dinonaktifkan)
    if (tersimpan.tipe === 'waktu') await terapkanJadwal(tersimpan);
  };

  // DELETE pengingat
  const hapusPengingat = async (id: number) => {
    const p = jadwal.find((x) => x.id === id);
    if (!p) return;
    await hapusPengingatDb(id);
    setJadwal((prev) => prev.filter((x) => x.id !== id));
    try {
      await batalkanNotifikasiPengingat(p);
    } catch {
      // kalau gagal membatalkan, sinkronisasi saat aplikasi dibuka akan membersihkannya
    }
  };

  // INSERT motor
  const tambahMotor = async (data: DataMotor) => {
    const idSementara = `sementara-${++penghitung.current}`;
    const aktifSebelumnya = motorAktifId;

    setDaftarMotor((prev) => [...prev, { id: idSementara, ...data }]); // 1. tampilkan dulu
    setMotorAktifId(idSementara);
    try {
      const motorDb = await simpanMotorBaru(data); // 2. kirim ke Supabase
      setDaftarMotor((prev) => prev.map((m) => (m.id === idSementara ? motorDb : m)));
      setMotorAktifId((id) => (id === idSementara ? motorDb.id : id));
      setSemuaAturan(await ambilAturan());
    } catch (galat) {
      setDaftarMotor((prev) => prev.filter((m) => m.id !== idSementara)); // 3. gagal: rollback
      setMotorAktifId(aktifSebelumnya);
      throw galat;
    }
  };


  const tambahAturan = async (jenis: string, intervalKm: number) => {
    periksaAdaMotor();
    const nama = jenis.trim();
    if (!nama) throw new Error('Nama jenis servis wajib diisi.');
    if (!Number.isInteger(intervalKm) || intervalKm <= 0) throw new Error('Interval harus berupa angka kilometer lebih dari 0.');
    if (aturan.some((a) => a.jenis.toLocaleLowerCase() === nama.toLocaleLowerCase())) {
      throw new Error('Jenis servis tersebut sudah ada untuk motor ini.');
    }
    const baru = await simpanAturanBaru(motor.id, nama, intervalKm);
    setSemuaAturan((prev) => [...prev, baru]);
  };

  const ubahAturan = async (id: number, jenis: string, intervalKm: number) => {
    periksaAdaMotor();
    const lama = aturan.find((a) => a.id === id);
    if (!lama) throw new Error('Aturan servis tidak ditemukan.');
    const nama = jenis.trim();
    if (!nama) throw new Error('Nama jenis servis wajib diisi.');
    if (!Number.isInteger(intervalKm) || intervalKm <= 0) throw new Error('Interval harus berupa angka kilometer lebih dari 0.');
    if (aturan.some((a) => a.id !== id && a.jenis.toLocaleLowerCase() === nama.toLocaleLowerCase())) {
      throw new Error('Nama jenis servis tersebut sudah digunakan.');
    }
    await ubahAturanDb(id, motor.id, nama, intervalKm);
    setSemuaAturan((prev) => prev.map((a) => a.id === id ? { ...a, jenis: nama, intervalKm, ikon: a.ikon } : a));
    if (lama.jenis !== nama) {
      setSemuaRiwayat((prev) => prev.map((r) => r.motorId === motor.id && r.jenis === lama.jenis ? { ...r, jenis: nama } : r));
      setJadwal((prev) => prev.map((p) => p.motorId === motor.id && p.jenis === lama.jenis ? { ...p, jenis: nama, statusTerakhir: null } : p));
    }
  };

  const hapusAturan = async (id: number) => {
    periksaAdaMotor();
    const aturanHapus = aturan.find((a) => a.id === id);
    if (!aturanHapus) return;
    const pengingatTerkait = jadwal.filter((p) => p.motorId === motor.id && p.jenis === aturanHapus.jenis);
    for (const p of pengingatTerkait) await hapusPengingat(p.id);
    await hapusAturanDb(id, motor.id);
    setSemuaAturan((prev) => prev.filter((a) => a.id !== id));
  };

  // UPDATE data motor
  const ubahMotor = async (data: DataMotor) => {
    periksaAdaMotor();
    const sebelumnya = motor;
    setDaftarMotor((prev) => prev.map((m) => (m.id === sebelumnya.id ? { ...m, ...data } : m)));
    try {
      await perbaruiMotor(sebelumnya.id, data);
    } catch (galat) {
      setDaftarMotor((prev) => prev.map((m) => (m.id === sebelumnya.id ? sebelumnya : m)));
      throw galat;
    }
  };

  // UPDATE kilometer (odometer manual)
  const ubahKilometer = async (kilometerBaru: number) => {
    periksaAdaMotor();
    const sebelumnya = motor;
    setDaftarMotor((prev) =>
      prev.map((m) => (m.id === sebelumnya.id ? { ...m, kilometerSaatIni: kilometerBaru } : m)),
    );
    try {
      await perbaruiKilometer(sebelumnya.id, kilometerBaru);
    } catch (galat) {
      setDaftarMotor((prev) =>
        prev.map((m) =>
          m.id === sebelumnya.id ? { ...m, kilometerSaatIni: sebelumnya.kilometerSaatIni } : m,
        ),
      );
      throw galat;
    }
    // Modul 5: kilometer manual baru tersimpan -> evaluasi pengingat berdasarkan kilometer
    await jalankanEvaluasiKm({ ...sebelumnya, kilometerSaatIni: kilometerBaru }, semuaRiwayat, true);
  };

  // DELETE motor (riwayat servisnya ikut terhapus di database)
  const hapusMotor = async () => {
    periksaAdaMotor();
    const motorDihapus = motor;
    const riwayatDihapus = semuaRiwayat.filter((r) => r.motorId === motorDihapus.id);

    setDaftarMotor((prev) => prev.filter((m) => m.id !== motorDihapus.id));
    setSemuaRiwayat((prev) => prev.filter((r) => r.motorId !== motorDihapus.id));
    try {
      await hapusMotorDb(motorDihapus.id);
    } catch (galat) {
      setDaftarMotor((prev) => [...prev, motorDihapus]); // rollback
      setSemuaRiwayat((prev) => [...prev, ...riwayatDihapus]);
      setMotorAktifId(motorDihapus.id);
      throw galat;
    }
    // Modul 5: pengingat motor ini ikut terhapus di database; batalkan notifikasinya di HP
    const pengingatMotorIni = jadwal.filter((p) => p.motorId === motorDihapus.id);
    setJadwal((prev) => prev.filter((p) => p.motorId !== motorDihapus.id));
    for (const p of pengingatMotorIni) {
      try {
        await batalkanNotifikasiPengingat(p);
      } catch {
        // dibersihkan oleh sinkronisasi saat aplikasi dibuka
      }
    }
  };

  // INSERT servis
  const tambahServis = async (data: DataServis) => {
    periksaAdaMotor();
    const motorId = motor.id;
    const idSementara = -(++penghitung.current); // id negatif = belum dikonfirmasi database

    setSemuaRiwayat((prev) => [...prev, { id: idSementara, motorId, ...data }]);
    let servisDb: RiwayatServis;
    try {
      servisDb = await simpanServisBaru(motorId, data);
      setSemuaRiwayat((prev) => prev.map((r) => (r.id === idSementara ? servisDb : r)));
    } catch (galat) {
      setSemuaRiwayat((prev) => prev.filter((r) => r.id !== idSementara)); // rollback
      throw galat;
    }
    // Modul 5: servis tercatat -> status pengingat km untuk jenis itu direset (tanpa kirim notifikasi)
    await jalankanEvaluasiKm(
      motor,
      [...semuaRiwayat.filter((r) => r.id !== idSementara), servisDb],
      false,
    );
  };

  // DELETE servis
  const hapusServis = async (id: number) => {
    const servisDihapus = semuaRiwayat.find((r) => r.id === id);
    if (!servisDihapus) return;

    setSemuaRiwayat((prev) => prev.filter((r) => r.id !== id));
    try {
      await hapusServisDb(id);
      if (servisDihapus.fotoPath) {
        try { await hapusFotoServisStorage(servisDihapus.fotoPath); } catch { /* file yatim tidak menggagalkan penghapusan riwayat */ }
      }
    } catch (galat) {
      setSemuaRiwayat((prev) => [...prev, servisDihapus]); // rollback
      throw galat;
    }
  };

  return (
    <MotoCareContext.Provider
      value={{
        motor,
        adaMotor,
        daftarMotor,
        riwayat,
        aturan,
        isLoading,
        isRefreshing,
        error,
        muatUlang,
        pilihMotor: setMotorAktifId,
        tambahMotor,
        ubahMotor,
        ubahKilometer,
        hapusMotor,
        tambahServis,
        hapusServis,
        tambahAturan,
        ubahAturan,
        hapusAturan,
        jadwalPengingat: jadwal,
        errorPengingat,
        izinNotifikasi: izin,
        mintaIzinNotifikasi,
        tambahPengingat,
        ubahPengingat,
        hapusPengingat,
      }}>
      {children}
    </MotoCareContext.Provider>
  );
}

// Hook kecil supaya halaman cukup menulis: const { motor, riwayat } = useMotoCare();
export function useMotoCare(): MotoCareContextType {
  const context = useContext(MotoCareContext);
  if (!context) {
    throw new Error('useMotoCare harus dipakai di dalam <MotoCareProvider>.');
  }
  return context;
}
