import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Type, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type ScreenHeaderProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  right?: ReactNode; // aksi di sisi kanan, mis. tombol tambah
};

// Kepala halaman yang sama untuk semua tab: label kecil beraksen, judul besar, lalu subjudul.
export function ScreenHeader({ eyebrow, title, subtitle, right }: ScreenHeaderProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.baris}>
      <View style={styles.teks}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.judul}>{title}</Text>
        {subtitle ? <Text style={styles.subjudul}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const createStyles = (c: MotoPalette) =>
  StyleSheet.create({
    baris: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    teks: { flex: 1, gap: 4 },
    eyebrow: { ...Type.eyebrow, color: c.accent },
    judul: { ...Type.pageTitle, color: c.text },
    subjudul: { ...Type.pageSubtitle, color: c.textSecondary },
  });
