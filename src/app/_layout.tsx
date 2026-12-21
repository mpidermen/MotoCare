
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import Constants from 'expo-constants';
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  StatusBar,
  View,
} from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { MotoCareProvider } from '@/context/motocare-context';
import { OnboardingProvider, useOnboarding } from '@/context/onboarding-context';
import { AppThemeProvider, useAppTheme } from '@/context/theme-context';
import {
  aturPenangananNotifikasi,
  daftarkanTokenPush,
  dengarPerubahanTokenPush,
  dengarKetukan,
  ambilResponsNotifikasiTerakhir,
  bersihkanResponsNotifikasiTerakhir,
} from '@/services/notifikasi';

SplashScreen.preventAutoHideAsync();

aturPenangananNotifikasi();

const DI_EXPO_GO = Platform.OS === 'android';

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const {
    selesai: onboardingSelesai,
    isLoading: onboardingMemuat,
    tandaiSelesai,
  } = useOnboarding();
  const { colors } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const pendingKetukanRef = useRef<{
    data: unknown;
    identifier: string;
  } | null>(null);

  const ketukanDiprosesRef = useRef(new Set<string>());

  const prosesKetukanNotifikasi = useCallback(
    (data: unknown, identifier: string) => {
      if (!sessionRef.current) {
        pendingKetukanRef.current = { data, identifier };
        return;
      }

      if (ketukanDiprosesRef.current.has(identifier)) return;

      ketukanDiprosesRef.current.add(identifier);

      const adaTujuan =
        typeof data === 'object' &&
        data !== null &&
        'screen' in data &&
        typeof data.screen === 'string';

      if (adaTujuan) {
        router.push('/notifikasi');
      }

      bersihkanResponsNotifikasiTerakhir().catch((error: unknown) => {
        console.warn(
          'Gagal membersihkan respons notifikasi:',
          error,
        );
      });
    },
    [router],
  );

  const grupAktif = (segments as string[])[0];
  const diGrupAuth = grupAktif === '(auth)';
  const diOnboarding = grupAktif === 'onboarding';
  const statusMemuat = isLoading || onboardingMemuat;

  useEffect(() => {
    if (statusMemuat || !session || onboardingSelesai) return;
    void tandaiSelesai();
  }, [statusMemuat, session, onboardingSelesai, tandaiSelesai]);

  const tujuan: '/(tabs)' | '/onboarding' | '/login' | null =
    statusMemuat
      ? null
      : session
        ? diGrupAuth || diOnboarding
          ? '/(tabs)'
          : null
        : !onboardingSelesai
          ? diOnboarding
            ? null
            : '/onboarding'
          : diGrupAuth || diOnboarding
            ? null
            : '/login';

  useEffect(() => {
    if (tujuan) router.replace(tujuan);
  }, [tujuan, router]);

  // Registrasi remote push hanya dijalankan di luar Expo Go Android.
  useEffect(() => {
    if (!session?.user.id) return;

    if (Platform.OS === 'android' && DI_EXPO_GO) {
      console.log(
        'Registrasi remote push dilewati karena aplikasi berjalan di Expo Go.',
      );
      return;
    }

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

  // Listener ketukan notifikasi tetap aktif untuk notifikasi lokal.
  useEffect(() => {
    const hentikan = dengarKetukan((response) => {
      const data = response.notification.request.content.data;

      const identifier = [
        response.notification.request.identifier,
        response.actionIdentifier,
      ].join(':');

      prosesKetukanNotifikasi(data, identifier);
    });

    ambilResponsNotifikasiTerakhir()
      .then((response) => {
        if (!response) return;

        const identifier = [
          response.notification.request.identifier,
          response.actionIdentifier,
        ].join(':');

        prosesKetukanNotifikasi(
          response.notification.request.content.data,
          identifier,
        );
      })
      .catch((error: unknown) => {
        console.warn(
          'Gagal membaca respons notifikasi terakhir:',
          error,
        );
      });

    return hentikan;
  }, [prosesKetukanNotifikasi]);

  useEffect(() => {
    if (!session) return;

    const pending = pendingKetukanRef.current;
    if (!pending) return;

    pendingKetukanRef.current = null;
    prosesKetukanNotifikasi(pending.data, pending.identifier);
  }, [session?.user.id, prosesKetukanNotifikasi]);

  const sedangMengalihkan = statusMemuat || tujuan !== null;

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.header },
          headerShadowVisible: false,
          headerTintColor: colors.accent,
          headerTitleStyle: {
            fontWeight: '700',
            color: colors.text,
          },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="(auth)"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="index"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="riwayat/[id]"
          options={{ title: 'Detail Servis' }}
        />
        <Stack.Screen
          name="tambah-servis"
          options={{ title: 'Tambah Servis', presentation: 'card' }}
        />
        <Stack.Screen
          name="tambah-motor"
          options={{ title: 'Tambah Motor', presentation: 'card' }}
        />
        <Stack.Screen
          name="ubah-motor"
          options={{ title: 'Ubah Data Motor', presentation: 'card' }}
        />
        <Stack.Screen
          name="pengaturan"
          options={{ title: 'Pengaturan' }}
        />
        <Stack.Screen
          name="notifikasi"
          options={{ title: 'Pusat Notifikasi' }}
        />
        <Stack.Screen
          name="notifikasi/[id]"
          options={{ title: 'Detail Notifikasi' }}
        />
        <Stack.Screen
          name="statistik"
          options={{ title: 'Statistik Servis' }}
        />
        <Stack.Screen
          name="jenis-servis"
          options={{ title: 'Jenis Servis' }}
        />
      </Stack>

      {sedangMengalihkan && (
        <View
          style={[
            styles.pemuatan,
            { backgroundColor: colors.background },
          ]}
        >
          <ActivityIndicator
            size="large"
            color={colors.accent}
          />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <NavigationTheme>
        <GlobalStatusBar />
        <AnimatedSplashOverlay />
        <OnboardingProvider>
          <AuthProvider>
            <AuthedApp />
          </AuthProvider>
        </OnboardingProvider>
      </NavigationTheme>
    </AppThemeProvider>
  );
}

function NavigationTheme({ children }: { children: ReactNode }) {
  const { resolved, colors } = useAppTheme();

  const tema = useMemo(() => {
    const dasar = resolved === 'dark' ? DarkTheme : DefaultTheme;

    return {
      ...dasar,
      colors: {
        ...dasar.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.header,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [resolved, colors]);

  return (
    <ThemeProvider value={tema}>
      {children}
    </ThemeProvider>
  );
}

function GlobalStatusBar() {
  const { resolved } = useAppTheme();

  return (
    <StatusBar
      barStyle={
        resolved === 'dark' ? 'light-content' : 'dark-content'
      }
    />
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
    alignItems: 'center',
    justifyContent: 'center',
  },
});
