import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { cariIkon, formatKm, formatTanggal, type RiwayatServis } from '@/data/motocare';
import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type ServiceHistoryProps = {
  riwayat: RiwayatServis[]; // sudah diurutkan dari yang terbaru
  onPilih?: (id: number) => void; // dipanggil saat satu item ditekan (untuk buka halaman detail)
};

// Riwayat servis dalam bentuk timeline: ikon + garis penghubung + kartu isi
export function ServiceHistory({ riwayat, onPilih }: ServiceHistoryProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  if (riwayat.length === 0) {
    return (
      <View style={[styles.kosongBox, { backgroundColor: colors.card }]}>
        <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada riwayat servis.</Text>
      </View>
    );
  }

  return (
    <View>
      {riwayat.map((item, index) => {
        const terakhir = index === riwayat.length - 1;
        return (
          <View key={item.id} style={styles.baris}>
            <View style={styles.kolomTimeline}>
              <View style={[styles.ikon, { backgroundColor: colors.accentSoft }]}>
                <MaterialCommunityIcons
                  name={cariIkon(item.jenis)}
                  size={18}
                  color={colors.accent}
                />
              </View>
              {!terakhir && <View style={[styles.garis, { backgroundColor: colors.border }]} />}
            </View>

            <Pressable
              disabled={!onPilih}
              onPress={() => onPilih?.(item.id)}
              style={({ pressed }) => [
                styles.card, { backgroundColor: colors.card },
                !terakhir && styles.jarakBawah,
                pressed && styles.ditekan,
              ]}>
              <Text style={[styles.jenis, { color: colors.text }]}>{item.jenis}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {formatTanggal(item.tanggal)} · {formatKm(item.kilometer)} km
              </Text>
              {item.catatan.length > 0 && <Text style={[styles.catatan, { color: colors.text }]}>{item.catatan}</Text>}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  baris: {
    flexDirection: 'row',
    gap: 12,
  },
  kolomTimeline: {
    alignItems: 'center',
    width: 40,
  },
  ikon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  garis: {
    flex: 1,
    width: 2,
    backgroundColor: c.border,
    marginVertical: 4,
  },
  card: {
    flex: 1,
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: c.border,
    ...cardShadow(c),
  },
  ditekan: {
    opacity: 0.85,
  },
  jarakBawah: {
    marginBottom: 12,
  },
  jenis: {
    fontSize: 16,
    fontWeight: '700',
    color: c.text,
  },
  meta: {
    fontSize: 14,
    color: c.textSecondary,
  },
  catatan: {
    fontSize: 14,
    color: c.text,
    lineHeight: 20,
    marginTop: 4,
  },
  kosongBox: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  kosong: {
    fontSize: 14,
    color: c.textSecondary,
  },
});
