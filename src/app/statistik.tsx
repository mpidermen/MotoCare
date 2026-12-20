import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotorSwitcher } from '@/components/motocare/motor-switcher';
import { useMotoCare } from '@/context/motocare-context';
import { formatKm, formatTanggal, urutkanRiwayat } from '@/data/motocare';
import { useAppTheme } from '@/context/theme-context';
import { eksporLaporanServisPdf } from '@/services/laporan-pdf';
import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const kunciBulan = (tahun: number, bulan: number) => `${tahun}-${String(bulan + 1).padStart(2, '0')}`;

export default function StatistikScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { motor, adaMotor, daftarMotor, pilihMotor, riwayat, isLoading } = useMotoCare();
  const [mengekspor, setMengekspor] = useState(false);
  const [pesan, setPesan] = useState('');
  const [tahunAktif, setTahunAktif] = useState(new Date().getFullYear());
  const [bulanAktif, setBulanAktif] = useState<number | null>(null);
  const [semuaPeriode, setSemuaPeriode] = useState(true);
  const [filterTerbuka, setFilterTerbuka] = useState(false);

  const tahunTersedia = useMemo(() => {
    const tahunData = riwayat.map((item) => Number(item.tanggal.slice(0, 4))).filter(Number.isFinite);
    const palingAwal = tahunData.length ? Math.min(...tahunData) : new Date().getFullYear();
    const palingAkhir = Math.max(new Date().getFullYear(), ...(tahunData.length ? tahunData : [new Date().getFullYear()]));
    return Array.from({ length: palingAkhir - palingAwal + 1 }, (_, i) => palingAwal + i);
  }, [riwayat]);

  const statistik = useMemo(() => {
    const bulanGrafik = Array.from({ length: 12 }, (_, index) => {
      const key = kunciBulan(tahunAktif, index);
      return {
        key,
        index,
        nama: BULAN[index],
        jumlah: riwayat.filter((item) => item.tanggal.slice(0, 7) === key).length,
      };
    });
    const riwayatTerfilter = semuaPeriode
      ? riwayat
      : riwayat.filter((item) => bulanAktif === null
        ? item.tanggal.startsWith(String(tahunAktif))
        : item.tanggal.slice(0, 7) === kunciBulan(tahunAktif, bulanAktif));
    const hitungJenis = new Map<string, number>();
    riwayatTerfilter.forEach((item) => hitungJenis.set(item.jenis, (hitungJenis.get(item.jenis) ?? 0) + 1));
    const jenis = [...hitungJenis.entries()]
      .map(([nama, jumlah]) => ({ nama, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
    const daftarTerurut = urutkanRiwayat(riwayatTerfilter);
    const bulanPuncak = [...bulanGrafik].sort((a, b) => b.jumlah - a.jumlah)[0];
    return {
      riwayat: riwayatTerfilter,
      total: riwayatTerfilter.length,
      jenis,
      bulanGrafik,
      terakhir: daftarTerurut[0] ?? null,
      bulanPuncak: bulanPuncak?.jumlah ? bulanPuncak : null,
    };
  }, [riwayat, tahunAktif, bulanAktif, semuaPeriode]);

  const labelPeriode = semuaPeriode ? 'Semua Periode' : bulanAktif === null ? `Semua Bulan • ${tahunAktif}` : `${NAMA_BULAN[bulanAktif]} ${tahunAktif}`;
  const eksporPdf = async () => {
    if (mengekspor || !adaMotor) return;
    setPesan('');
    setMengekspor(true);
    try {
      await eksporLaporanServisPdf(motor, statistik.riwayat, labelPeriode);
      setPesan('Laporan PDF berhasil disiapkan.');
    } catch (error) {
      setPesan(error instanceof Error ? error.message : 'Gagal membuat laporan PDF.');
    } finally {
      setMengekspor(false);
    }
  };

  if (isLoading) return <View style={styles.tengah}><ActivityIndicator size="large" color={colors.accent}/><Text style={[styles.muted, { color: colors.textSecondary }]}>Memuat statistik...</Text></View>;
  if (!adaMotor) return <View style={styles.tengah}><MaterialCommunityIcons name="motorbike" size={44} color={colors.textSecondary}/><Text style={[styles.judul, { color: colors.text }]}>Belum ada kendaraan</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Tambahkan motor terlebih dahulu.</Text><Pressable style={styles.tombol} onPress={() => router.push('/tambah-motor')}><Text style={styles.tombolText}>Tambah Motor</Text></Pressable></View>;

  const maksimum = Math.max(1, ...statistik.bulanGrafik.map((b) => b.jumlah));
  return (
    <ScrollView style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingBottom: insets.bottom + 28 }]}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 }}>ANALISIS KENDARAAN</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '900' }}>Statistik Servis</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Pilih periode untuk melihat aktivitas perawatan motor.</Text>
      </View>
      <MotorSwitcher daftarMotor={daftarMotor} motorAktifId={motor.id} onPilih={pilihMotor} onTambah={() => router.push('/tambah-motor')}/>
      <View style={[styles.motorCard, { backgroundColor: colors.card }]}>
        <View style={styles.ikonMotor}><MaterialCommunityIcons name="motorbike" size={25} color={colors.accent}/></View>
        <View style={styles.flex}><Text style={[styles.label, { color: colors.textSecondary }]}>KENDARAAN AKTIF</Text><Text style={[styles.namaMotor, { color: colors.text }]}>{motor.nama}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>{motor.merek}{motor.model ? ` • ${motor.model}` : ''}</Text></View>
      </View>

      <Pressable onPress={() => setFilterTerbuka(true)} style={[styles.filterRingkas, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.filterIkon, { backgroundColor: colors.accentSoft }]}><Ionicons name="calendar-outline" size={19} color={colors.accent}/></View>
        <View style={styles.flex}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>PERIODE STATISTIK</Text>
          <Text style={[styles.filterNilai, { color: colors.text }]}>{labelPeriode}</Text>
        </View>
        <Ionicons name="chevron-down" size={19} color={colors.textSecondary}/>
      </Pressable>
      <Modal visible={filterTerbuka} transparent animationType="slide" onRequestClose={() => setFilterTerbuka(false)}>
        <View style={styles.modalLatar}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFilterTerbuka(false)}/>
          <View style={[styles.modalKartu, { backgroundColor: colors.card, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle}/>
            <View style={styles.modalHeader}>
              <View style={styles.flex}>
                <Text style={[styles.judul, { color: colors.text }]}>Pilih Periode</Text>
                <Text style={[styles.muted, { color: colors.textSecondary }]}>Atur bulan dan tahun statistik.</Text>
              </View>
              <Pressable onPress={() => setFilterTerbuka(false)} hitSlop={10}><Ionicons name="close-circle" size={26} color={colors.textSecondary}/></Pressable>
            </View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>TAHUN</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daftarTahun}>
              {tahunTersedia.map((tahun) => <Pressable key={tahun} onPress={() => { setTahunAktif(tahun); setBulanAktif(null); setSemuaPeriode(false); }} style={[styles.chipTahun, { backgroundColor: !semuaPeriode && tahunAktif === tahun ? colors.primary : colors.mutedSurface }]}>
                <Text style={{ color: !semuaPeriode && tahunAktif === tahun ? colors.onPrimary : colors.textSecondary, fontWeight: '800', fontSize: 12 }}>{tahun}</Text>
              </Pressable>)}
            </ScrollView>
            <Text style={[styles.label, { color: colors.textSecondary }]}>BULAN</Text>
            <View style={styles.gridBulan}>
              {NAMA_BULAN.map((nama, index) => {
                const aktif = !semuaPeriode && bulanAktif === index;
                return <Pressable key={nama} onPress={() => { setSemuaPeriode(false); setBulanAktif(index); setFilterTerbuka(false); }} style={[styles.chipBulan, { backgroundColor: aktif ? colors.primary : colors.mutedSurface, borderColor: aktif ? colors.primary : colors.border }]}>
                  <Text style={{ color: aktif ? colors.onPrimary : colors.textSecondary, fontSize: 11, fontWeight: '700' }}>{nama.slice(0, 3)}</Text>
                </Pressable>;
              })}
            </View>
            <View style={styles.aksiFilter}>
              <Pressable onPress={() => { setSemuaPeriode(false); setBulanAktif(null); setFilterTerbuka(false); }} style={[styles.tombolSekunder, { backgroundColor: colors.mutedSurface }]}>
                <Text style={[styles.resetText, { color: colors.text }]}>Semua Bulan {tahunAktif}</Text>
              </Pressable>
              <Pressable onPress={() => { setSemuaPeriode(true); setBulanAktif(null); setFilterTerbuka(false); }} style={[styles.tombolSekunder, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.resetText, { color: colors.accent }]}>Semua Periode</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <View style={[styles.kartuUtama, { backgroundColor: colors.navy }]}>
        <Ionicons name="clipboard-outline" size={23} color={colors.onPrimary}/>
        <Text style={styles.labelPutih}>TOTAL RIWAYAT SERVIS</Text><Text style={styles.angkaBesar}>{statistik.total}</Text>
        <Text style={styles.mutedPutih}>{semuaPeriode ? 'Seluruh catatan servis kendaraan ini' : bulanAktif === null ? `Catatan servis tahun ${tahunAktif}` : `Catatan servis bulan ${NAMA_BULAN[bulanAktif]} ${tahunAktif}`}</Text>
      </View>
      <View style={styles.ringkasan}>
        <View style={[styles.kartuKecil, { backgroundColor: colors.card }]}><Text style={[styles.label, { color: colors.textSecondary }]}>JENIS SERVIS</Text><Text style={[styles.angka, { color: colors.text }]}>{statistik.jenis.length}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Kategori pada periode ini</Text></View>
        <View style={[styles.kartuKecil, { backgroundColor: colors.card }]}><Text style={[styles.label, { color: colors.textSecondary }]}>TOTAL PERIODE</Text><Text style={styles.angka}>{statistik.total}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>Catatan servis</Text></View>
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Aktivitas Servis Tahun {tahunAktif}</Text>
        <Text style={[styles.muted, { color: colors.textSecondary }]}>Ketuk batang atau nama bulan untuk memfilter seluruh statistik.</Text>
        <View style={styles.grafik}>
          {statistik.bulanGrafik.map((b) => {
            const aktif = bulanAktif === b.index;
            return <Pressable key={b.key} onPress={() => { setSemuaPeriode(false); setBulanAktif(aktif ? null : b.index); }} style={styles.kolom}>
              <Text style={[styles.nilai, { color: colors.text }]}>{b.jumlah || ''}</Text>
              <View style={styles.areaBatang}>
                <View style={[styles.batang, { height: b.jumlah ? Math.max(8, (b.jumlah / maksimum) * 96) : 3, opacity: b.jumlah ? 1 : 0.2, backgroundColor: aktif ? colors.accent : colors.primary, borderWidth: aktif ? 2 : 0, borderColor: colors.accent }]}/>
              </View>
              <Text style={[styles.namaBulan, { color: aktif ? colors.accent : colors.textSecondary, fontWeight: aktif ? '900' : '700' }]}>{b.nama}</Text>
            </Pressable>;
          })}
        </View>
        {statistik.total === 0 && <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada data pada periode ini.</Text>}
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Servis Berdasarkan Jenis</Text>
        {statistik.jenis.length === 0 ? <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada riwayat servis pada periode ini.</Text> : statistik.jenis.map((item) =>
          <View key={item.nama} style={styles.barisJenis}><View style={styles.flex}><Text style={[styles.namaJenis, { color: colors.text }]}>{item.nama}</Text><View style={[styles.track, { backgroundColor: colors.mutedSurface }]}><View style={[styles.isiTrack, { width: `${(item.jumlah / statistik.total) * 100}%` }]}/></View></View><Text style={styles.jumlah}>{item.jumlah}x</Text></View>)}
      </View>
      <View style={[styles.kartu, { backgroundColor: colors.card }]}>
        <Text style={[styles.judul, { color: colors.text }]}>Servis Terakhir pada Periode Ini</Text>
        {statistik.terakhir ? <><Text style={[styles.namaJenis, { color: colors.text }]}>{statistik.terakhir.jenis}</Text><Text style={[styles.muted, { color: colors.textSecondary }]}>{formatTanggal(statistik.terakhir.tanggal)} • {formatKm(statistik.terakhir.kilometer)} km</Text></> : <Text style={[styles.kosong, { color: colors.textSecondary }]}>Belum ada servis pada periode ini.</Text>}
        {!semuaPeriode && bulanAktif === null && statistik.bulanPuncak && <Text style={[styles.puncak, { color: colors.accent }]}>Bulan paling aktif: {statistik.bulanPuncak.nama} {tahunAktif} ({statistik.bulanPuncak.jumlah} servis)</Text>}
      </View>
      <Pressable style={[styles.tombol, mengekspor && styles.nonaktif]} onPress={eksporPdf} disabled={mengekspor}>
        {mengekspor ? <ActivityIndicator color={colors.onPrimary}/> : <Ionicons name="document-text-outline" size={20} color={colors.onPrimary}/>}
        <Text style={styles.tombolText}>{mengekspor ? 'Menyiapkan PDF...' : 'Ekspor Laporan PDF'}</Text>
      </Pressable>
      {pesan !== '' && <Text style={[styles.pesan, { color: colors.textSecondary }]}>{pesan}</Text>}
      <Text style={[styles.catatan, { color: colors.textSecondary }]}>Statistik dan PDF hanya menggunakan riwayat kendaraan aktif serta periode yang dipilih. Fitur biaya perawatan belum disertakan.</Text>
    </ScrollView>
  );
}

