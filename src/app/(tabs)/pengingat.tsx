import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotorSwitcher } from '@/components/motocare/motor-switcher';
import { SheetModal } from '@/components/motocare/sheet-modal';
import { CardShadow, MotoColors, StatusColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import {
  cariIkon,
  formatKm,
  formatTanggal,
  hitungPengingat,
  LABEL_STATUS,
  type JadwalPengingat,
  type TipePengingat,
} from '@/data/motocare';
import { useAppTheme } from '@/context/theme-context';
import { gabungTanggalJam, jamLokal, tanggalLokal } from '@/lib/jadwal';

/*
=========================================
TABLE OF CONTENTS  (MODUL 5 - expo-notifications)
1.1 IMPORTS
1.2 SCREEN
    2.1 STATE      : data dari context, isian form
    2.2 FUNCTION   : buka form, validasi + simpan, aktif/nonaktif, hapus, teks jadwal
    2.3 RENDER     : status izin, daftar pengingat motor aktif, form (SheetModal)
1.3 STYLES
Penjadwalan notifikasi ada di services/pengingat-service.ts, bukan di layar ini.
=========================================
*/

function teksJadwal(p: JadwalPengingat): string {
  if (!p.aktif) return 'Nonaktif';
  if (!p.waktuPengingat) return '-';
  const d = new Date(p.waktuPengingat);
  const waktu = `${formatTanggal(tanggalLokal(d))}, ${jamLokal(d)}`;
  const ulang = p.ulangHari ? ` · ulang tiap ${p.ulangHari} hari` : '';
  if (d.getTime() <= Date.now() && !p.ulangHari) return `Sudah lewat (${waktu})`;
  return `Berikutnya: ${waktu}${ulang}`;
}

export default function PengingatScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { motorId, pengingatId } = useLocalSearchParams<{
    motorId?: string;
    pengingatId?: string;
  }>();
  const motorDariNotifikasiRef = useRef<string | null>(null);

  // 2.1 STATE
  const {
    motor,
    adaMotor,
    daftarMotor,
    isLoading,
    pilihMotor,
    riwayat,
    aturan,
    jadwalPengingat,
    errorPengingat,
    izinNotifikasi,
    mintaIzinNotifikasi,
    tambahPengingat,
    ubahPengingat,
    hapusPengingat,
  } = useMotoCare();

  const [formTerbuka, setFormTerbuka] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [tipe, setTipe] = useState<TipePengingat>('waktu');
  const [jenis, setJenis] = useState(aturan[0]?.jenis ?? '');
  const [tanggal, setTanggal] = useState('');
  const [jam, setJam] = useState('09:00');
  const [ulang, setUlang] = useState('');
  const [loading, setLoading] = useState(false);
  const [pesanError, setPesanError] = useState('');
  const [sibukId, setSibukId] = useState<number | null>(null);
  const [konfirmasiHapusId, setKonfirmasiHapusId] = useState<number | null>(null);

  // Jika notifikasi menyertakan motorId, pilih motor tersebut sebelum menampilkan daftar.
  useEffect(() => {
    if (!motorId || isLoading || motorDariNotifikasiRef.current === motorId) return;

    const motorTujuanAda = daftarMotor.some((item) => item.id === motorId);
    if (!motorTujuanAda) return;

    motorDariNotifikasiRef.current = motorId;
    pilihMotor(motorId);
  }, [motorId, isLoading, daftarMotor, pilihMotor]);

  // Hanya pengingat milik motor yang sedang dipilih (pengingat motor lain tidak tercampur)
  const daftar = jadwalPengingat.filter((p) => p.motorId === motor.id);
  const statusKm = hitungPengingat(
    motor.kilometerSaatIni,
    riwayat,
    aturan,
  );

  // 2.2 FUNCTION
  const bukaFormBaru = () => {
    const besok30 = new Date();
    besok30.setDate(besok30.getDate() + 30);
    setEditId(null);
    setTipe('waktu');
    setJenis(aturan[0]?.jenis ?? '');
    setTanggal(tanggalLokal(besok30));
    setJam('09:00');
    setUlang('');
    setPesanError('');
    setFormTerbuka(true);
  };

  const bukaFormUbah = (p: JadwalPengingat) => {
    setEditId(p.id);
    setTipe(p.tipe);
    setJenis(p.jenis);
    if (p.waktuPengingat) {
      const d = new Date(p.waktuPengingat);
      setTanggal(tanggalLokal(d));
      setJam(jamLokal(d));
    } else {
      setTanggal('');
      setJam('09:00');
    }
    setUlang(p.ulangHari ? String(p.ulangHari) : '');
    setPesanError('');
    setFormTerbuka(true);
  };

  const simpan = async () => {
    if (loading) return; // cegah klik ganda
    setPesanError('');

    let waktuIso: string | null = null;
    let ulangHari: number | null = null;

    if (tipe === 'waktu') {
      const waktu = gabungTanggalJam(tanggal, jam);
      if (!waktu) {
        setPesanError('Tanggal atau jam tidak valid. Gunakan format 2026-12-31 dan 09:00.');
        return;
      }
      if (ulang.trim() !== '') {
        const n = Number(ulang);
        if (!Number.isInteger(n) || n < 1 || n > 365) {
          setPesanError('Pengulangan harus angka bulat 1 sampai 365 hari, atau kosongkan.');
          return;
        }
        ulangHari = n;
      }
      if (waktu.getTime() <= Date.now() && ulangHari === null) {
        setPesanError('Waktu pengingat sudah lewat. Pilih waktu yang akan datang.');
        return;
      }
      waktuIso = waktu.toISOString();
    } else {
      // Satu pengingat kilometer per jenis servis untuk satu motor
      const kembar = jadwalPengingat.some(
        (p) => p.motorId === motor.id && p.tipe === 'km' && p.jenis === jenis && p.id !== editId,
      );
      if (kembar) {
        setPesanError(`Pengingat kilometer untuk ${jenis} sudah ada pada ${motor.nama}.`);
        return;
      }
    }

    setLoading(true);
    try {
      if (editId === null) {
        await tambahPengingat({
          motorId: motor.id,
          jenis,
          tipe,
          waktuPengingat: waktuIso,
          ulangHari,
          aktif: true,
        });
      } else {
        await ubahPengingat(editId, {
          jenis,
          ...(tipe === 'waktu' ? { waktuPengingat: waktuIso, ulangHari } : {}),
        });
      }
      setFormTerbuka(false);
    } catch (e) {
      setPesanError(e instanceof Error ? e.message : 'Gagal menyimpan pengingat.');
    } finally {
      setLoading(false);
    }
  };

  const gantiAktif = async (p: JadwalPengingat, nilai: boolean) => {
    if (sibukId !== null) return;
    setSibukId(p.id);
    try {
      await ubahPengingat(p.id, { aktif: nilai });
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Tidak dapat mengubah pengingat.');
    } finally {
      setSibukId(null);
    }
  };

  // Hapus dengan dua ketukan (Alert dengan tombol tidak berfungsi di web)
  const hapus = async (p: JadwalPengingat) => {
    if (sibukId !== null) return;
    if (konfirmasiHapusId !== p.id) {
      setKonfirmasiHapusId(p.id);
      return;
    }
    setKonfirmasiHapusId(null);
    setSibukId(p.id);
    try {
      await hapusPengingat(p.id);
    } catch (e) {
      Alert.alert('Gagal menghapus', e instanceof Error ? e.message : 'Coba lagi.');
    } finally {
      setSibukId(null);
    }
  };

  const mintaIzin = async () => {
    try {
      await mintaIzinNotifikasi();
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Tidak dapat meminta izin.');
    }
  };

  // 2.3 RENDER
  if (!adaMotor) {
    return (
      <View style={[styles.layar, styles.tengah, { backgroundColor: colors.background }]}>
        <Text style={[styles.judulSeksi, { color: colors.text }]}>Belum ada motor</Text>
        <Text style={[styles.info, { color: colors.textSecondary }]}>Tambahkan motor dulu untuk membuat pengingat servis.</Text>
        <Pressable style={styles.tombol} onPress={() => router.replace('/tambah-motor')}>
          <Text style={styles.tombolText}>Tambah Motor</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.layar, { backgroundColor: colors.background }]}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
        {/* Status izin notifikasi */}
        {izinNotifikasi === 'diizinkan' && (
          <View style={[styles.kotak, { backgroundColor: StatusColors.aman.bg }]}>
            <Ionicons name="notifications" size={20} color={StatusColors.aman.fg} />
            <Text style={[styles.kotakText, { color: StatusColors.aman.fg }]}>Notifikasi aktif</Text>
          </View>
        )}
        {izinNotifikasi === 'belum' && (
          <View style={[styles.kotak, styles.kotakKolom, { backgroundColor: MotoColors.accentSoft }]}>
            <Text style={[styles.kotakText, { color: MotoColors.navy }]}>
              Izinkan notifikasi supaya pengingat bisa muncul di HP Anda.
            </Text>
            <Pressable style={styles.tombolKecil} onPress={mintaIzin}>
              <Text style={styles.tombolKecilText}>Izinkan Notifikasi</Text>
            </Pressable>
          </View>
        )}
        {izinNotifikasi === 'ditolak' && (
          <View style={[styles.kotak, styles.kotakKolom, { backgroundColor: StatusColors.perlu.bg }]}>
            <Text style={[styles.kotakText, { color: StatusColors.perlu.fg }]}>
              Notifikasi diblokir, jadi pengingat tidak akan berbunyi. Aktifkan lewat Pengaturan.
            </Text>
            <Pressable style={styles.tombolKecil} onPress={() => Linking.openSettings()}>
              <Text style={styles.tombolKecilText}>Buka Pengaturan</Text>
            </Pressable>
          </View>
        )}
        {izinNotifikasi === 'tidak-didukung' && (
          <View style={[styles.kotak, { backgroundColor: StatusColors.belum.bg }]}>
            <Text style={[styles.kotakText, { color: StatusColors.belum.fg }]}>
              Notifikasi tidak didukung di web. Pengaturan tetap tersimpan; jalankan di HP agar berbunyi.
            </Text>
          </View>
        )}
        {errorPengingat !== null && (
          <View style={[styles.kotak, { backgroundColor: StatusColors.perlu.bg }]}>
            <Text style={[styles.kotakText, { color: StatusColors.perlu.fg }]}>{errorPengingat}</Text>
          </View>
        )}

        <MotorSwitcher
          daftarMotor={daftarMotor}
          motorAktifId={motor.id}
          onPilih={pilihMotor}
          onTambah={() => router.push('/tambah-motor')}
        />

        <View style={styles.judulBaris}>
          <Text style={[styles.judulSeksi, { color: colors.text }]}>Pengingat {motor.nama}</Text>
          <Pressable onPress={bukaFormBaru} hitSlop={8} style={styles.tombolTambah}>
            <Ionicons name="add" size={18} color={MotoColors.onNavy} />
            <Text style={styles.tombolTambahText}>Tambah</Text>
          </Pressable>
        </View>

        {daftar.length === 0 && (
          <Text style={styles.info}>
            Belum ada pengingat untuk motor ini. Tekan Tambah untuk membuat pengingat berdasarkan waktu atau
            kilometer.
          </Text>
        )}

        {daftar.map((p) => {
          const hitung = statusKm.find((x) => x.jenis === p.jenis);
          const warna = StatusColors[p.aktif ? 'aman' : 'belum'];
          return (
            <View
              key={p.id}
              style={[
                styles.card, { backgroundColor: colors.card, borderColor: colors.border },
                String(p.id) === pengingatId && styles.cardDisorot,
              ]}>
              <View style={styles.baris}>
                <View style={[styles.ikon, { backgroundColor: warna.bg }]}>
                  <MaterialCommunityIcons name={cariIkon(p.jenis)} size={22} color={warna.fg} />
                </View>
                <View style={styles.teks}>
                  <Text style={[styles.jenis, { color: colors.text }]}>{p.jenis}</Text>
                  <Text style={[styles.tipe, { color: colors.textSecondary }]}>
                    {p.tipe === 'waktu' ? 'Berdasarkan waktu' : 'Berdasarkan kilometer'}
                  </Text>
                </View>
                {sibukId === p.id ? (
                  <ActivityIndicator color={MotoColors.accent} />
                ) : (
                  <Switch
                    value={p.aktif}
                    onValueChange={(v) => gantiAktif(p, v)}
                    trackColor={{ true: MotoColors.accent }}
                  />
                )}
              </View>

              {p.tipe === 'waktu' ? (
                <Text style={[styles.info, { color: colors.textSecondary }]}>{teksJadwal(p)}</Text>
              ) : (
                <Text style={styles.info}>
                  {p.aktif ? '' : 'Nonaktif · '}
                  Dicek saat kilometer diperbarui.
                  {hitung && hitung.status !== 'belum'
                    ? ` Menurut kilometer manual ${formatKm(motor.kilometerSaatIni)} km: ${LABEL_STATUS[hitung.status]}.`
                    : ' Catat servis pertama agar bisa dihitung.'}
                </Text>
              )}

              <View style={styles.aksiBaris}>
                <Pressable style={styles.aksi} onPress={() => bukaFormUbah(p)} disabled={sibukId !== null}>
                  <Text style={styles.aksiText}>Ubah</Text>
                </Pressable>
                <Pressable
                  style={[styles.aksi, { backgroundColor: konfirmasiHapusId === p.id ? StatusColors.perlu.bar : colors.mutedSurface, borderColor: konfirmasiHapusId === p.id ? StatusColors.perlu.bar : colors.border }]}
                  onPress={() => hapus(p)}
                  disabled={sibukId !== null}>
                  <Text style={[styles.aksiText, konfirmasiHapusId === p.id && { color: MotoColors.onNavy }]}>
                    {konfirmasiHapusId === p.id ? 'Tekan lagi untuk hapus' : 'Hapus'}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}

        <Text style={[styles.catatan, { color: colors.textSecondary }]}>
          Pengingat kilometer tidak mengetahui kilometer motor secara otomatis: ia dicek hanya ketika Anda
          memperbarui kilometer. Notifikasi di sini hanya pengingat, bukan sumber data kilometer.
        </Text>
      </ScrollView>

      {/* Form tambah / ubah pengingat */}
      <SheetModal
        visible={formTerbuka}
        judul={editId === null ? 'Tambah Pengingat' : 'Ubah Pengingat'}
        onClose={() => !loading && setFormTerbuka(false)}>
        <Text style={[styles.label, { color: colors.text }]}>Jenis pengingat</Text>
        <View style={styles.chipBaris}>
          {(['waktu', 'km'] as TipePengingat[]).map((t) => {
            const aktif = t === tipe;
            return (
              <Pressable
                key={t}
                disabled={editId !== null} // tipe tidak bisa diganti saat mengubah
                onPress={() => setTipe(t)}
                style={[styles.chip, { backgroundColor: aktif ? colors.accent : colors.card, borderColor: aktif ? colors.accent : colors.border }, editId !== null && !aktif && { opacity: 0.4 }]}>
                <Text style={[styles.chipText, { color: aktif ? colors.onNavy : colors.text }]}>
                  {t === 'waktu' ? 'Berdasarkan waktu' : 'Berdasarkan kilometer'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Jenis servis</Text>
        <View style={styles.chipBaris}>
          {aturan.map((a) => {
            const aktif = a.jenis === jenis;
            return (
              <Pressable
                key={a.jenis}
                onPress={() => setJenis(a.jenis)}
                style={[styles.chip, { backgroundColor: aktif ? colors.accent : colors.card, borderColor: aktif ? colors.accent : colors.border }]}>
                <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>{a.jenis}</Text>
              </Pressable>
            );
          })}
        </View>

        {tipe === 'waktu' ? (
          <>
            <Text style={[styles.label, { color: colors.text }]}>Tanggal (TTTT-BB-HH)</Text>
            <TextInput
              value={tanggal}
              onChangeText={setTanggal}
              placeholder="2026-12-31"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numbers-and-punctuation"
              autoCorrect={false}
              style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
            />
            <Text style={[styles.label, { color: colors.text }]}>Jam (JJ:MM)</Text>
            <TextInput
              value={jam}
              onChangeText={setJam}
              placeholder="09:00"
              placeholderTextColor={MotoColors.textSecondary}
              keyboardType="numbers-and-punctuation"
              autoCorrect={false}
              style={styles.input}
            />
            <Text style={[styles.label, { color: colors.text }]}>Ulangi setiap ... hari (opsional)</Text>
            <TextInput
              value={ulang}
              onChangeText={setUlang}
              placeholder="Contoh: 30, kosongkan untuk sekali saja"
              placeholderTextColor={MotoColors.textSecondary}
              keyboardType="numeric"
              style={styles.input}
            />
          </>
        ) : (
          <Text style={styles.info}>
            Anda akan diberi tahu ketika kilometer yang Anda perbarui membuat {jenis || 'servis ini'} mendekati
            atau melewati intervalnya.
          </Text>
        )}

        {pesanError !== '' && (
          <View style={[styles.kotak, { backgroundColor: StatusColors.perlu.bg }]}>
            <Text style={[styles.kotakText, { color: StatusColors.perlu.fg }]}>{pesanError}</Text>
          </View>
        )}

        <Pressable style={[styles.tombol, loading && { opacity: 0.6 }]} onPress={simpan} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={MotoColors.onNavy} />
          ) : (
            <Text style={styles.tombolText}>{editId === null ? 'Simpan Pengingat' : 'Simpan Perubahan'}</Text>
          )}
        </Pressable>
      </SheetModal>
    </View>
  );
}

// 1.3 STYLES
const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: MotoColors.background },
  tengah: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  konten: { padding: 20, gap: 14 },
  kotak: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14 },
  kotakKolom: { flexDirection: 'column', alignItems: 'flex-start' },
  kotakText: { flex: 0, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  judulBaris: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  judulSeksi: { fontSize: 18, fontWeight: '700', color: MotoColors.text },
  tombolTambah: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: MotoColors.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tombolTambahText: { color: MotoColors.onNavy, fontSize: 14, fontWeight: '700' },
  cardDisorot: {
    borderColor: MotoColors.accent,
    borderWidth: 2,
  },
  card: {
    backgroundColor: MotoColors.card,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: MotoColors.border,
    ...CardShadow,
  },
  baris: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  ikon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  teks: { flex: 1, gap: 2 },
  jenis: { fontSize: 16, fontWeight: '700', color: MotoColors.text },
  tipe: { fontSize: 13, color: MotoColors.textSecondary },
  info: { fontSize: 13, color: MotoColors.textSecondary, lineHeight: 18 },
  catatan: { fontSize: 12, color: MotoColors.textSecondary, lineHeight: 17 },
  aksiBaris: { flexDirection: 'row', gap: 10 },
  aksi: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: MotoColors.background,
    borderWidth: 1,
    borderColor: MotoColors.border,
  },
  aksiBahaya: { backgroundColor: StatusColors.perlu.bar, borderColor: StatusColors.perlu.bar },
  aksiText: { fontSize: 14, fontWeight: '700', color: MotoColors.accent },
  label: { fontSize: 14, fontWeight: '600', color: MotoColors.text },
  chipBaris: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: MotoColors.card,
    borderWidth: 1,
    borderColor: MotoColors.border,
  },
  chipAktif: { backgroundColor: MotoColors.accent, borderColor: MotoColors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: MotoColors.text },
  chipTextAktif: { color: MotoColors.onNavy },
  input: {
    borderWidth: 1,
    borderColor: MotoColors.border,
    backgroundColor: MotoColors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: MotoColors.text,
  },
  tombol: { backgroundColor: MotoColors.accent, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  tombolText: { color: MotoColors.onNavy, fontSize: 16, fontWeight: '700' },
  tombolKecil: {
    backgroundColor: MotoColors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tombolKecilText: { color: MotoColors.onNavy, fontWeight: '700' },
});
