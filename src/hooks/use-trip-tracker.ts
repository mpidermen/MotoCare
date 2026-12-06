import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { nilaiBacaan, type BacaanGps } from '@/lib/geo';

// MODUL 5 (GPS): hook yang mengelola izin lokasi, pelacakan, dan jumlah jarak perjalanan.
// PENTING: hook ini TIDAK tahu apa-apa tentang database. Jarak hanya disimpan di state (memori),
// jadi tidak mungkin mengubah kilometer motor atau riwayat servis.

export type StatusGps =
  | 'siap' // belum mulai
  | 'meminta-izin' // sedang memeriksa GPS / meminta izin
  | 'izin-ditolak'
  | 'gps-mati'
  | 'berjalan'
  | 'selesai'
  | 'error';

export function useTripTracker() {
  const [status, setStatus] = useState<StatusGps>('siap');
  const [jarakMeter, setJarakMeter] = useState(0);
  const [akurasiTerakhir, setAkurasiTerakhir] = useState<number | null>(null);
  const [bacaanDiterima, setBacaanDiterima] = useState(0);
  const [bacaanDiabaikan, setBacaanDiabaikan] = useState(0);
  const [bisaMintaLagi, setBisaMintaLagi] = useState(true);
  const [pesan, setPesan] = useState<string | null>(null);

  // ref = nilai yang boleh berubah tanpa memicu render ulang
  const langganan = useRef<Location.LocationSubscription | null>(null);
  const bacaanTerakhir = useRef<BacaanGps | null>(null);
  const sedangMemulai = useRef(false); // cegah tombol Mulai ditekan dua kali

  const hentikanLangganan = useCallback(() => {
    langganan.current?.remove(); // berhenti menerima koordinat = hemat baterai
    langganan.current = null;
  }, []);

  // Kalau layar ditutup saat perjalanan masih berjalan, GPS harus ikut berhenti
  useEffect(() => hentikanLangganan, [hentikanLangganan]);

  const mulai = useCallback(async () => {
    if (sedangMemulai.current || langganan.current) return;
    sedangMemulai.current = true;
    setPesan(null);
    setStatus('meminta-izin');

    try {
      // 1. GPS / layanan lokasi di perangkat harus menyala
      if (!(await Location.hasServicesEnabledAsync())) {
        setStatus('gps-mati');
        return;
      }

      // 2. Minta izin lokasi saat aplikasi dibuka (foreground)
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) {
        setBisaMintaLagi(izin.canAskAgain);
        setStatus('izin-ditolak');
        return;
      }

      // 3. Reset hitungan, lalu mulai menerima koordinat
      setJarakMeter(0);
      setAkurasiTerakhir(null);
      setBacaanDiterima(0);
      setBacaanDiabaikan(0);
      bacaanTerakhir.current = null;

      langganan.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10, // koordinat baru hanya dikirim tiap bergerak >= 10 m (hemat baterai)
          timeInterval: 3000, // Android: minimal 3 detik antar pembaruan
        },
        (lokasi) => {
          const baru: BacaanGps = {
            titik: { latitude: lokasi.coords.latitude, longitude: lokasi.coords.longitude },
            akurasi: lokasi.coords.accuracy,
            waktu: lokasi.timestamp,
          };
          setAkurasiTerakhir(baru.akurasi);

          const hasil = nilaiBacaan(bacaanTerakhir.current, baru);
          if (!hasil.diterima) {
            setBacaanDiabaikan((n) => n + 1);
            return;
          }
          bacaanTerakhir.current = baru;
          setBacaanDiterima((n) => n + 1);
          if (hasil.jarakM > 0) setJarakMeter((total) => total + hasil.jarakM);
        },
        (galat) => {
          setPesan(`GPS bermasalah: ${galat}`);
        },
      );
      setStatus('berjalan');
    } catch (e) {
      hentikanLangganan();
      setStatus('error');
      setPesan(e instanceof Error ? e.message : 'Tidak dapat memulai GPS.');
    } finally {
      sedangMemulai.current = false;
    }
  }, [hentikanLangganan]);

  const selesai = useCallback(() => {
    hentikanLangganan();
    setStatus('selesai');
  }, [hentikanLangganan]);

  const ulangi = useCallback(() => {
    hentikanLangganan();
    bacaanTerakhir.current = null;
    setJarakMeter(0);
    setAkurasiTerakhir(null);
    setBacaanDiterima(0);
    setBacaanDiabaikan(0);
    setPesan(null);
    setStatus('siap');
  }, [hentikanLangganan]);

  return {
    status,
    jarakMeter,
    jarakKm: jarakMeter / 1000,
    akurasiTerakhir,
    bacaanDiterima,
    bacaanDiabaikan,
    bisaMintaLagi,
    pesan,
    mulai,
    selesai,
    ulangi,
  };
}
