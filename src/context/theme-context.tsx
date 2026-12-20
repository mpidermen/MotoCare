import * as SecureStore from 'expo-secure-store';
import { Appearance, useColorScheme } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type MotoPalette = {
  background: string; card: string; text: string; textSecondary: string; border: string;
  accent: string; accentSoft: string; navy: string; onNavy: string; mutedSurface: string;
};
const LIGHT: MotoPalette = {
  background: '#F3F6FC', card: '#FFFFFF', text: '#13213A', textSecondary: '#71809A',
  border: '#E2E9F4', accent: '#2563EB', accentSoft: '#E7F0FF', navy: '#10213D',
  onNavy: '#FFFFFF', mutedSurface: '#EDF2FA',
};
const DARK: MotoPalette = {
  background: '#0B1424', card: '#142238', text: '#F1F5FC', textSecondary: '#A8B6CC',
  border: '#293B55', accent: '#75A7FF', accentSoft: '#203A60', navy: '#0E1C31',
  onNavy: '#FFFFFF', mutedSurface: '#1A2B43',
};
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
    if (loaded) Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  }, [loaded, mode]);

  const setMode = useCallback(async (next: ThemeMode) => {
    setModeState(next);
    try { await SecureStore.setItemAsync(STORAGE_KEY, next); }
    catch (error) { console.warn('Gagal menyimpan preferensi tema:', error); }
    Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
  }, []);

  const colors = resolved === 'dark' ? DARK : LIGHT;
  const value = useMemo(() => ({ mode, resolved, colors, setMode }), [mode, resolved, colors, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme harus digunakan di dalam AppThemeProvider.');
  return value;
}
