import * as SecureStore from 'expo-secure-store';
import { Appearance, useColorScheme } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { DARK_PALETTE, LIGHT_PALETTE, type MotoPalette } from '@/constants/motocare-theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type { MotoPalette };

type ThemeContextValue = {
  mode: ThemeMode; resolved: 'light' | 'dark'; colors: MotoPalette;
  setMode: (mode: ThemeMode) => Promise<void>;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'motocare-theme-mode';

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() ?? 'light';
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);
  const resolved = mode === 'system' ? system : mode;

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(STORAGE_KEY).then((value) => {
      if (!active) return;
      if (value === 'light' || value === 'dark' || value === 'system') setModeState(value);
    }).catch((error) => console.warn('Gagal membaca preferensi tema:', error))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded) Appearance.setColorScheme?.(mode === 'system' ? 'unspecified' : mode);
  }, [loaded, mode]);

  const setMode = useCallback(async (next: ThemeMode) => {
    setModeState(next);
    try { await SecureStore.setItemAsync(STORAGE_KEY, next); }
    catch (error) { console.warn('Gagal menyimpan preferensi tema:', error); }
    Appearance.setColorScheme?.(next === 'system' ? 'unspecified' : next);
  }, []);

  const colors = resolved === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const value = useMemo(() => ({ mode, resolved, colors, setMode }), [mode, resolved, colors, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme harus digunakan di dalam AppThemeProvider.');
  return value;
}
