import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

// Status onboarding adalah preferensi lokal perangkat, sehingga TIDAK disimpan di Supabase.
// Memakai expo-secure-store seperti preferensi tema; di web (tanpa SecureStore) memakai localStorage.
const STORAGE_KEY = 'motocare-onboarding-selesai';
const NILAI_SELESAI = '1';

async function bacaStatus(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === NILAI_SELESAI;
  }
  return (await SecureStore.getItemAsync(STORAGE_KEY)) === NILAI_SELESAI;
}

async function simpanStatus(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, NILAI_SELESAI);
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY, NILAI_SELESAI);
}

type OnboardingContextType = {
  selesai: boolean; // true jika pengguna sudah menyelesaikan atau melewati onboarding
  isLoading: boolean; // true selama status lokal masih dibaca; guard tidak boleh mengarahkan sebelum ini false
  tandaiSelesai: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextType | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [selesai, setSelesai] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let aktif = true;
    bacaStatus()
      .then((nilai) => {
        if (aktif) setSelesai(nilai);
      })
      .catch((galat: unknown) => {
        // Gagal membaca = anggap belum selesai; paling buruk onboarding tampil sekali lagi.
        console.warn('Gagal membaca status onboarding:', galat);
      })
      .finally(() => {
        if (aktif) setIsLoading(false);
      });
    return () => {
      aktif = false;
    };
  }, []);

  const tandaiSelesai = useCallback(async () => {
    // State diperbarui lebih dulu agar navigasi tidak menunggu penyimpanan; kegagalan simpan tidak memblokir pengguna.
    setSelesai(true);
    try {
      await simpanStatus();
    } catch (galat) {
      console.warn('Gagal menyimpan status onboarding:', galat);
    }
  }, []);

  const value = useMemo(() => ({ selesai, isLoading, tandaiSelesai }), [selesai, isLoading, tandaiSelesai]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextType {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding harus dipakai di dalam <OnboardingProvider>.');
  }
  return context;
}
