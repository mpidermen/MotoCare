import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/theme-context';
import { ServiceHistory } from '@/components/motocare/service-history';
import { useMotoCare } from '@/context/motocare-context';
import { urutkanRiwayat } from '@/data/motocare';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

// Halaman /riwayat : daftar semua riwayat servis dengan filter jenis servis
export default function RiwayatScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { riwayat, aturan } = useMotoCare();
  const { colors } = useAppTheme();

  // Filter disimpan di parameter route (/riwayat?jenis=...), bukan di state
  const { jenis } = useLocalSearchParams<{ jenis?: string }>();

  const daftarFilter = ['Semua', ...aturan.map((a) => a.jenis)];
  const riwayatUrut = urutkanRiwayat(riwayat);
  const riwayatTampil = jenis ? riwayatUrut.filter((r) => r.jenis === jenis) : riwayatUrut;

  // router.setParams: mengubah parameter pada halaman yang sama, tanpa berpindah halaman
  const pilihFilter = (nama: string) => {
    router.setParams({ jenis: nama === 'Semua' ? '' : nama });
  };

  return (
    <ScrollView
      style={[styles.layar, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 }}>CATATAN PERAWATAN</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '900' }}>Riwayat Servis</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Semua aktivitas servis motor Anda tersimpan di sini.</Text>
      </View>
      <Text style={[styles.label, { color: colors.text }]}>Filter jenis servis</Text>
      <View style={styles.chipBaris}>
        {daftarFilter.map((nama) => {
          const aktif = nama === 'Semua' ? !jenis : nama === jenis;
          return (
            <Pressable
              key={nama}
              onPress={() => pilihFilter(nama)}
              style={[styles.chip, { backgroundColor: aktif ? colors.accent : colors.card, borderColor: aktif ? colors.accent : colors.border }]}>
              <Text style={[styles.chipText, { color: aktif ? colors.onNavy : colors.text }]}>{nama}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.jumlah, { color: colors.textSecondary }]}>{riwayatTampil.length} servis ditemukan</Text>

      <ServiceHistory
        riwayat={riwayatTampil}
        onPilih={(id) => router.push({ pathname: '/riwayat/[id]', params: { id: String(id) } })}
      />

      <Pressable
        style={({ pressed }) => [styles.tombol, { backgroundColor: colors.accent }, pressed && styles.ditekan]}
        onPress={() => router.push('/tambah-servis')}>
        <Text style={styles.tombolText}>Tambah Servis</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar: {
    flex: 1,
    backgroundColor: c.background,
  },
  konten: {
    padding: 20,
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  chipBaris: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipAktif: {
    backgroundColor: c.primary,
    borderColor: c.accent,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  chipTextAktif: {
    color: c.onNavy,
  },
  jumlah: {
    fontSize: 14,
    color: c.textSecondary,
  },
  tombol: {
    backgroundColor: c.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolText: {
    color: c.onNavy,
    fontSize: 16,
    fontWeight: '700',
  },
  ditekan: {
    opacity: 0.8,
  },
});
