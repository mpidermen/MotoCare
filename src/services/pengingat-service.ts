import {
  formatKm,
  hitungPengingat,
  type AturanServis,
  type JadwalPengingat,
  type Motor,
  type RiwayatServis,
} from "@/data/motocare";

import {
  batalkan,
  daftarTerjadwal,
  jadwalkanPadaWaktu,
  kirimPushKeServer,
  type DataNotifikasi,
} from "@/services/notifikasi";

import { supabase } from "@/lib/supabase";

export interface HasilJadwal {
  notificationIds: string[];
  waktuPengingat: string | null;
}

function dataNotifikasi(p: JadwalPengingat): DataNotifikasi {
  return {
    app: "motocare",
    pengingatId: p.id,
    motorId: p.motorId,
  };
}

async function idYangAda(p: JadwalPengingat): Promise<string[]> {
  const diHp = (await daftarTerjadwal())
    .filter((n) => n.content.data?.pengingatId === p.id)
    .map((n) => n.identifier);

  return Array.from(new Set([...p.notificationIds, ...diHp]));
}

export async function pasangJadwalWaktu(
  p: JadwalPengingat,
  namaMotor: string,
): Promise<HasilJadwal> {
  await batalkan(await idYangAda(p));

  if (!p.aktif || p.tipe !== "waktu" || !p.waktuPengingat) {
    return {
      notificationIds: [],
      waktuPengingat: p.waktuPengingat,
    };
  }

  const waktu = new Date(p.waktuPengingat);

  if (Number.isNaN(waktu.getTime()) || waktu.getTime() <= Date.now()) {
    throw new Error("Tanggal pengingat harus lebih besar dari waktu sekarang.");
  }

  const identifier = await jadwalkanPadaWaktu(
    `Pengingat Servis: ${p.jenis}`,
    `Saatnya melakukan ${p.jenis} untuk motor ${namaMotor}.`,
    waktu,
    dataNotifikasi(p),
  );

  return {
    notificationIds: identifier ? [identifier] : [],
    waktuPengingat: p.waktuPengingat,
  };
}

export async function batalkanNotifikasiPengingat(
  p: JadwalPengingat,
): Promise<void> {
  await batalkan(await idYangAda(p));
}

export interface PembaruanJadwal extends HasilJadwal {
  id: number;
}

export async function sinkronkanSemua(
  daftar: JadwalPengingat[],
  _daftarMotor: Motor[],
): Promise<PembaruanJadwal[]> {
  const terjadwal = await daftarTerjadwal();

  if (terjadwal.length > 0) {
    await batalkan(terjadwal.map((n) => n.identifier));
  }

  return daftar
    .filter((p) => p.tipe === "waktu" && p.notificationIds.length > 0)
    .map((p) => ({
      id: p.id,
      notificationIds: [],
      waktuPengingat: p.waktuPengingat,
    }));
}

export interface PembaruanStatusKm {
  id: number;
  statusTerakhir: "segera" | "perlu" | null;
}

export async function evaluasiPengingatKm(opsi: {
  jadwal: JadwalPengingat[];
  motor: Motor;
  riwayat: RiwayatServis[];
  aturan: AturanServis[];
  kirim: boolean;
}): Promise<PembaruanStatusKm[]> {
  const { jadwal, motor, riwayat, aturan, kirim } = opsi;

  const punyaMotorIni = jadwal.filter(
    (p) => p.motorId === motor.id && p.tipe === "km" && p.aktif,
  );

  if (punyaMotorIni.length === 0) return [];

  const hitung = hitungPengingat(
    motor.kilometerSaatIni,
    riwayat.filter((r) => r.motorId === motor.id),
    aturan,
  );

  let userId: string | null = null;

  if (kirim) {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      throw new Error(`Gagal mengambil sesi pengguna: ${error.message}`);
    }

    userId = user?.id ?? null;
  }

  const pembaruan: PembaruanStatusKm[] = [];

  for (const p of punyaMotorIni) {
    const h = hitung.find((x) => x.jenis === p.jenis);

    if (!h) continue;

    if (h.status === "segera" || h.status === "perlu") {
      if (!kirim || p.statusTerakhir === h.status) continue;

      if (!userId) {
        console.warn("Pengingat tidak dikirim karena pengguna belum login.");
        continue;
      }

      const sisa = h.sisaKm ?? 0;
      const kmCatat = formatKm(motor.kilometerSaatIni);

      const data: DataNotifikasi = {
        ...dataNotifikasi(p),
        type: "kilometer_reminder",
        status: h.status,
        kilometer: motor.kilometerSaatIni,
      };

      try {
        if (h.status === "perlu") {
          await kirimPushKeServer(
            userId,
            `Waktunya Servis: ${p.jenis}`,
            `${p.jenis} ${motor.nama} sudah mencapai interval servis menurut kilometer yang kamu catat (${kmCatat} km). Buka MotoCare untuk melihat kebutuhan servis.`,
            data,
          );
        } else {
          await kirimPushKeServer(
            userId,
            `Servis Mendekati: ${p.jenis}`,
            `Menurut kilometer yang kamu catat (${kmCatat} km), ${p.jenis} ${motor.nama} tinggal sekitar ${formatKm(sisa)} km lagi. Buka MotoCare untuk melihat kebutuhan servis.`,
            data,
          );
        }

        pembaruan.push({
          id: p.id,
          statusTerakhir: h.status,
        });
      } catch (error) {
        console.warn(`Push pengingat kilometer gagal untuk ${p.jenis}:`, error);
      }
    } else if (p.statusTerakhir !== null) {
      pembaruan.push({
        id: p.id,
        statusTerakhir: null,
      });
    }
  }

  return pembaruan;
}
