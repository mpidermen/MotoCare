import {
  formatKm,
  hitungPengingat,
  type AturanServis,
  type JadwalPengingat,
  type Motor,
  type RiwayatServis,
} from '@/data/motocare';
import {
  batalkan,
  daftarTerjadwal,
  jadwalkanPadaWaktu,
  kirimPushKeServer,
  type DataNotifikasi,
} from '@/services/notifikasi';

// MODUL 5: logika pengingat servis.
// Modul 6: pengingat berdasarkan kilometer dikirim melalui Supabase Edge Function.
// Dua jenis pengingat:
//  - 'waktu': tetap dijadwalkan secara lokal di HP pada tanggal/jam tertentu
//  - 'km'   : dievaluasi saat pengguna memperbarui kilometer MANUAL dan dikirim sebagai push
// Aplikasi tidak pernah mengklaim tahu kilometer terkini kalau pengguna belum memperbaruinya.

export interface HasilJadwal {
  notificationIds: string[];
  waktuPengingat: string | null;
}

function dataNotifikasi(p: JadwalPengingat): DataNotifikasi {
  return { app: 'motocare', pengingatId: p.id, motorId: p.motorId };
}

// Gabungan id dari database dan id yang benar-benar terjadwal di HP untuk pengingat ini.
// Membatalkan keduanya = tidak ada notifikasi sisa yang membuat bunyi ganda.
async function idYangAda(p: JadwalPengingat): Promise<string[]> {
  const diHp = (await daftarTerjadwal()).filter((n) => n.pengingatId === p.id).map((n) => n.id);
  return Array.from(new Set([...p.notificationIds, ...diHp]));
}

// Pengingat waktu sekarang sepenuhnya dijadwalkan oleh Supabase Cron.
// Fungsi ini hanya membersihkan notifikasi lokal lama dan mempertahankan waktu database.
export async function pasangJadwalWaktu(p: JadwalPengingat, _namaMotor: string): Promise<HasilJadwal> {
  await batalkan(await idYangAda(p));
  return { notificationIds: [], waktuPengingat: p.waktuPengingat };
}

export async function batalkanNotifikasiPengingat(p: JadwalPengingat): Promise<void> {
  await batalkan(await idYangAda(p));
}

export interface PembaruanJadwal extends HasilJadwal {
  id: number;
}

// Dipanggil saat aplikasi dibuka / data dimuat ulang.
// Bersihkan seluruh notifikasi waktu lokal peninggalan versi sebelumnya.
// Waktu pengingat dan status aktif di database tidak diubah.
export async function sinkronkanSemua(
  daftar: JadwalPengingat[],
  _daftarMotor: Motor[],
): Promise<PembaruanJadwal[]> {
  const terjadwal = await daftarTerjadwal();
  if (terjadwal.length > 0) {
    await batalkan(terjadwal.map((n) => n.id));
  }

  // Kosongkan ID lokal yang tersimpan di database untuk semua pengingat waktu.
  // Pengingat KM tidak disentuh.
  return daftar
    .filter((p) => p.tipe === 'waktu' && p.notificationIds.length > 0)
    .map((p) => ({
      id: p.id,
      notificationIds: [],
      waktuPengingat: p.waktuPengingat,
    }));
}

// ---------- Pengingat berdasarkan kilometer ----------

export interface PembaruanStatusKm {
  id: number;
  statusTerakhir: 'segera' | 'perlu' | null;
}

// Dipanggil setelah pengguna MEMPERBARUI kilometer manual (kirim = true), atau setelah mencatat servis
// (kirim = false, hanya mereset status). Kilometer terkini harus berasal dari input manual pengguna.
// Push dikirim hanya saat status berubah menjadi 'segera' atau 'perlu', agar tidak berulang-ulang.
export async function evaluasiPengingatKm(opsi: {
  jadwal: JadwalPengingat[];
  motor: Motor;
  riwayat: RiwayatServis[];
  aturan: AturanServis[];
  kirim: boolean;
}): Promise<PembaruanStatusKm[]> {
  const { jadwal, motor, riwayat, aturan, kirim } = opsi;
  const punyaMotorIni = jadwal.filter((p) => p.motorId === motor.id && p.tipe === 'km' && p.aktif);
  if (punyaMotorIni.length === 0) return [];

  const hitung = hitungPengingat(
    motor.kilometerSaatIni,
    riwayat.filter((r) => r.motorId === motor.id),
    aturan,
  );

  const pembaruan: PembaruanStatusKm[] = [];
  for (const p of punyaMotorIni) {
    const h = hitung.find((x) => x.jenis === p.jenis);
    if (!h) continue;

    if (h.status === 'segera' || h.status === 'perlu') {
      if (!kirim || p.statusTerakhir === h.status) continue;

      const sisa = h.sisaKm ?? 0;
      const kmCatat = formatKm(motor.kilometerSaatIni);
      const data: DataNotifikasi = {
        ...dataNotifikasi(p),
        type: 'kilometer_reminder',
        status: h.status,
        kilometer: motor.kilometerSaatIni,
      };

      try {
        if (h.status === 'perlu') {
          await kirimPushKeServer(
            `Waktunya Servis: ${p.jenis}`,
            `${p.jenis} ${motor.nama} sudah mencapai interval servis menurut kilometer yang kamu catat (${kmCatat} km). Buka MotoCare untuk melihat kebutuhan servis.`,
            data,
          );
        } else {
          await kirimPushKeServer(
            `Servis Mendekati: ${p.jenis}`,
            `Menurut kilometer yang kamu catat (${kmCatat} km), ${p.jenis} ${motor.nama} tinggal sekitar ${formatKm(sisa)} km lagi. Buka MotoCare untuk melihat kebutuhan servis.`,
            data,
          );
        }

        // Simpan status hanya setelah server berhasil mengirim ke minimal satu perangkat.
        pembaruan.push({ id: p.id, statusTerakhir: h.status });
      } catch (error) {
        // Pengingat yang gagal dikirim tidak mengubah status, sehingga bisa dicoba lagi
        // saat kilometer diperbarui berikutnya. Pengingat lain tetap diproses.
        console.warn(`Push pengingat kilometer gagal untuk ${p.jenis}:`, error);
      }
    } else if (p.statusTerakhir !== null) {
      // Status kembali aman / belum ada data (misalnya setelah servis dicatat): reset
      pembaruan.push({ id: p.id, statusTerakhir: null });
    }
  }
  return pembaruan;
}
