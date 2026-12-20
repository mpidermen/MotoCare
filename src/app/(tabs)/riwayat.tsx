import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/theme-context';
import { ServiceHistory } from '@/components/motocare/service-history';
import { MotoColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import { urutkanRiwayat } from '@/data/motocare';

// Halaman /riwayat : daftar semua riwayat servis dengan filter jenis servis
export default function RiwayatScreen() {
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

const styles = StyleSheet.create({
  layar: {
    flex: 1,
    backgroundColor: MotoColors.background,
  },
  konten: {
    padding: 20,
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: MotoColors.text,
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
    backgroundColor: MotoColors.card,
    borderWidth: 1,
    borderColor: MotoColors.border,
  },
  chipAktif: {
    backgroundColor: MotoColors.accent,
    borderColor: MotoColors.accent,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: MotoColors.text,
  },
  chipTextAktif: {
    color: MotoColors.onNavy,
  },
  jumlah: {
    fontSize: 14,
    color: MotoColors.textSecondary,
  },
  tombol: {
    backgroundColor: MotoColors.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolText: {
    color: MotoColors.onNavy,
    fontSize: 16,
    fontWeight: '700',
  },
  ditekan: {
    opacity: 0.8,
  },
});
