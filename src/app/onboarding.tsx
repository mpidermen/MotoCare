import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { router } from 'expo-router';
import {
  Animated,
  BackHandler,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  IlustrasiJadwal,
  IlustrasiKondisi,
  IlustrasiMulai,
  IlustrasiRiwayat,
} from '@/components/motocare/onboarding-illustrations';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useOnboarding } from '@/context/onboarding-context';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type Slide = {
  key: string;
  judul: string;
  deskripsi: string;
  Ilustrasi: ComponentType<{ ukuran: number }>;
};

const SLIDES: Slide[] = [
  {
    key: 'kondisi',
    judul: 'Kenali Kondisi Motor Anda',
    deskripsi:
      'Pantau kilometer dan kondisi motor dengan lebih mudah. Semua informasi kendaraan Anda tersimpan dalam satu aplikasi.',
    Ilustrasi: IlustrasiKondisi,
  },
  {
    key: 'jadwal',
    judul: 'Servis Tepat Waktu',
    deskripsi: 'Dapatkan pengingat servis berdasarkan kilometer dan jadwal agar motor tetap terawat.',
    Ilustrasi: IlustrasiJadwal,
  },
  {
    key: 'riwayat',
    judul: 'Semua Riwayat dalam Satu Tempat',
    deskripsi: 'Catat setiap perawatan motor dan lihat riwayat servis kapan saja.',
    Ilustrasi: IlustrasiRiwayat,
  },
  {
    key: 'mulai',
    judul: 'Rawat Motor, Lebih Tenang',
    deskripsi: 'Mulai perjalanan merawat motor Anda bersama MotoCare.',
    Ilustrasi: IlustrasiMulai,
  },
];

const LEBAR_TITIK = 8;
const LEBAR_TITIK_AKTIF = 26;

