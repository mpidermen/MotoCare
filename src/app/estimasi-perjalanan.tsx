import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotorSwitcher } from '@/components/motocare/motor-switcher';
import { CardShadow, MotoColors, StatusColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import {
  BATAS_SEGERA_KM,
  formatKm,
  LABEL_SIMULASI,
  simulasiPerjalanan,
  type StatusSimulasi,
} from '@/data/motocare';
import { useTripTracker } from '@/hooks/use-trip-tracker';

/*
=========================================
TABLE OF CONTENTS  (MODUL 5 - expo-location)
1.1 IMPORTS
1.2 SCREEN
    2.1 STATE         : data motor (context), GPS (hook), isian ambang & rencana jarak
    2.2 FUNCTION      : angka dari isian, teks status GPS
    2.3 RENDER        : disclaimer, motor, status GPS, jarak, hasil simulasi
1.3 STYLES
CATATAN: layar ini TIDAK memanggil ubahKilometer / tambahServis. Jarak GPS hanya ditampilkan.
=========================================
*/

// Warna chip hasil simulasi: dipinjam dari StatusColors yang sudah ada
const WARNA_SIMULASI: Record<StatusSimulasi, keyof typeof StatusColors> = {
  aman: 'aman',
  mendekati: 'segera',
  perlu: 'perlu',
  belum: 'belum',
};

// '12,5' atau '12.5' -> 12.5 ; kosong / tidak valid -> 0
function keAngka(teks: string): number {
  const n = Number(teks.replace(',', '.').trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export default function EstimasiPerjalananScreen() {
  const insets = useSafeAreaInsets();

  // 2.1 STATE
  const { motor, adaMotor, daftarMotor, riwayat, aturan, pilihMotor } = useMotoCare();
  const gps = useTripTracker();
  const [ambangText, setAmbangText] = useState(String(BATAS_SEGERA_KM));
  const [rencanaText, setRencanaText] = useState('');

  // 2.2 FUNCTION
  const ambang = Math.max(0, keAngka(ambangText) || BATAS_SEGERA_KM);
  const rencanaKm = keAngka(rencanaText);
  const berjalan = gps.status === 'berjalan';
  const sibuk = gps.status === 'meminta-izin';

  // Jarak simulasi = jarak GPS + rencana tambahan. Kilometer motor di database TIDAK berubah.
  const estimasiKm = gps.jarakKm + rencanaKm;
  const hasil = simulasiPerjalanan(motor.kilometerSaatIni, estimasiKm, riwayat, aturan, ambang);
  const adaYangPerlu = hasil.some((h) => h.status === 'perlu');

  const teksStatus: Record<typeof gps.status, string> = {
    siap: 'Siap. Tekan Mulai Perjalanan.',
    'meminta-izin': 'Memeriksa GPS dan izin lokasi...',
    'izin-ditolak': 'Izin lokasi ditolak.',
    'gps-mati': 'GPS perangkat sedang mati.',
    berjalan: 'GPS aktif, jarak sedang dihitung.',
    selesai: 'Perjalanan selesai.',
    error: 'GPS tidak dapat dimulai.',
  };

  // 2.3 RENDER
  if (!adaMotor) {
    return (
      <View style={[styles.layar, styles.tengah]}>
        <Text style={styles.judulSeksi}>Belum ada motor</Text>
        <Text style={styles.info}>Tambahkan motor dulu untuk menghitung estimasi perjalanan.</Text>
        <Pressable style={styles.tombol} onPress={() => router.replace('/tambah-motor')}>
          <Text style={styles.tombolText}>Tambah Motor</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.layar}
      contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
      {/* Pernyataan penting: ini hanya estimasi */}
      <View style={styles.kotakInfo}>
        <Ionicons name="information-circle" size={20} color={MotoColors.accent} />
        <Text style={styles.kotakInfoText}>
          Jarak GPS hanya estimasi untuk simulasi. Kilometer motor tetap diperbarui manual dan tidak
          berubah dari layar ini.
        </Text>
      </View>

      <MotorSwitcher
        daftarMotor={daftarMotor}
        motorAktifId={motor.id}
        onPilih={pilihMotor}
        onTambah={() => router.push('/tambah-motor')}
      />
      <Text style={styles.info}>
        Kilometer manual {motor.nama}: {formatKm(motor.kilometerSaatIni)} km
      </Text>

      {/* Kartu GPS */}
      <View style={styles.card}>
        <View style={styles.barisAtas}>
          <MaterialCommunityIcons
            name={berjalan ? 'crosshairs-gps' : 'map-marker-distance'}
            size={22}
            color={MotoColors.accent}
          />
          <Text style={styles.statusGps}>{teksStatus[gps.status]}</Text>
        </View>

        <Text style={styles.jarakBesar}>{gps.jarakKm.toFixed(2)} km</Text>
        <Text style={styles.info}>Estimasi jarak perjalanan (GPS)</Text>

        {berjalan && (
          <Text style={styles.info}>
            Akurasi terakhir:{' '}
            {gps.akurasiTerakhir === null ? 'tidak diketahui' : `${Math.round(gps.akurasiTerakhir)} m`}
            {' · '}diterima {gps.bacaanDiterima}, diabaikan {gps.bacaanDiabaikan}
          </Text>
        )}
        {berjalan && gps.akurasiTerakhir !== null && gps.akurasiTerakhir > 30 && (
          <Text style={styles.peringatanKecil}>
            Sinyal GPS kurang akurat. Bacaan seperti ini diabaikan agar jarak tidak melonjak.
          </Text>
        )}

        {/* Pesan khusus untuk izin ditolak / GPS mati / error */}
        {gps.status === 'izin-ditolak' && (
          <View style={styles.kotakError}>
            <Text style={styles.kotakErrorText}>
              {gps.bisaMintaLagi
                ? 'MotoCare butuh izin lokasi untuk menghitung jarak. Tekan Mulai Perjalanan lalu pilih Izinkan.'
                : 'Izin lokasi diblokir. Aktifkan lewat Pengaturan perangkat.'}
            </Text>
            {!gps.bisaMintaLagi && (
              <Pressable onPress={() => Linking.openSettings()} style={styles.tombolKecil}>
                <Text style={styles.tombolKecilText}>Buka Pengaturan</Text>
              </Pressable>
            )}
          </View>
        )}
        {gps.status === 'gps-mati' && (
          <View style={styles.kotakError}>
            <Text style={styles.kotakErrorText}>
              Nyalakan GPS / layanan lokasi di perangkat, lalu tekan Mulai Perjalanan lagi.
            </Text>
          </View>
        )}
        {gps.pesan !== null && (
          <View style={styles.kotakError}>
            <Text style={styles.kotakErrorText}>{gps.pesan}</Text>
          </View>
        )}

        {berjalan ? (
          <Pressable style={[styles.tombol, styles.tombolBahaya]} onPress={gps.selesai}>
            <Text style={styles.tombolText}>Selesai</Text>
          </Pressable>
        ) : gps.status === 'selesai' ? (
          <Pressable style={styles.tombolSekunder} onPress={gps.ulangi}>
            <Text style={styles.tombolSekunderText}>Hitung Perjalanan Baru</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.tombol, sibuk && { opacity: 0.6 }]}
            onPress={gps.mulai}
            disabled={sibuk}>
            <Text style={styles.tombolText}>{sibuk ? 'Memeriksa...' : 'Mulai Perjalanan'}</Text>
          </Pressable>
        )}
        <Text style={styles.catatan}>
          Jarak hanya dihitung saat aplikasi terbuka. GPS berhenti otomatis saat Anda menekan Selesai
          atau menutup halaman ini.
        </Text>
      </View>

      {/* Pengaturan simulasi */}
      <Text style={styles.judulSeksi}>Pengaturan Simulasi</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Tambahan rencana jarak (km), opsional</Text>
        <TextInput
          value={rencanaText}
          onChangeText={setRencanaText}
          placeholder="Contoh: 300"
          placeholderTextColor={MotoColors.textSecondary}
          keyboardType="decimal-pad"
          style={styles.input}
        />
        <Text style={styles.label}>Batas "Mendekati" (sisa km)</Text>
        <TextInput
          value={ambangText}
          onChangeText={setAmbangText}
          placeholder={String(BATAS_SEGERA_KM)}
          placeholderTextColor={MotoColors.textSecondary}
          keyboardType="numeric"
          style={styles.input}
        />
        <Text style={styles.info}>
          Total jarak simulasi: {estimasiKm.toFixed(1)} km ({gps.jarakKm.toFixed(1)} GPS + {rencanaKm}{' '}
          rencana)
        </Text>
      </View>

      {/* Hasil simulasi per komponen */}
      <Text style={styles.judulSeksi}>
        {gps.status === 'selesai' ? 'Perkiraan Kondisi Servis' : 'Pratinjau Kondisi Servis'}
      </Text>
      {adaYangPerlu && (
        <View style={styles.kotakError}>
          <Text style={styles.kotakErrorText}>
            Ada komponen yang diperkirakan sudah waktunya diservis setelah perjalanan ini.
          </Text>
        </View>
      )}
      <View style={styles.daftar}>
        {hasil.map((h) => {
          const warna = StatusColors[WARNA_SIMULASI[h.status]];
          return (
            <View key={h.jenis} style={styles.card}>
              <View style={styles.baris}>
                <View style={[styles.ikon, { backgroundColor: warna.bg }]}>
                  <MaterialCommunityIcons name={h.ikon} size={22} color={warna.fg} />
                </View>
                <View style={styles.teks}>
                  <Text style={styles.jenis}>{h.jenis}</Text>
                  {h.jarakSejakServisKm === null || h.jarakSetelahKm === null || h.sisaSetelahKm === null ? (
                    <Text style={styles.info}>Catat servis pertama untuk mulai menghitung.</Text>
                  ) : (
                    <Text style={styles.info}>
                      {formatKm(h.jarakSejakServisKm)} km sejak servis → {formatKm(h.jarakSetelahKm)} km (interval{' '}
                      {formatKm(h.intervalKm)} km) ·{' '}
                      {h.sisaSetelahKm >= 0
                        ? `sisa ${formatKm(h.sisaSetelahKm)} km`
                        : `lewat ${formatKm(-h.sisaSetelahKm)} km`}
                    </Text>
                  )}
                </View>
              </View>
              <View style={[styles.chip, { backgroundColor: warna.bg }]}>
                <Text style={[styles.chipText, { color: warna.fg }]}>{LABEL_SIMULASI[h.status]}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// 1.3 STYLES
const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: MotoColors.background },
  tengah: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  konten: { padding: 20, gap: 14 },
  kotakInfo: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: MotoColors.accentSoft,
    borderRadius: 14,
    padding: 14,
    alignItems: 'flex-start',
  },
  kotakInfoText: { flex: 1, color: MotoColors.navy, fontSize: 13, lineHeight: 19, fontWeight: '500' },
  card: {
    backgroundColor: MotoColors.card,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: MotoColors.border,
    ...CardShadow,
  },
  barisAtas: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusGps: { flex: 1, fontSize: 15, fontWeight: '700', color: MotoColors.text },
  jarakBesar: { fontSize: 40, fontWeight: '800', color: MotoColors.navy },
  info: { fontSize: 13, color: MotoColors.textSecondary, lineHeight: 18 },
  catatan: { fontSize: 12, color: MotoColors.textSecondary, lineHeight: 17 },
  peringatanKecil: { fontSize: 12, color: StatusColors.segera.fg, fontWeight: '600' },
  judulSeksi: { fontSize: 18, fontWeight: '700', color: MotoColors.text, marginTop: 6 },
  label: { fontSize: 14, fontWeight: '600', color: MotoColors.text },
  input: {
    borderWidth: 1,
    borderColor: MotoColors.border,
    backgroundColor: MotoColors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: MotoColors.text,
  },
  tombol: { backgroundColor: MotoColors.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  tombolBahaya: { backgroundColor: StatusColors.perlu.bar },
  tombolText: { color: MotoColors.onNavy, fontSize: 16, fontWeight: '700' },
  tombolSekunder: {
    backgroundColor: MotoColors.card,
    borderWidth: 1,
    borderColor: MotoColors.border,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolSekunderText: { color: MotoColors.accent, fontSize: 16, fontWeight: '700' },
  tombolKecil: {
    alignSelf: 'flex-start',
    backgroundColor: MotoColors.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tombolKecilText: { color: StatusColors.perlu.fg, fontWeight: '700' },
  kotakError: { backgroundColor: StatusColors.perlu.bg, borderRadius: 14, padding: 14, gap: 10 },
  kotakErrorText: { color: StatusColors.perlu.fg, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  daftar: { gap: 12 },
  baris: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  ikon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  teks: { flex: 1, gap: 2 },
  jenis: { fontSize: 16, fontWeight: '700', color: MotoColors.text },
  chip: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chipText: { fontSize: 13, fontWeight: '700' },
});
