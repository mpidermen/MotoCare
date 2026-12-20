import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotoColors } from '@/constants/motocare-theme';
import { cekIzin, mintaIzin, type StatusIzin } from '@/services/notifikasi';
import { useAppTheme, type ThemeMode } from '@/context/theme-context';

export default function PengaturanScreen() {
  const insets = useSafeAreaInsets();
  const { mode, resolved, colors, setMode } = useAppTheme();
  const [izin, setIzin] = useState<StatusIzin>('belum');
  const [memuat, setMemuat] = useState(true);
  const [meminta, setMeminta] = useState(false);
  const muatIzin = async () => { setMemuat(true); try { setIzin(await cekIzin()); } catch { setIzin('tidak-didukung'); } finally { setMemuat(false); } };
  useEffect(() => { void muatIzin(); }, []);
  const aktifkan = async () => {
    setMeminta(true);
    try { const hasil = await mintaIzin(); setIzin(hasil); if (hasil !== 'diizinkan') Alert.alert('Izin belum aktif', 'Aktifkan izin notifikasi MotoCare melalui pengaturan perangkat.'); }
    catch (error) { Alert.alert('Gagal meminta izin', error instanceof Error ? error.message : 'Silakan coba lagi.'); }
    finally { setMeminta(false); }
  };
  const label = izin === 'diizinkan' ? 'Diizinkan' : izin === 'ditolak' ? 'Ditolak' : izin === 'tidak-didukung' ? 'Tidak didukung' : 'Belum diizinkan';
  const warna = izin === 'diizinkan' ? '#15803D' : '#C2410C';
  return <ScrollView style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 28 }]}>
    <Text style={[styles.pengantar, { color: colors.textSecondary }]}>Atur tampilan dan izin notifikasi MotoCare di perangkat ini.</Text>
    <View style={[styles.kartu, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.baris}><View style={styles.ikon}><Ionicons name={resolved === 'dark' ? 'moon' : 'sunny'} size={22} color={MotoColors.accent} /></View><View style={{ flex: 1, gap: 4 }}><Text style={[styles.judul, { color: colors.text }]}>Tampilan aplikasi</Text><Text style={[styles.deskripsi, { color: colors.textSecondary }]}>Mode aktif: {resolved === 'dark' ? 'Gelap' : 'Terang'}</Text></View></View>
      <View style={styles.pilihanTema}>{([{ value: 'system', label: 'Sistem', icon: 'phone-portrait-outline' }, { value: 'light', label: 'Terang', icon: 'sunny-outline' }, { value: 'dark', label: 'Gelap', icon: 'moon-outline' }] as const).map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: mode === item.value }} onPress={() => void setMode(item.value as ThemeMode)} style={[styles.opsiTema, mode === item.value && styles.opsiTemaAktif]}><Ionicons name={item.icon} size={17} color={mode === item.value ? '#FFFFFF' : MotoColors.textSecondary}/><Text style={[styles.opsiTemaText, mode === item.value && styles.opsiTemaTextAktif]}>{item.label}</Text></Pressable>)}</View>
      <Text style={[styles.deskripsi, { color: colors.textSecondary }]}>Preferensi tema disimpan di perangkat dan digunakan kembali saat aplikasi dibuka.</Text>
    </View>
    <View style={[styles.kartu, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.baris}><View style={styles.ikon}><Ionicons name="notifications" size={23} color={MotoColors.accent} /></View><View style={{ flex: 1, gap: 4 }}><Text style={[styles.judul, { color: colors.text }]}>Notifikasi</Text><Text style={[styles.status, { color: warna }]}>{memuat ? 'Memeriksa...' : label}</Text></View>{memuat ? <ActivityIndicator /> : <Ionicons name={izin === 'diizinkan' ? 'checkmark-circle' : 'alert-circle'} size={22} color={warna} />}</View>
      <Text style={[styles.deskripsi, { color: colors.textSecondary }]}>MotoCare memerlukan izin ini agar pengingat servis berdasarkan kilometer dan jadwal waktu dapat ditampilkan.</Text>
      <Pressable style={styles.tombol} onPress={aktifkan} disabled={meminta || izin === 'diizinkan'}>{meminta ? <ActivityIndicator color="#fff" /> : <Text style={styles.tombolTeks}>{izin === 'diizinkan' ? 'Notifikasi Sudah Aktif' : 'Minta Izin Notifikasi'}</Text>}</Pressable>
      <Pressable style={[styles.tombolSekunder, { borderColor: colors.border }]} onPress={() => Linking.openSettings()}><Text style={[styles.tombolSekunderTeks, { color: colors.text }]}>Buka Pengaturan Perangkat</Text></Pressable>
      <Pressable style={styles.refresh} onPress={muatIzin}><Ionicons name="refresh" size={16} color={MotoColors.accent} /><Text style={styles.refreshTeks}>Periksa ulang status izin</Text></Pressable>
    </View>
    <View style={[styles.catatan, { backgroundColor: colors.mutedSurface }]}><Ionicons name="information-circle-outline" size={19} color={colors.textSecondary} /><Text style={[styles.catatanTeks, { color: colors.textSecondary }]}>Pengaturan suara, banner, dan tampilan notifikasi juga dapat diubah dari pengaturan Android atau iOS.</Text></View>
  </ScrollView>;
}
const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: MotoColors.background }, konten: { paddingHorizontal: 20, gap: 16 }, pengantar: { color: MotoColors.textSecondary, fontSize: 14, lineHeight: 21 },
  kartu: { backgroundColor: MotoColors.card, borderRadius: 18, borderWidth: 1, borderColor: MotoColors.border, padding: 17, gap: 15 }, baris: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ikon: { width: 46, height: 46, borderRadius: 14, backgroundColor: MotoColors.accentSoft, alignItems: 'center', justifyContent: 'center' }, judul: { color: MotoColors.text, fontSize: 16, fontWeight: '800' }, status: { fontSize: 13, fontWeight: '700' },
  deskripsi: { color: MotoColors.textSecondary, fontSize: 13, lineHeight: 20 }, tombol: { backgroundColor: MotoColors.accent, borderRadius: 12, padding: 13, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  tombolTeks: { color: '#fff', fontWeight: '700' }, tombolSekunder: { borderWidth: 1, borderColor: MotoColors.border, borderRadius: 12, padding: 13, alignItems: 'center' }, tombolSekunderTeks: { color: MotoColors.text, fontWeight: '700' },
  refresh: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, padding: 5 }, refreshTeks: { color: MotoColors.accent, fontSize: 13, fontWeight: '700' },
  pilihanTema: { flexDirection: 'row', gap: 8 }, opsiTema: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: MotoColors.border, backgroundColor: MotoColors.background, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6 }, opsiTemaAktif: { backgroundColor: MotoColors.navy, borderColor: MotoColors.navy }, opsiTemaText: { fontSize: 12, fontWeight: '700', color: MotoColors.textSecondary }, opsiTemaTextAktif: { color: '#FFFFFF' },
  catatan: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', padding: 14, backgroundColor: '#E8EEF8', borderRadius: 14 }, catatanTeks: { flex: 1, color: MotoColors.textSecondary, fontSize: 12, lineHeight: 18 },
});
