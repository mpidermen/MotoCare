import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotorSwitcher } from '@/components/motocare/motor-switcher';
import { CardShadow, MotoColors } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import { formatKm, formatTanggal, urutkanRiwayat } from '@/data/motocare';
import { useAppTheme } from '@/context/theme-context';
import { eksporLaporanServisPdf } from '@/services/laporan-pdf';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const kunciBulan = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export default function StatistikScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { motor, adaMotor, daftarMotor, pilihMotor, riwayat, isLoading } = useMotoCare();
  const [mengekspor, setMengekspor] = useState(false);
  const [pesan, setPesan] = useState('');

  const statistik = useMemo(() => {
    const sekarang = new Date();
    const bulan = Array.from({ length: 6 }, (_, i) => {
      const tanggal = new Date(sekarang.getFullYear(), sekarang.getMonth() - 5 + i, 1);
      return { key: kunciBulan(tanggal), nama: BULAN[tanggal.getMonth()], tahun: tanggal.getFullYear(), jumlah: 0 };
    });
    const hitungJenis = new Map<string, number>();
    riwayat.forEach((item) => {
      hitungJenis.set(item.jenis, (hitungJenis.get(item.jenis) ?? 0) + 1);
      const target = bulan.find((b) => b.key === item.tanggal.slice(0, 7));
      if (target) target.jumlah += 1;
    });
    const jenis = [...hitungJenis.entries()].map(([nama, jumlah]) => ({ nama, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
    return {
      total: riwayat.length, jenis, bulan,
      totalEnamBulan: bulan.reduce((sum, item) => sum + item.jumlah, 0),
      terakhir: urutkanRiwayat(riwayat)[0] ?? null,
      bulanPuncak: [...bulan].sort((a, b) => b.jumlah - a.jumlah)[0],
    };
  }, [riwayat]);

  const eksporPdf = async () => {
    if (mengekspor || !adaMotor) return;
    setPesan(''); setMengekspor(true);
    try {
      await eksporLaporanServisPdf(motor, riwayat);
      setPesan('Laporan PDF berhasil disiapkan.');
    } catch (error) {
      setPesan(error instanceof Error ? error.message : 'Gagal membuat laporan PDF.');
    } finally { setMengekspor(false); }
  };

  if (isLoading) return <View style={styles.tengah}><ActivityIndicator size="large" color={MotoColors.accent}/><Text style={[styles.muted, { color: colors.textSecondary }]}>Memuat statistik...</Text></View>;
  if (!adaMotor) return <View style={styles.tengah}><MaterialCommunityIcons name="motorbike" size={44} color={MotoColors.textSecondary}/><Text style={[styles.judul, { color: colors.text }]}>Belum ada kendaraan</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Tambahkan motor terlebih dahulu.</Text><Pressable style={styles.tombol} onPress={() => router.push('/tambah-motor')}><Text style={styles.tombolText}>Tambah Motor</Text></Pressable></View>;

  const maksimum = Math.max(1, ...statistik.bulan.map((b) => b.jumlah));
  return (
    <ScrollView style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 28 }]}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 }}>ANALISIS KENDARAAN</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '900' }}>Statistik Servis</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Pantau aktivitas perawatan motor Anda.</Text>
      </View>
      <MotorSwitcher
        daftarMotor={daftarMotor}
        motorAktifId={motor.id}
        onPilih={pilihMotor}
        onTambah={() => router.push('/tambah-motor')}
      />
      <View style={[styles.motorCard, { backgroundColor: colors.card }]}>
        <View style={styles.ikonMotor}><MaterialCommunityIcons name="motorbike" size={25} color={MotoColors.accent}/></View>
        <View style={styles.flex}><Text style={[styles.label, { color: colors.textSecondary }]}>KENDARAAN AKTIF</Text><Text style={[styles.namaMotor, { color: colors.text }]}>{motor.nama}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>{motor.merek}{motor.model ? ` • ${motor.model}` : ''}</Text></View>
      </View>
      <View style={[styles.kartuUtama, { backgroundColor: colors.navy }]}>
        <Ionicons name="clipboard-outline" size={23} color="#FFFFFF"/>
        <Text style={styles.labelPutih}>TOTAL RIWAYAT SERVIS</Text><Text style={styles.angkaBesar}>{statistik.total}</Text>
        <Text style={styles.mutedPutih}>Catatan servis untuk kendaraan ini</Text>
      </View>
      <View style={styles.ringkasan}>
        <View style={[styles.kartuKecil, { backgroundColor: colors.card }]}><Text style={[styles.label, { color: colors.textSecondary }]}>JENIS SERVIS</Text><Text style={[styles.angka, { color: colors.text }]}>{statistik.jenis.length}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Kategori tercatat</Text></View>
        <View style={[styles.kartuKecil, { backgroundColor: colors.card }]}><Text style={[styles.label, { color: colors.textSecondary }]}>6 BULAN TERAKHIR</Text><Text style={styles.angka}>{statistik.totalEnamBulan}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Catatan servis</Text></View>
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Aktivitas 6 Bulan Terakhir</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Jumlah catatan servis per bulan</Text>
        <View style={styles.grafik}>
          {statistik.bulan.map((b) => <View key={b.key} style={styles.kolom}>
            <Text style={[styles.nilai, { color: colors.text }]}>{b.jumlah || ''}</Text><View style={styles.areaBatang}>
              <View style={[styles.batang, { height: b.jumlah ? Math.max(8, (b.jumlah / maksimum) * 96) : 3, opacity: b.jumlah ? 1 : 0.2 }]}/>
            </View><Text style={styles.namaBulan}>{b.nama}</Text><Text style={styles.tahun}>{b.tahun}</Text>
          </View>)}
        </View>
        {statistik.total === 0 && <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada data untuk ditampilkan.</Text>}
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Servis Berdasarkan Jenis</Text>
        {statistik.jenis.length === 0 ? <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada riwayat servis.</Text> : statistik.jenis.map((item) =>
          <View key={item.nama} style={styles.barisJenis}><View style={styles.flex}><Text style={[styles.namaJenis, { color: colors.text }]}>{item.nama}</Text>
            <View style={[styles.track, { backgroundColor: colors.mutedSurface }]}><View style={[styles.isiTrack, { width: `${(item.jumlah / statistik.total) * 100}%` }]}/></View>
          </View><Text style={styles.jumlah}>{item.jumlah}x</Text></View>)}
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Servis Terakhir</Text>
        {statistik.terakhir ? <><Text style={[styles.namaJenis, { color: colors.text }]}>{statistik.terakhir.jenis}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>{formatTanggal(statistik.terakhir.tanggal)} • {formatKm(statistik.terakhir.kilometer)} km</Text></> : <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada servis yang tercatat.</Text>}
        {statistik.bulanPuncak && statistik.bulanPuncak.jumlah > 0 && <Text style={[styles.puncak, { color: colors.accent }]}>Bulan paling aktif: {statistik.bulanPuncak.nama} {statistik.bulanPuncak.tahun} ({statistik.bulanPuncak.jumlah} servis)</Text>}
      </View>
      <Pressable style={[styles.tombol, mengekspor && styles.nonaktif]} onPress={eksporPdf} disabled={mengekspor}>
        {mengekspor ? <ActivityIndicator color="#FFFFFF"/> : <Ionicons name="document-text-outline" size={20} color="#FFFFFF"/>}
        <Text style={styles.tombolText}>{mengekspor ? 'Menyiapkan PDF...' : 'Ekspor Laporan PDF'}</Text>
      </Pressable>
      {pesan !== '' && <Text style={styles.pesan}>{pesan}</Text>}
      <Text style={[styles.catatan, { color: colors.textSecondary }]}>Statistik dan PDF hanya menggunakan riwayat kendaraan aktif. Fitur biaya perawatan belum disertakan.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  layar:{flex:1,backgroundColor:MotoColors.background}, konten:{padding:20,gap:16},
  tengah:{flex:1,alignItems:'center',justifyContent:'center',gap:12,padding:24,backgroundColor:MotoColors.background},
  motorCard:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:MotoColors.card,borderRadius:18,padding:16,...CardShadow},
  ikonMotor:{width:48,height:48,borderRadius:15,backgroundColor:MotoColors.accentSoft,alignItems:'center',justifyContent:'center'},
  flex:{flex:1},label:{color:MotoColors.textSecondary,fontSize:10,fontWeight:'800',letterSpacing:0.6},
  namaMotor:{color:MotoColors.text,fontSize:18,fontWeight:'800',marginTop:3},judul:{color:MotoColors.text,fontSize:17,fontWeight:'800'},
  muted:{color:MotoColors.textSecondary,fontSize:12,marginTop:3,lineHeight:18},
  kartuUtama:{backgroundColor:MotoColors.navy,borderRadius:20,padding:20,gap:5},
  labelPutih:{color:'#CBD5E1',fontSize:10,fontWeight:'800',marginTop:4},angkaBesar:{color:'#FFFFFF',fontSize:38,fontWeight:'900'},
  mutedPutih:{color:'#CBD5E1',fontSize:12},ringkasan:{flexDirection:'row',gap:12},
  kartuKecil:{flex:1,backgroundColor:MotoColors.card,borderRadius:16,padding:16,gap:4,...CardShadow},
  angka:{color:MotoColors.text,fontSize:27,fontWeight:'900'},kartu:{backgroundColor:MotoColors.card,borderRadius:18,padding:18,gap:12,...CardShadow},
  grafik:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',height:145,paddingTop:10},
  kolom:{flex:1,alignItems:'center',height:'100%',gap:4},nilai:{height:14,color:MotoColors.text,fontSize:11,fontWeight:'700'},
  areaBatang:{flex:1,width:'100%',alignItems:'center',justifyContent:'flex-end'},
  batang:{width:'58%',minHeight:3,borderRadius:7,backgroundColor:MotoColors.accent},
  namaBulan:{color:MotoColors.textSecondary,fontSize:10,fontWeight:'700'},tahun:{color:MotoColors.textSecondary,fontSize:8},
  kosong:{color:MotoColors.textSecondary,fontSize:13,textAlign:'center',paddingVertical:10},
  barisJenis:{flexDirection:'row',alignItems:'center',gap:12},namaJenis:{color:MotoColors.text,fontSize:14,fontWeight:'700'},
  track:{height:7,borderRadius:8,backgroundColor:MotoColors.background,overflow:'hidden',marginTop:7},
  isiTrack:{height:'100%',borderRadius:8,backgroundColor:MotoColors.accent},
  jumlah:{minWidth:30,textAlign:'right',color:MotoColors.accent,fontSize:13,fontWeight:'800'},
  puncak:{color:MotoColors.accent,fontSize:12,fontWeight:'700'},
  tombol:{backgroundColor:MotoColors.accent,borderRadius:15,paddingVertical:15,paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  tombolText:{color:'#FFFFFF',fontSize:15,fontWeight:'800'},nonaktif:{opacity:0.65},
  pesan:{color:MotoColors.textSecondary,textAlign:'center',fontSize:12},
  catatan:{color:MotoColors.textSecondary,fontSize:11,lineHeight:17,textAlign:'center'},
});
