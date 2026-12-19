import {
  formatKm,
  hitungPengingat,
  type AturanServis,
  type JadwalPengingat,
  type Motor,
  type RiwayatServis,
} from '@/data/motocare';
import { hitungJadwalMendatang } from '@/lib/jadwal';
import {
  batalkan,
  cekIzin,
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

// Pasang ulang notifikasi untuk satu pengingat 'waktu': batalkan yang lama dulu, lalu pasang yang baru.
// Dipakai saat pengingat dibuat, diubah, diaktifkan, atau dinonaktifkan.
export async function pasangJadwalWaktu(p: JadwalPengingat, namaMotor: string): Promise<HasilJadwal> {
  await batalkan(await idYangAda(p));

  const tanpaJadwal: HasilJadwal = { notificationIds: [], waktuPengingat: p.waktuPengingat };
  if (p.tipe !== 'waktu' || !p.aktif || !p.waktuPengingat) return tanpaJadwal;
  if ((await cekIzin()) !== 'diizinkan') return tanpaJadwal;

  const waktu = hitungJadwalMendatang(new Date(p.waktuPengingat), p.ulangHari);
  const ids: string[] = [];
  try {
    for (const w of waktu) {
      ids.push(
        await jadwalkanPadaWaktu(
          w,
          'Waktunya Cek Servis Motor!',
          `Jadwal ${p.jenis} untuk ${namaMotor} sudah tiba. Buka MotoCare untuk melihat kebutuhan servis.`,
          dataNotifikasi(p),
        ),
      );
    }
  } catch (e) {
    await batalkan(ids);
    throw e;
  }
  return { notificationIds: ids, waktuPengingat: waktu[0] ? waktu[0].toISOString() : p.waktuPengingat };
}

export async function batalkanNotifikasiPengingat(p: JadwalPengingat): Promise<void> {
  await batalkan(await idYangAda(p));
}

export interface PembaruanJadwal extends HasilJadwal {
  id: number;
}

// Dipanggil saat aplikasi dibuka / data dimuat ulang. Memastikan notifikasi lokal cocok dengan database.
export async function sinkronkanSemua(
  daftar: JadwalPengingat[],
  daftarMotor: Motor[],
): Promise<PembaruanJadwal[]> {
  if ((await cekIzin()) !== 'diizinkan') return [];

  const terjadwal = await daftarTerjadwal();
  const butuhNotifikasi = new Set(
    daftar.filter((p) => p.tipe === 'waktu' && p.aktif).map((p) => p.id),
  );

  // 1. Batalkan yang yatim
  const yatim = terjadwal.filter((n) => !butuhNotifikasi.has(n.pengingatId)).map((n) => n.id);
  if (yatim.length > 0) await batalkan(yatim);

  // 2. Pastikan yang aktif terpasang
  const pembaruan: PembaruanJadwal[] = [];
  for (const p of daftar) {
    if (!butuhNotifikasi.has(p.id)) continue;
    const namaMotor = daftarMotor.find((m) => m.id === p.motorId)?.nama ?? 'motor kamu';
    const perluDiMaju = p.waktuPengingat !== null && new Date(p.waktuPengingat).getTime() <= Date.now();
    const ada = terjadwal.filter((n) => n.pengingatId === p.id).map((n) => n.id).sort();
    const dibutuhkan = p.waktuPengingat
      ? hitungJadwalMendatang(new Date(p.waktuPengingat), p.ulangHari).length
      : 0;

    if (!perluDiMaju && ada.length === dibutuhkan && ada.length > 0) continue;
    if (dibutuhkan === 0 && ada.length === 0) continue;

    const hasil = await pasangJadwalWaktu(p, namaMotor);
    pembaruan.push({ id: p.id, ...hasil });
  }
  return pembaruan;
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
