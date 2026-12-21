import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cardShadow, Gap, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type AuthLayoutProps = {
  judul: string;
  subjudul: string;
  children: ReactNode;
};

// Kerangka login dan register: blok hero navy dengan logo resmi MotoCare di atas form.
export function AuthLayout({ judul, subjudul, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);

  return (
    <KeyboardAvoidingView
      style={styles.layar}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali ke pengenalan MotoCare"
            onPress={() => router.replace('/onboarding')}
            style={styles.tombolKembali}>
            <Text style={styles.teksKembali}>‹  Kembali</Text>
          </Pressable>
          <View style={styles.logo}>
            <Image
              source={require('@/assets/branding/motocare-mark.png')}
              style={styles.logoImage}
              contentFit="contain"
              accessibilityLabel="Logo MotoCare"
            />
          </View>
          <Text style={styles.brand}>MotoCare</Text>
          <Text style={styles.tagline}>Pengingat servis motor</Text>
        </View>

        <View style={styles.kolom}>
          <View style={styles.kartu}>
            <Text style={styles.judul}>{judul}</Text>
            <Text style={styles.subjudul}>{subjudul}</Text>
            {children}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Gaya form yang dipakai bersama oleh login dan register, mengikuti tema aktif.
const createFormStyles = (c: MotoPalette) =>
  StyleSheet.create({
    label: { fontSize: 14, fontWeight: '600', color: c.text, marginBottom: -8 },
    input: { borderWidth: 1, borderColor: c.inputBorder, backgroundColor: c.inputBackground, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: c.text },
    kotakError: { backgroundColor: c.status.perlu.bg, borderRadius: 14, padding: 14 },
    kotakErrorText: { color: c.status.perlu.fg, fontSize: 14, fontWeight: '600', lineHeight: 20 },
    kotakInfo: { backgroundColor: c.status.aman.bg, borderRadius: 14, padding: 14 },
    kotakInfoText: { color: c.status.aman.fg, fontSize: 14, fontWeight: '600', lineHeight: 20 },
    tombol: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
    tombolNonaktif: { opacity: 0.6 },
    tombolText: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
    tautan: { textAlign: 'center', fontSize: 14, color: c.textSecondary },
    tautanAksen: { color: c.accent, fontWeight: '700' },
  });

export function useFormStyles() {
  return useThemedStyles(createFormStyles);
}

const createStyles = (c: MotoPalette) =>
  StyleSheet.create({
    layar: { flex: 1, backgroundColor: c.background },
    konten: { flexGrow: 1 },
    hero: { backgroundColor: c.navy, alignItems: 'center', paddingBottom: 72, paddingHorizontal: 20, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
    tombolKembali: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 4, marginBottom: 8 },
    teksKembali: { color: c.onNavy, fontSize: 15, fontWeight: '700' },
    logo: { width: 88, height: 88, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    logoImage: { width: 84, height: 84 },
    brand: { marginTop: Gap.md, fontSize: 28, fontWeight: '800', color: c.onNavy },
    tagline: { fontSize: 14, color: c.onNavyMuted, marginTop: 2 },
    kolom: { width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 20, marginTop: -44 },
    kartu: { width: '100%', backgroundColor: c.card, borderRadius: 22, borderWidth: 1, borderColor: c.border, padding: 20, gap: 16, ...cardShadow(c) },
    judul: { fontSize: 22, fontWeight: '800', color: c.text },
    subjudul: { fontSize: 14, color: c.textSecondary, marginTop: -8 },
  });