// Halaman intro yang tampil sekali, sebelum Login, untuk pengguna yang belum pernah membuka aplikasi.
// Selesai atau dilewati -> status disimpan lokal; route guard di _layout.tsx lalu mengarahkan ke Login.
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const styles = useThemedStyles(createStyles);
  const { tandaiSelesai } = useOnboarding();

  const daftarRef = useRef<FlatList<Slide>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [indeks, setIndeks] = useState(0);
  const [menyelesaikan, setMenyelesaikan] = useState(false);
  // Tinggi area slide diukur supaya tiap slide mengisi penuh dan kontennya benar-benar di tengah (item FlatList horizontal tidak selalu meregang).
  const [tinggiDaftar, setTinggiDaftar] = useState(0);

  const terakhir = indeks === SLIDES.length - 1;
  // Ilustrasi menyesuaikan layar: tidak melebihi lebar, dan dibatasi tinggi supaya teks + tombol tetap muat di layar kecil.
  const ukuranIlustrasi = Math.max(220, Math.min(width - 48, height * 0.4, 340));

  // Sinkronkan indeks aktif dengan posisi geser (jalan juga untuk gesekan jari, bukan hanya tombol).
  useEffect(() => {
    const id = scrollX.addListener(({ value }) => {
      setIndeks(Math.max(0, Math.min(SLIDES.length - 1, Math.round(value / width))));
    });
    return () => scrollX.removeListener(id);
  }, [scrollX, width]);

  const keSlide = useCallback(
    (tujuan: number) => {
      daftarRef.current?.scrollToOffset({ offset: tujuan * width, animated: true });
    },
    [width],
  );

  const selesai = useCallback(async () => {
    if (menyelesaikan) return; // cegah ketukan ganda
    setMenyelesaikan(true);
    await tandaiSelesai();
    router.replace('/login'); // setelah selesai, kembali ke halaman Login
  }, [menyelesaikan, tandaiSelesai]);

  const lanjut = () => {
    if (terakhir) void selesai();
    else keSlide(indeks + 1);
  };

  // Tombol kembali Android: mundur satu slide dulu; di slide pertama biarkan perilaku bawaan (keluar aplikasi).
  useEffect(() => {
    const langganan = BackHandler.addEventListener('hardwareBackPress', () => {
      if (indeks > 0) {
        keSlide(indeks - 1);
        return true;
      }
      return false;
    });
    return () => langganan.remove();
  }, [indeks, keSlide]);

  const renderSlide = ({ item, index }: ListRenderItemInfo<Slide>) => {
    const rentang = [(index - 1) * width, index * width, (index + 1) * width];
    const geserIlustrasi = scrollX.interpolate({
      inputRange: rentang,
      outputRange: [width * 0.28, 0, -width * 0.28],
      extrapolate: 'clamp',
    });
    const muncul = scrollX.interpolate({
      inputRange: rentang,
      outputRange: [0, 1, 0],
      extrapolate: 'clamp',
    });
    const Ilustrasi = item.Ilustrasi;
    return (
      <View style={[styles.slide, { width, height: tinggiDaftar > 0 ? tinggiDaftar : undefined }]}>
        <Animated.View
          style={[styles.areaIlustrasi, { opacity: muncul, transform: [{ translateX: geserIlustrasi }] }]}>
          <Ilustrasi ukuran={ukuranIlustrasi} />
        </Animated.View>
        <Animated.View style={[styles.areaTeks, { opacity: muncul }]}>
          <Text style={styles.judul} accessibilityRole="header">
            {item.judul}
          </Text>
          <Text style={styles.deskripsi}>{item.deskripsi}</Text>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={styles.layar}>
      <View style={[styles.atas, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.merek}>MotoCare</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lewati pengenalan"
          hitSlop={12}
          disabled={terakhir || menyelesaikan}
          onPress={() => void selesai()}
          style={[styles.lewati, terakhir && styles.tersembunyi]}>
          <Text style={styles.lewatiText}>Lewati</Text>
        </Pressable>
      </View>

      <Animated.FlatList
        ref={daftarRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: false,
        })}
        style={styles.daftar}
        onLayout={(e) => setTinggiDaftar(e.nativeEvent.layout.height)}
      />

      <View style={[styles.bawah, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
        <View
          style={styles.titikBaris}
          accessible
          accessibilityLabel={`Halaman ${indeks + 1} dari ${SLIDES.length}`}>
          {SLIDES.map((slide, i) => {
            const lebar = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [LEBAR_TITIK, LEBAR_TITIK_AKTIF, LEBAR_TITIK],
              extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [0.35, 1, 0.35],
              extrapolate: 'clamp',
            });
            return <Animated.View key={slide.key} style={[styles.titik, { width: lebar, opacity }]} />;
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={menyelesaikan}
          onPress={lanjut}
          style={({ pressed }) => [styles.tombol, pressed && styles.ditekan, menyelesaikan && styles.nonaktif]}>
          <Text style={styles.tombolText}>{terakhir ? 'Mulai Sekarang' : 'Selanjutnya'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (c: MotoPalette) =>
  StyleSheet.create({
    layar: { flex: 1, backgroundColor: c.background },
    atas: {
      paddingHorizontal: 24,
      paddingBottom: 4,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    merek: { fontSize: 18, fontWeight: '800', color: c.text, letterSpacing: -0.2 },
    lewati: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.mutedSurface },
    lewatiText: { fontSize: 14, fontWeight: '700', color: c.textSecondary },
    tersembunyi: { opacity: 0 },
    daftar: { flex: 1 },
    slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 24 },
    areaIlustrasi: { alignItems: 'center', justifyContent: 'center' },
    areaTeks: { alignItems: 'center', gap: 10, maxWidth: 420 },
    judul: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: c.text, textAlign: 'center', letterSpacing: -0.3 },
    deskripsi: { fontSize: 15, lineHeight: 22, color: c.textSecondary, textAlign: 'center' },
    bawah: { paddingHorizontal: 24, gap: 22, alignItems: 'center' },
    titikBaris: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    titik: { height: LEBAR_TITIK, borderRadius: LEBAR_TITIK / 2, backgroundColor: c.primary },
    tombol: {
      alignSelf: 'stretch',
      maxWidth: 460,
      width: '100%',
      backgroundColor: c.primary,
      borderRadius: 16,
      paddingVertical: 16,
      alignItems: 'center',
    },
    tombolText: { fontSize: 16, fontWeight: '800', color: c.onPrimary },
    ditekan: { opacity: 0.88 },
    nonaktif: { opacity: 0.6 },
  });
