import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/theme-context';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type NotifikasiRow = {
  id: number;
  judul: string;
  isi: string;
  data: Record<string, unknown>;
  dibuat_pada: string;
  dibaca_pada: string | null;
};

export default function DetailNotifikasiScreen() {
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [item, setItem] = useState<NotifikasiRow | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');

  const muatDetail = useCallback(async () => {
    if (!user?.id || !id) return;
    setMemuat(true);
    setError('');
    const { data, error: galat } = await supabase
      .from('notifikasi_pengguna')
      .select('id,judul,isi,data,dibuat_pada,dibaca_pada')
      .eq('id', Number(id))
      .eq('user_id', user.id)
      .limit(1)
      .returns<NotifikasiRow[]>();

    if (galat) {
      setError(galat.message);
      setItem(null);
    } else if (!data?.[0]) {
      setError('Notifikasi tidak ditemukan atau sudah dihapus.');
      setItem(null);
    } else {
      const notifikasi = data[0];
      setItem(notifikasi);
      if (!notifikasi.dibaca_pada) {
        const waktu = new Date().toISOString();
        const { error: updateError } = await supabase
          .from('notifikasi_pengguna')
          .update({ dibaca_pada: waktu })
          .eq('id', notifikasi.id)
          .eq('user_id', user.id);
        if (updateError) {
          Alert.alert('Gagal memperbarui status', updateError.message);
        } else {
          setItem({ ...notifikasi, dibaca_pada: waktu });
        }
      }
    }
    setMemuat(false);
  }, [id, user?.id]);

  useEffect(() => {
    void muatDetail();
  }, [muatDetail]);

  const tanggal = item
    ? new Date(item.dibuat_pada).toLocaleString('id-ID', {
        dateStyle: 'full',
        timeStyle: 'short',
      })
    : '';

  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      style={[styles.layar, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.konten,
        { paddingTop: 20, paddingBottom: insets.bottom + 28 },
      ]}>
      <Pressable style={[styles.kembali, { backgroundColor: colors.background }]} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={19} color={colors.accent} />
        <Text style={styles.teksKembali}>Kembali ke Pusat Notifikasi</Text>
      </Pressable>

      {memuat ? (
        <View style={styles.tengah}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.bantuan, { color: colors.textSecondary }]}>Memuat detail notifikasi...</Text>
        </View>
      ) : error ? (
        <View style={styles.tengah}>
          <Ionicons name="alert-circle-outline" size={42} color={colors.textSecondary} />
          <Text style={[styles.judul, { color: colors.text }]}>{error}</Text>
          <Pressable onPress={() => void muatDetail()}>
            <Text style={styles.teksKembali}>Coba lagi</Text>
          </Pressable>
        </View>
      ) : item ? (
        <View style={[styles.kartu, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.ikon}>
            <Ionicons name="notifications" size={27} color={colors.accent} />
          </View>
          <View style={styles.status}>
            <View style={styles.statusDot} />
            <Text style={styles.statusTeks}>Sudah dibaca</Text>
          </View>
          <Text style={[styles.judul, { color: colors.text }]}>{item.judul}</Text>
          <Text style={[styles.tanggal, { color: colors.textSecondary }]}>{tanggal}</Text>
          <View style={[styles.pemisah, { backgroundColor: colors.border }]} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>Isi pesan</Text>
          <Text style={[styles.isi, { color: colors.text }]}>{item.isi}</Text>
          <View style={[styles.catatan, { backgroundColor: colors.mutedSurface }]}>
            <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.bantuan, { color: colors.textSecondary }]}>
              Ini adalah detail pemberitahuan MotoCare. Untuk melihat daftar pengingat servis, buka menu Pengingat Servis secara terpisah.
            </Text>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar: { flex: 1, backgroundColor: c.background },
  konten: { flexGrow: 1, paddingHorizontal: 18, gap: 16 },
  kembali: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  teksKembali: { color: c.accent, fontWeight: '700', fontSize: 13 },
  kartu: { backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.border, padding: 20, gap: 12 },
  ikon: { width: 54, height: 54, borderRadius: 17, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', backgroundColor: c.status.aman.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.status.aman.bar },
  statusTeks: { color: c.status.aman.fg, fontSize: 11, fontWeight: '700' },
  judul: { color: c.text, fontSize: 21, fontWeight: '800', lineHeight: 28 },
  tanggal: { color: c.textSecondary, fontSize: 12 },
  pemisah: { height: 1, backgroundColor: c.border, marginVertical: 5 },
  label: { color: c.textSecondary, fontSize: 12, fontWeight: '700' },
  isi: { color: c.text, fontSize: 15, lineHeight: 24 },
  catatan: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: c.background, padding: 12, borderRadius: 12, marginTop: 8 },
  bantuan: { color: c.textSecondary, fontSize: 12, lineHeight: 18, flex: 1 },
  tengah: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
});
