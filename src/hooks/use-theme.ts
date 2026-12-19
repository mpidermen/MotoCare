
import { useColorScheme } from 'react-native';
import { Colors } from '@/constants/theme';

export function useTheme() {
  const scheme = useColorScheme() ?? 'light';
  return Colors[scheme === 'dark' ? 'dark' : 'light'];
}

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light,
) {
  const scheme = useColorScheme() ?? 'light';
  const theme = scheme === 'dark' ? 'dark' : 'light';

  return props[theme] ?? Colors[theme][colorName];
}
