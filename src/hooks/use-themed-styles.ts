import { useMemo } from 'react';

import type { MotoPalette } from '@/constants/motocare-theme';
import { useAppTheme } from '@/context/theme-context';

/**
 * Membuat StyleSheet yang mengikuti tema aktif.
 *
 * Tulis `const createStyles = (c: MotoPalette) => StyleSheet.create({...})` di level modul
 * (referensinya stabil), lalu di dalam komponen: `const styles = useThemedStyles(createStyles);`.
 * Stylesheet dibuat ulang hanya ketika tema berganti, sehingga seluruh warna ikut berubah
 * tanpa override inline satu per satu.
 */
export function useThemedStyles<T>(factory: (colors: MotoPalette) => T): T {
  const { colors } = useAppTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
