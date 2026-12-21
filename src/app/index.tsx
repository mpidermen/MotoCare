import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { useOnboarding } from '@/context/onboarding-context';

// Pintu masuk aplikasi. Tujuan ditentukan dari dua status yang dibaca saat cold start:
//   sudah login                       -> Beranda
//   belum login, belum lihat intro    -> Onboarding
//   belum login, sudah lihat intro    -> Login
// Selama kedua status masih dibaca tidak ada yang dirender (overlay pemuatan di _layout menutupi layar).
export default function IndexRedirect() {
  const { session, isLoading } = useAuth();
  const { selesai, isLoading: onboardingMemuat } = useOnboarding();

  if (isLoading || onboardingMemuat) return null;
  if (session) return <Redirect href="/(tabs)" />;
  return <Redirect href={selesai ? '/login' : '/onboarding'} />;
}
