
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  useColorScheme,
  View,
} from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { MotoColors } from '@/constants/motocare-theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { MotoCareProvider } from '@/context/motocare-context';
import { AppThemeProvider, useAppTheme } from '@/context/theme-context';
import {
  aturPenangananNotifikasi,
  daftarkanTokenPush,
  dengarPerubahanTokenPush,
  dengarKetukan,
  ambilResponsNotifikasiTerakhir,
  bersihkanResponsNotifikasiTerakhir,
  tujuanDariNotifikasi,
} from '@/services/notifikasi';

SplashScreen.preventAutoHideAsync();

// Atur tampilan notifikasi ketika aplikasi sedang terbuka.
aturPenangananNotifikasi();

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const darkMode = useColorScheme() === 'dark';

  // Simpan sesi terbaru agar listener notifikasi yang dipasang sekali tetap akurat.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pendingKetukanRef = useRef<{ data: unknown; identifier: string } | null>(null);
  const ketukanDiprosesRef = useRef(new Set<string>());

  const prosesKetukanNotifikasi = useCallback(
    (data: unknown, identifier: string) => {
      if (!sessionRef.current) {
        pendingKetukanRef.current = { data, identifier };
        return;
      }

      if (ketukanDiprosesRef.current.has(identifier)) return;

      const tujuan = tujuanDariNotifikasi(data);
      ketukanDiprosesRef.current.add(identifier);

      if (tujuan) {
        // Ketukan push membuka kotak masuk; detail pesan dipilih dari daftar notifikasi.
        router.push('/notifikasi');
      }

      // Hindari respons cold-start yang sama diproses lagi pada pembukaan berikutnya.
      bersihkanResponsNotifikasiTerakhir().catch((error: unknown) => {
        console.warn('Gagal membersihkan respons notifikasi:', error);
      });
    },
    [router],
  );

  const diGrupAuth = (segments as string[])[0] === '(auth)';

  // Route Guard.
  useEffect(() => {
    if (isLoading) return;

    if (!session && !diGrupAuth) {
      router.replace('/login');
    } else if (session && diGrupAuth) {
      router.replace('/(tabs)');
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

  // Pasang listener sejak root aktif dan periksa respons yang membuka aplikasi
  // dari kondisi terminated (cold-start). Identifier mencegah event ganda.
  useEffect(() => {
    const hentikan = dengarKetukan(prosesKetukanNotifikasi);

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
        console.warn('Gagal membaca respons notifikasi terakhir:', error);
      });

    return hentikan;
  }, [prosesKetukanNotifikasi]);

  // Jika pengguna mengetuk notifikasi sebelum sesi selesai dipulihkan,
  // lanjutkan navigasi setelah sesi tersedia.
  useEffect(() => {
    if (!session) return;

    const pending = pendingKetukanRef.current;
    if (!pending) return;

    pendingKetukanRef.current = null;
    prosesKetukanNotifikasi(pending.data, pending.identifier);
  }, [session?.user.id, prosesKetukanNotifikasi]);

  const sedangMengalihkan =
    isLoading ||
    (!session && !diGrupAuth) ||
    (!!session && diGrupAuth);

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: darkMode ? '#111E33' : MotoColors.navy },
          headerTintColor: MotoColors.onNavy,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: darkMode ? '#0B1424' : MotoColors.background },
        }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="riwayat/[id]"
          options={{ title: 'Detail Servis' }}
        />
        {/* Gunakan card pada Android agar window mengikuti resize keyboard.
            Presentation modal native dapat mempertahankan tinggi jendela dan
            membuat form tertutup keyboard meskipun layar memakai KeyboardAvoidingView. */}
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
        <Stack.Screen name="pengaturan" options={{ title: 'Pengaturan' }} />
        <Stack.Screen name="notifikasi" options={{ title: 'Pusat Notifikasi' }} />
        <Stack.Screen name="statistik" options={{ title: 'Statistik Servis' }} />
        <Stack.Screen name="jenis-servis" options={{ title: 'Jenis Servis' }} />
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
    <AppThemeProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <GlobalStatusBar />
        <AnimatedSplashOverlay />
        <AuthProvider>
          <AuthedApp />
        </AuthProvider>
      </ThemeProvider>
    </AppThemeProvider>
  );
}

function GlobalStatusBar() {
  const { resolved } = useAppTheme();

  return (
    <StatusBar
      barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'}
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
    backgroundColor: MotoColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
