import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import {
  cariIkon,
  formatKm,
  formatTanggal,
  hitungJarakSejakServis,
  type RiwayatServis,
} from '@/data/motocare';
import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type LastServiceCardProps = {
  servis: RiwayatServis | null;
  kilometerSaatIni: number;
};

// Satu kolom informasi kecil: label di atas, nilai di bawah
function InfoItem({ label, nilai }: { label: string; nilai: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={styles.infoItem}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoNilai, { color: colors.text }]}>{nilai}</Text>
    </View>
  );
}

export function LastServiceCard({ servis, kilometerSaatIni }: LastServiceCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  if (!servis) {
    return (
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada servis yang tercatat.</Text>
      </View>
    );
  }

  const jarak = hitungJarakSejakServis(kilometerSaatIni, servis);

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <View style={[styles.ikon, { backgroundColor: colors.accentSoft }]}>
          <MaterialCommunityIcons name={cariIkon(servis.jenis)} size={22} color={colors.accent} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.jenis, { color: colors.text }]}>{servis.jenis}</Text>
          <Text style={[styles.tanggal, { color: colors.textSecondary }]}>{formatTanggal(servis.tanggal)}</Text>
        </View>
      </View>

      <View style={[styles.infoBaris, { backgroundColor: colors.mutedSurface }]} >
        <InfoItem label="Saat servis" nilai={`${formatKm(servis.kilometer)} km`} />
        <View style={[styles.pemisah, { backgroundColor: colors.border }]} />
        <InfoItem label="Sejak servis" nilai={`${formatKm(jarak)} km`} />
      </View>
    </View>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: c.border,
    ...cardShadow(c),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ikon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: c.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  jenis: {
    fontSize: 16,
    fontWeight: '700',
    color: c.text,
  },
  tanggal: {
    fontSize: 14,
    color: c.textSecondary,
    marginTop: 2,
  },
  infoBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.mutedSurface,
    borderRadius: 14,
    paddingVertical: 12,
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  infoLabel: {
    fontSize: 13,
    color: c.textSecondary,
  },
  infoNilai: {
    fontSize: 18,
    fontWeight: '700',
    color: c.text,
  },
  pemisah: {
    width: 1,
    height: 32,
    backgroundColor: c.border,
  },
  kosong: {
    fontSize: 14,
    color: c.textSecondary,
    textAlign: 'center',
  },
});
