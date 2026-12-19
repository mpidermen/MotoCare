
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { MotoColors } from '@/constants/motocare-theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { MotoCareProvider } from '@/context/motocare-context';
import {
  aturPenangananNotifikasi,
  daftarkanTokenPush,
  dengarPerubahanTokenPush,
  dengarKetukan,
} from '@/services/notifikasi';

SplashScreen.preventAutoHideAsync();

// Atur tampilan notifikasi ketika aplikasi sedang terbuka.
aturPenangananNotifikasi();

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const diGrupAuth = (segments as string[])[0] === '(auth)';

  // Route Guard.
  useEffect(() => {
    if (isLoading) return;

    if (!session && !diGrupAuth) {
      router.replace('/login');
    } else if (session && diGrupAuth) {
      router.replace('/');
    }
  }, [session, isLoading, diGrupAuth, router]);

  // Modul 6: daftarkan token dan pantau perubahan token selama sesi login.
  useEffect(() => {
    if (!session?.user.id) return;

    const userId = session.user.id;
    const hentikanListener = dengarPerubahanTokenPush(userId);

    daftarkanTokenPush(userId).catch((error: unknown) => {
      console.warn(
        'Registrasi push notification gagal:',
        error instanceof Error ? error.message : error,
      );
    });

    return hentikanListener;
  }, [session?.user.id]);

  // Modul 5 dan 6: ketukan notifikasi membuka halaman pengingat.
  useEffect(() => {
    if (!session) return;

    return dengarKetukan(() => {
      router.push('/pengingat');
    });
  }, [session, router]);

  const sedangMengalihkan =
    isLoading ||
    (!session && !diGrupAuth) ||
    (!!session && diGrupAuth);

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: MotoColors.navy },
          headerTintColor: MotoColors.onNavy,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: MotoColors.background },
        }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="riwayat/index"
          options={{ title: 'Riwayat Servis' }}
        />
        <Stack.Screen
          name="riwayat/[id]"
          options={{ title: 'Detail Servis' }}
        />
        <Stack.Screen
          name="tambah-servis"
          options={{ title: 'Tambah Servis', presentation: 'modal' }}
        />
        <Stack.Screen
          name="tambah-motor"
          options={{ title: 'Tambah Motor', presentation: 'modal' }}
        />
        <Stack.Screen
          name="ubah-motor"
          options={{ title: 'Ubah Data Motor', presentation: 'modal' }}
        />
        <Stack.Screen
          name="pengingat"
          options={{ title: 'Pengingat Servis' }}
        />
      </Stack>

      {sedangMengalihkan && (
        <View style={styles.pemuatan}>
          <ActivityIndicator size="large" color={MotoColors.accent} />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider
      value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />

      <AuthProvider>
        <AuthedApp />
      </AuthProvider>
    </ThemeProvider>
  );
}

function AuthedApp() {
  const { user } = useAuth();

  return (
    <MotoCareProvider key={user?.id ?? 'tamu'}>
      <RootNavigator />
    </MotoCareProvider>
  );
}

const styles = StyleSheet.create({
  pemuatan: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: MotoColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
