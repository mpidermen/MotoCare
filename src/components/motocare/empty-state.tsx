import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useAppTheme } from '@/context/theme-context';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type EmptyStateProps = {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean; // tanpa kartu, untuk dipakai langsung di atas latar halaman
};

// Tampilan "belum ada data" yang seragam: ikon dalam lingkaran lembut, judul, penjelasan, dan satu aksi.
export function EmptyState({ icon, title, description, actionLabel, onAction, compact }: EmptyStateProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.kotak, !compact && styles.kartu]}>
      <View style={styles.lingkaran}>
        <MaterialCommunityIcons name={icon} size={34} color={colors.accent} />
      </View>
      <Text style={styles.judul}>{title}</Text>
      <Text style={styles.deskripsi}>{description}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.tombol, pressed && styles.ditekan]}>
          <Text style={styles.tombolText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (c: MotoPalette) =>
  StyleSheet.create({
    kotak: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 24 },
    kartu: {
      backgroundColor: c.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      ...cardShadow(c),
    },
    lingkaran: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: c.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    judul: { fontSize: 18, fontWeight: '800', color: c.text, textAlign: 'center' },
    deskripsi: { fontSize: 14, lineHeight: 20, color: c.textSecondary, textAlign: 'center', maxWidth: 300 },
    tombol: {
      marginTop: 8,
      backgroundColor: c.primary,
      borderRadius: 14,
      paddingHorizontal: 22,
      paddingVertical: 13,
    },
    tombolText: { color: c.onPrimary, fontSize: 15, fontWeight: '700' },
    ditekan: { opacity: 0.85 },
  });
