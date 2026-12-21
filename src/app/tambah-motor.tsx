import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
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
import { useMotoCare } from '@/context/motocare-context';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

// Halaman /tambah-motor (modal): menambah motor baru ke akun yang sedang login.
// Satu akun boleh punya banyak motor.
export default function TambahMotorScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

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
          <ActivityIndicator color={colors.onNavy} />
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

const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar: {
    flex: 1,
    backgroundColor: c.background,
  },
  konten: {
    padding: 20,
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
    marginBottom: -8,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: c.text,
  },
  kotakError: {
    backgroundColor: c.status.perlu.bg,
    borderRadius: 14,
    padding: 14,
  },
  kotakErrorText: {
    color: c.status.perlu.fg,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  tombol: {
    backgroundColor: c.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolText: {
    color: c.onNavy,
    fontSize: 16,
    fontWeight: '700',
  },
  tombolSekunder: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolSekunderText: {
    color: c.accent,
    fontSize: 16,
    fontWeight: '700',
  },
});