const createStyles = (c: MotoPalette) => StyleSheet.create({
  layar:{flex:1,backgroundColor:c.background}, konten:{padding:20,gap:16},
  tengah:{flex:1,alignItems:'center',justifyContent:'center',gap:12,padding:24,backgroundColor:c.background},
  motorCard:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:c.card,borderRadius:18,padding:16,...cardShadow(c)},
  ikonMotor:{width:48,height:48,borderRadius:15,backgroundColor:c.accentSoft,alignItems:'center',justifyContent:'center'},
  flex:{flex:1},label:{color:c.textSecondary,fontSize:10,fontWeight:'800',letterSpacing:0.6},
  namaMotor:{color:c.text,fontSize:18,fontWeight:'800',marginTop:3},judul:{color:c.text,fontSize:17,fontWeight:'800'},
  muted:{color:c.textSecondary,fontSize:12,marginTop:3,lineHeight:18},
  filterRingkas:{flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderRadius:15,padding:13},
  filterIkon:{width:38,height:38,borderRadius:12,alignItems:'center',justifyContent:'center'},
  filterNilai:{fontSize:14,fontWeight:'800',marginTop:3},
  modalLatar:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.45)'},
  modalKartu:{borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,gap:14},
  modalHandle:{width:38,height:4,borderRadius:4,backgroundColor:'#94A3B8',alignSelf:'center',marginBottom:2},
  modalHeader:{flexDirection:'row',alignItems:'center',gap:12},
  aksiFilter:{flexDirection:'row',gap:10,marginTop:4},
  tombolSekunder:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:13,paddingHorizontal:8,borderRadius:12},
  daftarTahun:{gap:8,paddingVertical:4},
  chipTahun:{paddingHorizontal:14,paddingVertical:9,borderRadius:11},
  reset:{paddingHorizontal:12,paddingVertical:8,borderRadius:10},
  resetText:{fontSize:11,fontWeight:'800'},
  gridBulan:{flexDirection:'row',flexWrap:'wrap',gap:8},
  chipBulan:{width:'22%',minWidth:55,alignItems:'center',paddingVertical:10,borderRadius:10,borderWidth:1},
  periodeTerpilih:{fontSize:12,fontWeight:'800'},
  kartuUtama:{backgroundColor:c.navy,borderRadius:20,padding:20,gap:5},
  labelPutih:{color:c.onNavyMuted,fontSize:10,fontWeight:'800',marginTop:4},angkaBesar:{color:c.onPrimary,fontSize:38,fontWeight:'900'},
  mutedPutih:{color:c.onNavyMuted,fontSize:12},ringkasan:{flexDirection:'row',gap:12},
  kartuKecil:{flex:1,backgroundColor:c.card,borderRadius:16,padding:16,gap:4,...cardShadow(c)},
  angka:{color:c.text,fontSize:27,fontWeight:'900'},kartu:{backgroundColor:c.card,borderRadius:18,padding:18,gap:12,...cardShadow(c)},
  grafik:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',height:145,paddingTop:10},
  kolom:{flex:1,alignItems:'center',height:'100%',gap:4},nilai:{height:14,color:c.text,fontSize:11,fontWeight:'700'},
  areaBatang:{flex:1,width:'100%',alignItems:'center',justifyContent:'flex-end'},
  batang:{width:'58%',minHeight:3,borderRadius:7,backgroundColor:c.primary},
  namaBulan:{color:c.textSecondary,fontSize:10,fontWeight:'700'},
  kosong:{color:c.textSecondary,fontSize:13,textAlign:'center',paddingVertical:10},
  barisJenis:{flexDirection:'row',alignItems:'center',gap:12},namaJenis:{color:c.text,fontSize:14,fontWeight:'700'},
  track:{height:7,borderRadius:8,backgroundColor:c.background,overflow:'hidden',marginTop:7},
  isiTrack:{height:'100%',borderRadius:8,backgroundColor:c.primary},
  jumlah:{minWidth:30,textAlign:'right',color:c.accent,fontSize:13,fontWeight:'800'},
  puncak:{color:c.accent,fontSize:12,fontWeight:'700'},
  tombol:{backgroundColor:c.primary,borderRadius:15,paddingVertical:15,paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  tombolText:{color:c.onPrimary,fontSize:15,fontWeight:'800'},nonaktif:{opacity:0.65},
  pesan:{textAlign:'center',fontSize:12},
  catatan:{color:c.textSecondary,fontSize:11,lineHeight:17,textAlign:'center'},
});
