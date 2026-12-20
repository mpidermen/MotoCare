import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MerekPicker } from '@/components/motocare/merek-picker';
import { useAppTheme } from '@/context/theme-context';
import { MotoColors, StatusColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';

// Halaman /tambah-motor (modal): menambah motor baru ke akun yang sedang login.
// Satu akun boleh punya banyak motor.
export default function TambahMotorScreen() {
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
  const { tambahMotor } = useMotoCare();

  const [nama, setNama] = useState('');
  const [merek, setMerek] = useState('');
  const [model, setModel] = useState('');
  const [kilometer, setKilometer] = useState('');
  const [loading, setLoading] = useState(false);
  const [pesanError, setPesanError] = useState('');

  const simpan = async () => {
    if (loading) return; // cegah klik ganda
    setPesanError('');
    const angka = Number(kilometer.replace(/\D/g, ''));

    if (nama.trim() === '' || merek.trim() === '') {
      setPesanError('Data belum lengkap: nama motor dan merek wajib diisi.');
      return;
    }
    if (kilometer.trim() === '' || Number.isNaN(angka)) {
      setPesanError('Kilometer tidak valid: masukkan angka kilometer yang benar.');
      return;
    }

    setLoading(true);
    try {
      await tambahMotor({
        nama: nama.trim(),
        merek: merek.trim(),
        model: model.trim(),
        kilometerSaatIni: angka,
      });
      router.back();
    } catch (e) {
      setPesanError(e instanceof Error ? e.message : 'Gagal menambah motor.');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView ref={scrollViewRef} keyboardDismissMode="on-drag"
      style={[styles.layar, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
      <Text style={[styles.label, { color: colors.text }]}>Nama motor</Text>
      <TextInput
        value={nama}
        onChangeText={setNama}
        placeholder="Contoh: Honda Vario 150"
        placeholderTextColor={colors.textSecondary}
        editable={!loading}
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />

      <Text style={[styles.label, { color: colors.text }]}>Merek</Text>
      <TextInput
        value={merek}
        onChangeText={setMerek}
        placeholder="Contoh: Honda"
        placeholderTextColor={colors.textSecondary}
        editable={!loading}
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />
      <MerekPicker merekTerpilih={merek} onPilih={setMerek} />

      <Text style={[styles.label, { color: colors.text }]}>Model (opsional)</Text>
      <TextInput
        value={model}
        onChangeText={setModel}
        placeholder="Contoh: Vario 150"
        placeholderTextColor={colors.textSecondary}
        editable={!loading}
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />

      <Text style={[styles.label, { color: colors.text }]}>Kilometer saat ini</Text>
      <TextInput
        value={kilometer}
        onChangeText={setKilometer}
        placeholder="Contoh: 12450"
        placeholderTextColor={colors.textSecondary}
        keyboardType="numeric"
        editable={!loading}
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />

      {pesanError !== '' && (
        <View style={[styles.kotakError, { borderColor: colors.border }]}>
          <Text style={styles.kotakErrorText}>{pesanError}</Text>
        </View>
      )}

      <Pressable
        style={[styles.tombol, loading && { opacity: 0.6 }]}
        onPress={simpan}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color={MotoColors.onNavy} />
        ) : (
          <Text style={styles.tombolText}>Simpan Motor</Text>
        )}
      </Pressable>
      <Pressable style={[styles.tombolSekunder, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.back()} disabled={loading}>
        <Text style={[styles.tombolSekunderText, { color: colors.accent }]}>Batal</Text>
      </Pressable>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  layar: {
    flex: 1,
    backgroundColor: MotoColors.background,
  },
  konten: {
    padding: 20,
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: MotoColors.text,
    marginBottom: -8,
  },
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
  kotakError: {
    backgroundColor: StatusColors.perlu.bg,
    borderRadius: 14,
    padding: 14,
  },
  kotakErrorText: {
    color: StatusColors.perlu.fg,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  tombol: {
    backgroundColor: MotoColors.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolText: {
    color: MotoColors.onNavy,
    fontSize: 16,
    fontWeight: '700',
  },
  tombolSekunder: {
    backgroundColor: MotoColors.card,
    borderWidth: 1,
    borderColor: MotoColors.border,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolSekunderText: {
    color: MotoColors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
});
