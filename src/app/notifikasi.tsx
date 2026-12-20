import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotoColors } from '@/constants/motocare-theme';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';

type NotifikasiRow = { id: number; judul: string; isi: string; data: Record<string, unknown>; dibuat_pada: string; dibaca_pada: string | null };
export default function NotifikasiScreen() {
  const insets = useSafeAreaInsets();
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
  const tandaiDibaca = async (item: NotifikasiRow) => {
    if (!item.dibaca_pada) {
      const waktu = new Date().toISOString();
      const { error: galat } = await supabase.from('notifikasi_pengguna').update({ dibaca_pada: waktu }).eq('id', item.id).eq('user_id', user?.id);
      if (galat) { Alert.alert('Gagal memperbarui', galat.message); return; }
      setItems((lama) => lama.map((n) => n.id === item.id ? { ...n, dibaca_pada: waktu } : n));
    }
    const motorId = typeof item.data?.motorId === 'string' ? item.data.motorId : undefined;
    const pengingatId = typeof item.data?.pengingatId === 'number' ? String(item.data.pengingatId) : undefined;
    if (motorId || pengingatId) router.push({ pathname: '/pengingat', params: { ...(motorId ? { motorId } : {}), ...(pengingatId ? { pengingatId } : {}) } });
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
  return <View style={styles.layar}>
    <View style={styles.toolbar}><View><Text style={styles.ringkasan}>{items.length} notifikasi</Text><Text style={styles.subRingkasan}>{belumDibaca} belum dibaca</Text></View><View style={styles.aksi}><Pressable onPress={tandaiSemua} disabled={belumDibaca === 0}><Text style={[styles.link, belumDibaca === 0 && styles.redup]}>Baca semua</Text></Pressable><Pressable onPress={hapusSemua} disabled={items.length === 0}><Ionicons name="trash-outline" size={19} color={items.length ? '#B91C1C' : '#94A3B8'} /></Pressable></View></View>
    {memuat ? <View style={styles.tengah}><ActivityIndicator size="large" color={MotoColors.accent} /></View> : error ? <View style={styles.kosong}><Ionicons name="cloud-offline-outline" size={34} color={MotoColors.textSecondary} /><Text style={styles.kosongJudul}>Gagal memuat notifikasi</Text><Text style={styles.kosongIsi}>{error}</Text><Pressable onPress={() => muat()}><Text style={styles.link}>Coba lagi</Text></Pressable></View> :
      <ScrollView contentContainerStyle={[styles.daftar, { paddingBottom: insets.bottom + 24 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => muat(true)} />}>
        {items.length === 0 ? <View style={styles.kosong}><Ionicons name="notifications-off-outline" size={42} color={MotoColors.textSecondary} /><Text style={styles.kosongJudul}>Belum ada notifikasi</Text><Text style={styles.kosongIsi}>Pemberitahuan pengingat servis akan muncul di sini.</Text></View> :
          items.map((item) => <Pressable key={item.id} style={[styles.item, !item.dibaca_pada && styles.itemBaru]} onPress={() => tandaiDibaca(item)}><View style={styles.itemIkon}><Ionicons name="notifications" size={20} color={MotoColors.accent} /></View><View style={styles.itemIsi}><View style={styles.judulBaris}><Text style={styles.judulItem}>{item.judul}</Text>{!item.dibaca_pada && <View style={styles.dot} />}</View><Text style={styles.isiItem}>{item.isi}</Text><Text style={styles.tanggal}>{new Date(item.dibuat_pada).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</Text></View><Ionicons name="chevron-forward" size={17} color={MotoColors.textSecondary} /></Pressable>)}
      </ScrollView>}
  </View>;
}
const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: MotoColors.background }, toolbar: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ringkasan: { color: MotoColors.text, fontSize: 15, fontWeight: '800' }, subRingkasan: { color: MotoColors.textSecondary, fontSize: 12, marginTop: 2 }, aksi: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  link: { color: MotoColors.accent, fontWeight: '700', fontSize: 13 }, redup: { color: '#94A3B8' }, daftar: { paddingHorizontal: 16, gap: 10 },
  item: { backgroundColor: MotoColors.card, borderRadius: 15, borderWidth: 1, borderColor: MotoColors.border, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  itemBaru: { borderColor: '#BFDBFE', backgroundColor: '#F8FBFF' }, itemIkon: { width: 38, height: 38, borderRadius: 12, backgroundColor: MotoColors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  itemIsi: { flex: 1, gap: 5 }, judulBaris: { flexDirection: 'row', alignItems: 'center', gap: 7 }, judulItem: { color: MotoColors.text, fontSize: 14, fontWeight: '800', flex: 1 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: MotoColors.accent }, isiItem: { color: MotoColors.textSecondary, fontSize: 13, lineHeight: 19 }, tanggal: { color: '#94A3B8', fontSize: 11 },
  tengah: { flex: 1, alignItems: 'center', justifyContent: 'center' }, kosong: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  kosongJudul: { color: MotoColors.text, fontSize: 16, fontWeight: '800', textAlign: 'center' }, kosongIsi: { color: MotoColors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
