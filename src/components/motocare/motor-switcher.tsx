import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import type { Motor } from '@/data/motocare';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type MotorSwitcherProps = {
  daftarMotor: Motor[];
  motorAktifId: string;
  onPilih: (id: string) => void;
  onTambah: () => void;
};

// Baris pilihan motor di dashboard: satu akun boleh punya banyak motor.
// Menekan satu motor menjadikannya motor aktif (kartu, pengingat, dan riwayat ikut berganti).
export function MotorSwitcher({ daftarMotor, motorAktifId, onPilih, onTambah }: MotorSwitcherProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.baris}>
      {daftarMotor.map((m) => {
        const aktif = m.id === motorAktifId;
        return (
          <Pressable
            key={m.id}
            onPress={() => onPilih(m.id)}
            style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }, aktif && styles.chipAktif]}>
            <Text style={[styles.chipText, { color: colors.text }, aktif && styles.chipTextAktif]}>{m.nama}</Text>
          </Pressable>
        );
      })}
      <Pressable onPress={onTambah} style={[styles.chip, styles.chipTambah, { backgroundColor: colors.accentSoft, borderColor: colors.accentSoft }]}>
        <Ionicons name="add" size={16} color={colors.accent} />
        <Text style={styles.chipTambahText}>Tambah Motor</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  baris: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipAktif: {
    backgroundColor: c.navy,
    borderColor: c.navy,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  chipTextAktif: {
    color: c.onNavy,
  },
  chipTambah: {
    backgroundColor: c.accentSoft,
    borderColor: c.accentSoft,
  },
  chipTambahText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.accent,
  },
});
