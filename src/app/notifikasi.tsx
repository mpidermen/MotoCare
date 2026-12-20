import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppTheme } from '@/context/theme-context';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

type NotifikasiRow = { id: number; judul: string; isi: string; data: Record<string, unknown>; dibuat_pada: string; dibaca_pada: string | null };
export default function NotifikasiScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const [items, setItems] = useState<NotifikasiRow[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const muat = useCallback(async (tarik = false) => {
    if (!user?.id) return;
    tarik ? setRefreshing(true) : setMemuat(true);
    setError('');
    const { data, error: galat } = await supabase.from('notifikasi_pengguna').select('id,judul,isi,data,dibuat_pada,dibaca_pada').eq('user_id', user.id).order('dibuat_pada', { ascending: false }).limit(100).returns<NotifikasiRow[]>();
    if (galat) setError(galat.message); else setItems(data ?? []);
    setMemuat(false); setRefreshing(false);
  }, [user?.id]);
  useEffect(() => { void muat(); }, [muat]);
  const bukaDetail = (item: NotifikasiRow) => {
    router.push({ pathname: '/notifikasi/[id]', params: { id: String(item.id) } });
  };
  const tandaiSemua = async () => {
    const { error: galat } = await supabase.from('notifikasi_pengguna').update({ dibaca_pada: new Date().toISOString() }).eq('user_id', user?.id).is('dibaca_pada', null);
    if (galat) { Alert.alert('Gagal memperbarui', galat.message); return; }
    const waktu = new Date().toISOString();
    setItems((lama) => lama.map((n) => ({ ...n, dibaca_pada: n.dibaca_pada ?? waktu })));
  };
  const hapusSemua = () => Alert.alert('Hapus semua notifikasi?', 'Riwayat notifikasi di kotak masuk akan dihapus.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Hapus', style: 'destructive', onPress: async () => {
      const { error: galat } = await supabase.from('notifikasi_pengguna').delete().eq('user_id', user?.id);
      if (galat) Alert.alert('Gagal menghapus', galat.message); else setItems([]);
    } },
  ]);
  const belumDibaca = items.filter((n) => !n.dibaca_pada).length;
  return <View style={[styles.layar, { backgroundColor: colors.background }]}>
    <View style={[styles.toolbar, { backgroundColor: colors.background }]}><View><Text style={[styles.ringkasan, { color: colors.text }]}>{items.length} notifikasi</Text><Text style={[styles.subRingkasan, { color: colors.textSecondary }]}>{belumDibaca} belum dibaca</Text></View><View style={styles.aksi}><Pressable onPress={tandaiSemua} disabled={belumDibaca === 0}><Text style={[styles.link, belumDibaca === 0 && styles.redup]}>Baca semua</Text></Pressable><Pressable onPress={hapusSemua} disabled={items.length === 0}><Ionicons name="trash-outline" size={19} color={items.length ? colors.danger : colors.textDisabled} /></Pressable></View></View>
    {memuat ? <View style={styles.tengah}><ActivityIndicator size="large" color={colors.accent} /></View> : error ? <View style={styles.kosong}><Ionicons name="cloud-offline-outline" size={34} color={colors.textSecondary} /><Text style={[styles.kosongJudul, { color: colors.text }]}>Gagal memuat notifikasi</Text><Text style={[styles.kosongIsi, { color: colors.textSecondary }]}>{error}</Text><Pressable onPress={() => muat()}><Text style={[styles.link, { color: colors.accent }]}>Coba lagi</Text></Pressable></View> :
      <ScrollView contentContainerStyle={[styles.daftar, { paddingBottom: insets.bottom + 24 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => muat(true)} />}>
        {items.length === 0 ? <View style={styles.kosong}><Ionicons name="notifications-off-outline" size={42} color={colors.textSecondary} /><Text style={[styles.kosongJudul, { color: colors.text }]}>Belum ada notifikasi</Text><Text style={[styles.kosongIsi, { color: colors.textSecondary }]}>Pemberitahuan pengingat servis akan muncul di sini.</Text></View> :
          items.map((item) => <Pressable key={item.id} style={[styles.item, { backgroundColor: colors.card, borderColor: colors.border }, !item.dibaca_pada && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]} onPress={() => bukaDetail(item)}><View style={styles.itemIkon}><Ionicons name="notifications" size={20} color={colors.accent} /></View><View style={styles.itemIsi}><View style={styles.judulBaris}><Text style={[styles.judulItem, { color: colors.text }]}>{item.judul}</Text>{!item.dibaca_pada && <View style={styles.dot} />}</View><Text style={[styles.isiItem, { color: colors.textSecondary }]} numberOfLines={2}>{item.isi}</Text><Text style={[styles.tanggal, { color: colors.textSecondary }]}>{new Date(item.dibuat_pada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</Text></View><Ionicons name="chevron-forward" size={17} color={colors.textSecondary} /></Pressable>)}
      </ScrollView>}
  </View>;
}
const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar: { flex: 1, backgroundColor: c.background }, toolbar: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ringkasan: { color: c.text, fontSize: 15, fontWeight: '800' }, subRingkasan: { color: c.textSecondary, fontSize: 12, marginTop: 2 }, aksi: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  link: { color: c.accent, fontWeight: '700', fontSize: 13 }, redup: { color: c.textDisabled }, daftar: { paddingHorizontal: 16, gap: 10 },
  item: { backgroundColor: c.card, borderRadius: 15, borderWidth: 1, borderColor: c.border, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  itemBaru: { borderColor: c.accent, backgroundColor: c.accentSoft }, itemIkon: { width: 38, height: 38, borderRadius: 12, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  itemIsi: { flex: 1, gap: 5 }, judulBaris: { flexDirection: 'row', alignItems: 'center', gap: 7 }, judulItem: { color: c.text, fontSize: 14, fontWeight: '800', flex: 1 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.primary }, isiItem: { color: c.textSecondary, fontSize: 13, lineHeight: 19 }, tanggal: { color: c.textSecondary, fontSize: 11 },
  tengah: { flex: 1, alignItems: 'center', justifyContent: 'center' }, kosong: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  kosongJudul: { color: c.text, fontSize: 16, fontWeight: '800', textAlign: 'center' }, kosongIsi: { color: c.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
