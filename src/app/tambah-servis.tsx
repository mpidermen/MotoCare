import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Alert,
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/context/theme-context';
import { MotoColors, StatusColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import { formatKm, tanggalHariIni } from '@/data/motocare';
import { hapusFotoServis, unggahFotoServis } from '@/services/motocare-db';

// Halaman /tambah-servis (tampil sebagai modal). Bisa dibuka dengan /tambah-servis?jenis=...
export default function TambahServisScreen() {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      // Beri Android waktu menyelesaikan resize window sebelum menggulir form.
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 80);
    });
    return () => subscription.remove();
  }, []);
  const { colors } = useAppTheme();
  const { motor, riwayat, aturan, tambahServis } = useMotoCare();
  const { jenis: jenisDariRoute } = useLocalSearchParams<{ jenis?: string }>();

  // useState: nilai yang sedang diisi pengguna di form
  const [jenis, setJenis] = useState<string>(aturan[0]?.jenis ?? '');
  const [loading, setLoading] = useState(false);
  const [kilometer, setKilometer] = useState('');
  const [catatan, setCatatan] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);

  // Kilometer servis tertinggi untuk JENIS yang sedang dipilih (0 = jenis ini belum pernah dicatat).
  // Servis baru jenis ini tidak boleh di bawah angka tersebut. Berubah otomatis saat jenis diganti.
  const kmTerakhirJenis = riwayat
    .filter((r) => r.jenis === jenis)
    .reduce((maks, r) => Math.max(maks, r.kilometer), 0);

  // useEffect: setiap parameter jenis dari route berubah, pilih jenis tersebut di form
  useEffect(() => {
    if (jenisDariRoute && aturan.some((a) => a.jenis === jenisDariRoute)) {
      setJenis(jenisDariRoute);
    }
  }, [jenisDariRoute, aturan]);

  // Pesan error yang tampil di layar. Alert.alert tidak muncul di web, jadi pesannya juga ditulis di halaman.
  const [pesanError, setPesanError] = useState('');

  const tampilkanError = (judul: string, pesan: string) => {
    setPesanError(`${judul}: ${pesan}`);
    Alert.alert(judul, pesan);
  };

  const pilihDariGaleri = async () => {
    const hasil = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.75,
    });
    if (!hasil.canceled && hasil.assets[0]) setFoto(hasil.assets[0]);
  };

  const ambilFoto = async () => {
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) {
      Alert.alert('Izin kamera diperlukan', 'Izinkan akses kamera untuk mengambil foto dokumentasi servis.');
      return;
    }
    const hasil = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.75,
    });
    if (!hasil.canceled && hasil.assets[0]) setFoto(hasil.assets[0]);
  };

  const simpan = async () => {
    if (loading) return; // cegah klik ganda
    setPesanError('');

    // Kalau kolom kilometer dikosongkan, pakai kilometer motor saat ini
    const angka =
      kilometer.trim() === '' ? motor.kilometerSaatIni : Number(kilometer.replace(/\D/g, ''));

    if (Number.isNaN(angka) || angka <= 0) {
      tampilkanError('Kilometer tidak valid', 'Masukkan angka kilometer yang benar.');
      return;
    }
    if (angka > motor.kilometerSaatIni) {
      tampilkanError(
        'Kilometer terlalu besar',
        `Kilometer servis tidak boleh melebihi kilometer saat ini (${formatKm(motor.kilometerSaatIni)} km). Perbarui kilometer terlebih dahulu.`,
      );
      return;
    }

    if (angka < kmTerakhirJenis) {
      tampilkanError(
        'Kilometer terlalu kecil',
        `${jenis} terakhir tercatat di ${formatKm(kmTerakhirJenis)} km, jadi kilometer servis baru tidak boleh lebih kecil dari itu.`,
      );
      return;
    }

    setLoading(true);
    try {
      // Foto diunggah ke bucket private terlebih dahulu; database hanya menyimpan path-nya.
      let fotoPath: string | null = null;
      try {
        if (foto) {
          fotoPath = await unggahFotoServis(
            foto.uri,
            motor.id,
            foto.mimeType ?? 'image/jpeg',
          );
        }
        await tambahServis({
          jenis,
          tanggal: tanggalHariIni(),
          kilometer: angka,
          catatan: catatan.trim(),
          fotoPath,
        });
        router.back();
      } catch (galat) {
        // Jika insert riwayat gagal setelah upload berhasil, hapus file agar tidak tertinggal.
        if (fotoPath) {
          try { await hapusFotoServis(fotoPath); } catch { /* boleh dibersihkan manual nanti */ }
        }
        throw galat;
      }
    } catch (e) {
      setPesanError(e instanceof Error ? e.message : 'Gagal menyimpan servis.');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView ref={scrollViewRef} keyboardDismissMode="on-drag"
      style={[styles.layar, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 24 }]}>
      <Text style={[styles.label, { color: colors.text }]}>Jenis servis</Text>
      <View style={styles.chipBaris}>
        {aturan.map((item) => {
          const aktif = item.jenis === jenis;
          return (
            <Pressable
              key={item.jenis}
              onPress={() => setJenis(item.jenis)}
              style={[styles.chip, { backgroundColor: aktif ? colors.accent : colors.card, borderColor: aktif ? colors.accent : colors.border }]}>
              <Text style={[styles.chipText, { color: aktif ? colors.onNavy : colors.text }]}>{item.jenis}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.label, { color: colors.text }]}>Kilometer saat servis</Text>
      <TextInput
        value={kilometer}
        onChangeText={setKilometer}
        placeholder={`Kosongkan untuk ${formatKm(motor.kilometerSaatIni)} km`}
        placeholderTextColor={colors.textSecondary}
        keyboardType="numeric"
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />

      <Text style={[styles.label, { color: colors.text }]}>Catatan (opsional)</Text>
      <TextInput
        value={catatan}
        onChangeText={setCatatan}
        placeholder="Contoh: ganti oli 0,8 liter"
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { backgroundColor: colors.mutedSurface, borderColor: colors.border, color: colors.text }]}
      />

      <Text style={[styles.label, { color: colors.text }]}>Foto dokumentasi servis (opsional)</Text>
      <View style={styles.fotoAksi}>
        <Pressable style={[styles.tombolFoto, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]} onPress={ambilFoto}>
          <Text style={[styles.tombolFotoText, { color: colors.accent }]}>Ambil Foto</Text>
        </Pressable>
        <Pressable style={[styles.tombolFoto, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]} onPress={pilihDariGaleri}>
          <Text style={styles.tombolFotoText}>Pilih dari Galeri</Text>
        </Pressable>
      </View>
      {foto && (
        <View style={styles.pratinjauFoto}>
          <Image source={{ uri: foto.uri }} style={styles.fotoPreview} />
          <Pressable onPress={() => setFoto(null)} style={styles.hapusFoto}>
            <Text style={styles.hapusFotoText}>Hapus Foto</Text>
          </Pressable>
        </View>
      )}

      <Text style={[styles.info, { color: colors.textSecondary }]}>
        {kmTerakhirJenis > 0
          ? `Isi antara ${formatKm(kmTerakhirJenis)} km (${jenis} terakhir) dan ${formatKm(motor.kilometerSaatIni)} km (kilometer saat ini). `
          : ''}
        Tanggal servis otomatis diisi hari ini.
      </Text>

      {pesanError !== '' && (
        <View style={styles.kotakError}>
          <Text style={styles.kotakErrorText}>{pesanError}</Text>
        </View>
      )}

      <Pressable
        style={[styles.tombol, loading && { opacity: 0.6 }]}
        onPress={simpan}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color={MotoColors.onNavy} />
        ) : (
          <Text style={styles.tombolText}>Simpan Servis</Text>
        )}
      </Pressable>
      <Pressable style={[styles.tombolSekunder, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.back()}>
        <Text style={[styles.tombolSekunderText, { color: colors.accent }]}>Batal</Text>
      </Pressable>
    </ScrollView>
    </KeyboardAvoidingView>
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
    marginBottom: -8,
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
  input: {
    borderWidth: 1,
    borderColor: MotoColors.border,
    backgroundColor: MotoColors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: MotoColors.text,
  },
  fotoAksi: {
    flexDirection: 'row',
    gap: 10,
  },
  tombolFoto: {
    flex: 1,
    borderWidth: 1,
    borderColor: MotoColors.accent,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: MotoColors.accentSoft,
  },
  tombolFotoText: {
    color: MotoColors.accent,
    fontWeight: '700',
    fontSize: 13,
  },
  pratinjauFoto: {
    gap: 8,
    alignItems: 'flex-start',
  },
  fotoPreview: {
    width: '100%',
    height: 210,
    borderRadius: 14,
    backgroundColor: MotoColors.border,
  },
  hapusFoto: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: StatusColors.perlu.bg,
  },
  hapusFotoText: {
    color: StatusColors.perlu.fg,
    fontWeight: '700',
  },
  kotakError: {
    backgroundColor: StatusColors.perlu.bg,
    borderRadius: 14,
    padding: 14,
  },
  kotakErrorText: {
    color: StatusColors.perlu.fg,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  info: {
    fontSize: 13,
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
  tombolSekunder: {
    backgroundColor: MotoColors.card,
    borderWidth: 1,
    borderColor: MotoColors.border,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tombolSekunderText: {
    color: MotoColors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
});
