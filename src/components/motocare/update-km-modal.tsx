import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { SheetModal } from '@/components/motocare/sheet-modal';
import { useAppTheme } from '@/context/theme-context';
import { formatKm } from '@/data/motocare';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type UpdateKmModalProps = {
  visible: boolean;
  kilometerSaatIni: number;
  onClose: () => void;
  onSimpan: (kilometerBaru: number) => Promise<void>;
};

export function UpdateKmModal({ visible, kilometerSaatIni, onClose, onSimpan }: UpdateKmModalProps) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Pesan error yang tampil di layar. Alert.alert tidak muncul di web, jadi pesannya juga ditulis di panel.
  const [pesanError, setPesanError] = useState('');

  const tampilkanError = (judul: string, pesan: string) => {
    setPesanError(`${judul}: ${pesan}`);
    Alert.alert(judul, pesan);
  };

  const simpan = async () => {
    if (loading) return; // cegah klik ganda
    setPesanError('');
    const angka = Number(input.replace(/\D/g, ''));

    if (input.trim() === '' || Number.isNaN(angka)) {
      tampilkanError('Kilometer tidak valid', 'Masukkan angka kilometer yang benar.');
      return;
    }
    if (angka < kilometerSaatIni) {
      tampilkanError(
        'Kilometer terlalu kecil',
        `Kilometer baru tidak boleh lebih kecil dari ${formatKm(kilometerSaatIni)} km.`,
      );
      return;
    }

    setLoading(true);
    try {
      await onSimpan(angka);
      setInput('');
    } catch (e) {
      setPesanError(e instanceof Error ? e.message : 'Gagal memperbarui kilometer.');
    } finally {
      setLoading(false);
    }
  };

  const tutup = () => {
    setInput('');
    setPesanError('');
    onClose();
  };

  return (
    <SheetModal visible={visible} judul="Perbarui Kilometer" onClose={tutup}>
      <Text style={styles.label}>Kilometer saat ini: {formatKm(kilometerSaatIni)} km</Text>
      <TextInput
        value={input}
        onChangeText={setInput}
        placeholder="Contoh: 12600"
        placeholderTextColor={colors.placeholder}
        keyboardType="numeric"
        style={styles.input}
      />
      {pesanError !== '' && (
        <View style={styles.kotakError}>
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
          <Text style={styles.tombolText}>Simpan Kilometer</Text>
        )}
      </Pressable>
    </SheetModal>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  label: {
    fontSize: 14,
    color: c.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.background,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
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
});
