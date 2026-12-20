import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Alert,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotoColors, StatusColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import { useAppTheme } from '@/context/theme-context';
import { formatKm } from '@/data/motocare';

export default function JenisServisScreen() {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      // Beri Android waktu menyelesaikan resize window sebelum menggulir form.
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 80);
    });
    return () => subscription.remove();
  }, []);
  const { colors } = useAppTheme();
  const { motor, adaMotor, aturan, tambahAturan, ubahAturan, hapusAturan } = useMotoCare();
  const [nama, setNama] = useState('');
  const [interval, setInterval] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setNama('');
    setInterval('');
    setEditId(null);
    setError('');
  }, [motor.id]);

  const resetForm = () => {
    setNama('');
    setInterval('');
    setEditId(null);
    setError('');
  };

  const mulaiUbah = (id: number, jenis: string, intervalKm: number) => {
    setEditId(id);
    setNama(jenis);
    setInterval(String(intervalKm));
    setError('');
  };

  const simpan = async () => {
    if (loading) return;
    const angka = Number(interval.replace(/\D/g, ''));
    if (!nama.trim()) {
      setError('Nama jenis servis wajib diisi.');
      return;
    }
    if (!Number.isSafeInteger(angka) || angka <= 0) {
      setError('Interval kilometer harus berupa angka lebih dari 0.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (editId === null) {
        await tambahAturan(nama, angka);
      } else {
        await ubahAturan(editId, nama, angka);
      }
      resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan aturan servis.');
    } finally {
      setLoading(false);
    }
  };

  const konfirmasiHapus = (id: number, jenis: string) => {
    Alert.alert(
      'Hapus jenis servis?',
      `Aturan "${jenis}" akan dihapus dari motor ${motor.nama}. Riwayat servis yang sudah dicatat tetap disimpan. Pengingat terkait juga akan dihapus.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await hapusAturan(id);
              if (editId === id) resetForm();
            } catch (e) {
              Alert.alert('Gagal menghapus', e instanceof Error ? e.message : 'Silakan coba lagi.');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  if (!adaMotor) {
    return (
      <View style={[styles.tengah, { backgroundColor: colors.background }]}>
        <Text style={[styles.info, { color: colors.textSecondary }]}>Tambahkan motor terlebih dahulu untuk mengatur jenis servis.</Text>
        <Pressable style={styles.tombol} onPress={() => router.push('/tambah-motor')}>
          <Text style={styles.tombolText}>Tambah Motor</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView ref={scrollViewRef} keyboardDismissMode="on-drag"
      style={[styles.layar, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 28 }]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.intro}>
        <Text style={[styles.judul, { color: colors.text }]}>Aturan Servis {motor.nama}</Text>
        <Text style={[styles.info, { color: colors.textSecondary }]}>
          Atur nama servis dan interval kilometer untuk motor ini. Pengaturan motor lain tidak berubah.
        </Text>
      </View>

      {aturan.length === 0 ? (
        <View style={[styles.kosong, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.info, { color: colors.textSecondary }]}>Belum ada jenis servis. Tambahkan jenis servis pertama.</Text>
        </View>
      ) : (
        aturan.map((item) => (
          <View key={item.id ?? item.jenis} style={[styles.kartu, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.baris}>
              <View style={styles.teks}>
                <Text style={[styles.nama, { color: colors.text }]}>{item.jenis}</Text>
                <Text style={[styles.interval, { color: colors.textSecondary }]}>Setiap {formatKm(item.intervalKm)} km</Text>
              </View>
              <Pressable
                style={[styles.ikonAksi, { backgroundColor: colors.mutedSurface }]}
                onPress={() => mulaiUbah(item.id!, item.jenis, item.intervalKm)}
                accessibilityLabel={`Ubah ${item.jenis}`}>
                <Ionicons name="pencil" size={19} color={colors.accent} />
              </Pressable>
              <Pressable
                style={[styles.ikonAksi, { backgroundColor: colors.mutedSurface }]}
                onPress={() => item.id !== undefined && konfirmasiHapus(item.id, item.jenis)}
                accessibilityLabel={`Hapus ${item.jenis}`}>
                <Ionicons name="trash-outline" size={19} color={StatusColors.perlu.fg} />
              </Pressable>
            </View>
            {editId === item.id && (
              <Text style={[styles.catatanEdit, { color: colors.accent }]}>Sedang mengubah aturan ini.</Text>
            )}
          </View>
        ))
      )}

      <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.formJudul, { color: colors.text }]}>{editId === null ? 'Tambah Jenis Servis' : 'Ubah Jenis Servis'}</Text>
        <Text style={[styles.label, { color: colors.text }]} >Nama jenis servis</Text>
        <TextInput
          value={nama}
          onChangeText={setNama}
          placeholder="Contoh: Ganti Filter Udara"
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
          maxLength={80}
        />
        <Text style={[styles.label, { color: colors.text }]}>Interval servis (kilometer)</Text>
        <TextInput
          value={interval}
          onChangeText={setInterval}
          placeholder="Contoh: 6000"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numeric"
          style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
        />
        <Text style={[styles.infoKecil, { color: colors.textSecondary }]}>
          Target servis dihitung dari kilometer terakhir jenis servis tersebut dicatat ditambah interval ini.
        </Text>
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        <Pressable style={[styles.tombol, loading && styles.nonaktif]} onPress={simpan} disabled={loading}>
          {loading ? <ActivityIndicator color={MotoColors.onNavy} /> : <Text style={styles.tombolText}>{editId === null ? 'Tambah Jenis Servis' : 'Simpan Perubahan'}</Text>}
        </Pressable>
        {editId !== null && (
          <Pressable style={[styles.tombolSekunder, { borderColor: colors.border }]} onPress={resetForm} disabled={loading}>
            <Text style={[styles.tombolSekunderText, { color: colors.accent }]}>Batal Mengubah</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: MotoColors.background },
  konten: { padding: 20, gap: 14 },
  intro: { gap: 6 },
  judul: { fontSize: 21, fontWeight: '800', color: MotoColors.text },
  info: { fontSize: 13, lineHeight: 19, color: MotoColors.textSecondary },
  infoKecil: { fontSize: 12, lineHeight: 18, color: MotoColors.textSecondary },
  kartu: { backgroundColor: MotoColors.card, borderWidth: 1, borderColor: MotoColors.border, borderRadius: 16, padding: 14, gap: 8 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  teks: { flex: 1, gap: 3 },
  nama: { fontSize: 15, fontWeight: '700', color: MotoColors.text },
  interval: { fontSize: 13, color: MotoColors.textSecondary },
  ikonAksi: { width: 38, height: 38, borderRadius: 12, backgroundColor: MotoColors.background, alignItems: 'center', justifyContent: 'center' },
  catatanEdit: { fontSize: 12, color: MotoColors.accent, fontWeight: '600' },
  form: { marginTop: 4, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: MotoColors.border, backgroundColor: MotoColors.card, gap: 12 },
  formJudul: { fontSize: 17, fontWeight: '800', color: MotoColors.text },
  label: { fontSize: 13, fontWeight: '700', color: MotoColors.text },
  input: { borderWidth: 1, borderColor: MotoColors.border, backgroundColor: MotoColors.background, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: MotoColors.text },
  error: { color: StatusColors.perlu.fg, fontSize: 13, fontWeight: '600' },
  tombol: { backgroundColor: MotoColors.accent, borderRadius: 13, paddingVertical: 14, alignItems: 'center' },
  tombolText: { color: MotoColors.onNavy, fontSize: 14, fontWeight: '800' },
  tombolSekunder: { borderWidth: 1, borderColor: MotoColors.border, borderRadius: 13, paddingVertical: 13, alignItems: 'center' },
  tombolSekunderText: { color: MotoColors.accent, fontWeight: '700' },
  nonaktif: { opacity: 0.6 },
  tengah: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14, backgroundColor: MotoColors.background },
  kosong: { borderWidth: 1, borderColor: MotoColors.border, backgroundColor: MotoColors.card, borderRadius: 14, padding: 16 },
});
