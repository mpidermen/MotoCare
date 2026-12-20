import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { useOnboarding } from '@/context/onboarding-context';

// Pintu masuk aplikasi: pengguna yang belum login diarahkan ke Welcome setelah onboarding.
export default function IndexRedirect() {
  const { session, isLoading } = useAuth();
  const { selesai, isLoading: onboardingMemuat } = useOnboarding();

  if (isLoading || onboardingMemuat) return null;
  if (session) return <Redirect href="/(tabs)" />;
  return <Redirect href={selesai ? '/welcome' : '/onboarding'} />;
}
