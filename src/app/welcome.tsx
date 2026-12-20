import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.layar, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.konten}>
        <View style={styles.identitas}>
          <View style={styles.logoWrap}>
            <Image source={require('@/assets/branding/motocare-mark.png')} style={styles.logo} contentFit="contain" accessibilityLabel="Logo MotoCare" />
          </View>
          <Text style={styles.merek}>MotoCare</Text>
          <Text style={styles.tagline}>Rawat motor lebih mudah, perjalanan lebih tenang.</Text>
        </View>

        <View style={styles.pengenalan}>
          <Text style={styles.ikonMotor}>🏍️</Text>
          <Text style={styles.judul}>Teman Terbaik{ '\\n' }Perawatan Motor Anda</Text>
          <Text style={styles.deskripsi}>
            Pantau kilometer, catat riwayat servis, dan dapatkan pengingat perawatan motor dalam satu aplikasi.
          </Text>
        </View>

        <View style={styles.aksi}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={({ pressed }) => [styles.tombolUtama, pressed && styles.ditekan]}>
            <Text style={styles.tombolUtamaText}>Masuk</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/register')} style={({ pressed }) => [styles.tombolSekunder, pressed && styles.ditekan]}>
            <Text style={styles.tombolSekunderText}>Buat Akun</Text>
          </Pressable>
          <Text style={styles.catatan}>Sudah punya akun? Pilih Masuk untuk melanjutkan.</Text>
        </View>
      </View>
    </View>
  );
}

const createStyles = (c: MotoPalette) =>
  StyleSheet.create({
    layar: { flex: 1, backgroundColor: c.background, paddingHorizontal: 24 },
    konten: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center', justifyContent: 'space-between', alignItems: 'center' },
    identitas: { alignItems: 'center' },
    logoWrap: { width: 104, height: 104, borderRadius: 30, backgroundColor: c.navy, alignItems: 'center', justifyContent: 'center' },
    logo: { width: 96, height: 96 },
    merek: { marginTop: 12, fontSize: 30, fontWeight: '900', color: c.text, letterSpacing: -0.6 },
    tagline: { marginTop: 4, fontSize: 14, color: c.textSecondary, textAlign: 'center' },
    pengenalan: { alignItems: 'center', gap: 14, paddingHorizontal: 8 },
    ikonMotor: { fontSize: 58 },
    judul: { fontSize: 27, lineHeight: 34, fontWeight: '900', color: c.text, textAlign: 'center' },
    deskripsi: { fontSize: 15, lineHeight: 23, color: c.textSecondary, textAlign: 'center' },
    aksi: { width: '100%', gap: 12 },
    tombolUtama: { width: '100%', backgroundColor: c.primary, borderRadius: 16, paddingVertical: 17, alignItems: 'center' },
    tombolUtamaText: { color: c.onPrimary, fontSize: 16, fontWeight: '800' },
    tombolSekunder: { width: '100%', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
    tombolSekunderText: { color: c.text, fontSize: 16, fontWeight: '800' },
    ditekan: { opacity: 0.8, transform: [{ scale: 0.99 }] },
    catatan: { fontSize: 12, color: c.textSecondary, textAlign: 'center' },
  });
