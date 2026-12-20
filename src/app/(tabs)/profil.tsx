import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useAppTheme } from '@/context/theme-context';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { keluar } from '@/services/auth-service';
import { type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export default function ProfilScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const namaAwal = typeof user?.user_metadata?.nama === 'string' ? user.user_metadata.nama : '';
  const [nama, setNama] = useState(namaAwal);
  const [menyimpan, setMenyimpan] = useState(false);
  const [keluarLoading, setKeluarLoading] = useState(false);
  const simpanNama = async () => {
    const nilai = nama.trim();
    if (!nilai) { Alert.alert('Nama belum diisi', 'Masukkan nama yang ingin ditampilkan.'); return; }
    setMenyimpan(true);
    const { error } = await supabase.auth.updateUser({ data: { nama: nilai } });
    setMenyimpan(false);
    if (error) Alert.alert('Gagal menyimpan', error.message);
    else Alert.alert('Profil diperbarui', 'Nama profil berhasil disimpan.');
  };
  const logout = () => Alert.alert('Keluar dari akun?', 'Pastikan perubahan data sudah tersimpan.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: async () => {
      setKeluarLoading(true);
      try { await keluar(); }
      catch (error) { Alert.alert('Gagal keluar', error instanceof Error ? error.message : 'Silakan coba lagi.'); setKeluarLoading(false); }
    } },
  ]);
  return <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingTop: 20, paddingBottom: insets.bottom + 28 }]}>
    <View style={styles.identitas}><View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}><Ionicons name="person" size={34} color={colors.accent} /></View><Text style={[styles.nama, { color: colors.text }]}>{namaAwal || 'Pengendara'}</Text><Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email ?? 'Email tidak tersedia'}</Text></View>
    <Text style={[styles.judul, { color: colors.text }]}>Informasi Akun</Text>
    <View style={[styles.kartu, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.label, { color: colors.textSecondary }]}>Nama pengguna</Text><TextInput value={nama} onChangeText={setNama} placeholder="Masukkan nama" placeholderTextColor={colors.placeholder} style={[styles.input, { color: colors.text, backgroundColor: colors.mutedSurface, borderColor: colors.border }]} maxLength={60} /><Pressable style={[styles.tombol, menyimpan && styles.nonaktif]} onPress={simpanNama} disabled={menyimpan}>{menyimpan ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.tombolTeks}>Simpan Perubahan</Text>}</Pressable></View>
    <Text style={[styles.judul, { color: colors.text }]}>Menu Akun</Text>
    <Menu icon="notifications-outline" title="Pusat Notifikasi" subtitle="Lihat semua pemberitahuan MotoCare" onPress={() => router.push('/notifikasi')} />
    <Menu icon="settings-outline" title="Pengaturan" subtitle="Izin notifikasi dan preferensi aplikasi" onPress={() => router.push('/pengaturan')} />
    <Menu icon="shield-checkmark-outline" title="Keamanan Akun" subtitle="Akun dikelola melalui autentikasi Supabase" onPress={() => Alert.alert('Keamanan Akun', 'Gunakan email dan kata sandi akun MotoCare. Jangan bagikan kata sandi kepada siapa pun.')} />
    <Pressable style={styles.keluar} onPress={logout} disabled={keluarLoading}>{keluarLoading ? <ActivityIndicator color={colors.danger} /> : <><Ionicons name="log-out-outline" size={20} color={colors.danger} /><Text style={styles.keluarTeks}>Keluar dari Akun</Text></>}</Pressable>
    <Text style={[styles.versi, { color: colors.textSecondary }]}>MotoCare • Pengingat Servis Motor</Text>
  </ScrollView>;
}
function Menu({ icon, title, subtitle, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return <Pressable style={[styles.menu, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={onPress}><View style={[styles.menuIkon, { backgroundColor: colors.accentSoft }]}><Ionicons name={icon} size={21} color={colors.accent} /></View><View style={styles.menuIsi}><Text style={[styles.menuJudul, { color: colors.text }]}>{title}</Text><Text style={[styles.menuSub, { color: colors.textSecondary }]}>{subtitle}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.textSecondary} /></Pressable>;
}
const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar: { flex: 1, backgroundColor: c.background }, konten: { paddingHorizontal: 20, gap: 14 },
  identitas: { alignItems: 'center', paddingVertical: 18, gap: 6 }, avatar: { width: 82, height: 82, borderRadius: 41, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  nama: { color: c.text, fontSize: 22, fontWeight: '800' }, email: { color: c.textSecondary, fontSize: 14 }, judul: { color: c.text, fontSize: 16, fontWeight: '800', marginTop: 8 },
  kartu: { backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.border, padding: 16, gap: 10 }, label: { color: c.textSecondary, fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: c.text, backgroundColor: c.inputBackground },
  tombol: { backgroundColor: c.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 13, minHeight: 46 }, tombolTeks: { color: c.onPrimary, fontWeight: '700' }, nonaktif: { opacity: 0.6 },
  menu: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuIkon: { width: 42, height: 42, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }, menuIsi: { flex: 1, gap: 3 },
  menuJudul: { color: c.text, fontWeight: '700', fontSize: 14 }, menuSub: { color: c.textSecondary, fontSize: 12 },
  keluar: { marginTop: 14, padding: 15, borderRadius: 14, borderWidth: 1, borderColor: c.dangerBorder, backgroundColor: c.dangerSoft, flexDirection: 'row', gap: 9, justifyContent: 'center', alignItems: 'center' },
  keluarTeks: { color: c.danger, fontWeight: '800' }, versi: { textAlign: 'center', color: c.textSecondary, fontSize: 12, marginTop: 6 },
});
