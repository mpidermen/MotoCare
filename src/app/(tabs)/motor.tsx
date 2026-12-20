import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotoColors, CardShadow } from '@/constants/motocare-theme';
import { useMotoCare } from '@/context/motocare-context';
import { useAppTheme } from '@/context/theme-context';
import { formatKm } from '@/data/motocare';

export default function MotorScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { daftarMotor, motor, pilihMotor, isLoading } = useMotoCare();

  return (
    <ScrollView style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 }]}>
      <View style={styles.header}>
        <View><Text style={[styles.eyebrow, { color: colors.accent }]}>GARASI SAYA</Text><Text style={[styles.judul, { color: colors.text }]} >Kendaraan</Text><Text style={[styles.subjudul, { color: colors.textSecondary }]}>Kelola semua motor dalam satu tempat.</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Tambah motor" onPress={() => router.push('/tambah-motor')} style={styles.tambah}><Ionicons name="add" size={23} color="#FFFFFF" /></Pressable>
      </View>
      <View style={[styles.ringkasan, { backgroundColor: colors.accentSoft }]}><MaterialCommunityIcons name="motorbike" size={22} color={MotoColors.accent}/><Text style={[styles.ringkasanText, { color: colors.text }]}>{daftarMotor.length} motor terdaftar</Text></View>
      {isLoading ? <Text style={[styles.kosong, { color: colors.textSecondary }]}>Memuat garasi...</Text> : daftarMotor.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}><MaterialCommunityIcons name="motorbike" size={46} color={MotoColors.accent}/><Text style={[styles.emptyTitle, { color: colors.text }]}>Garasi masih kosong</Text><Text style={[styles.subjudul, { color: colors.textSecondary }]}>Tambahkan motor untuk mulai mengelola perawatan.</Text><Pressable onPress={() => router.push('/tambah-motor')} style={styles.primary}><Text style={styles.primaryText}>Tambah Motor</Text></Pressable></View>
      ) : daftarMotor.map((item) => {
        const active = item.id === motor.id;
        return <Pressable key={item.id} onPress={() => pilihMotor(item.id)} style={[styles.card, { backgroundColor: colors.card, borderColor: active ? colors.accent : colors.border }, active && styles.cardActive]}>
          <View style={[styles.motorIcon, { backgroundColor: active ? colors.accent : colors.accentSoft }]}><MaterialCommunityIcons name="motorbike" size={30} color={active ? '#FFFFFF' : MotoColors.accent}/></View>
          <View style={styles.info}><View style={styles.titleRow}><Text style={[styles.nama, { color: colors.text }]}>{item.nama}</Text>{active && <View style={styles.badge}><Text style={styles.badgeText}>AKTIF</Text></View>}</View>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{[item.merek, item.model].filter(Boolean).join(' • ') || 'Motor pribadi'}</Text>
            <Text style={[styles.km, { color: colors.text }]}>{formatKm(item.kilometerSaatIni)} <Text style={[styles.kmUnit, { color: colors.textSecondary }]}>km</Text></Text>
          </View>
          <Pressable hitSlop={10} onPress={(event) => { event.stopPropagation(); if (active) router.push('/ubah-motor'); else { pilihMotor(item.id); router.push('/ubah-motor'); } }} style={[styles.edit, { backgroundColor: active ? colors.navy : colors.mutedSurface }]}><Ionicons name="create-outline" size={20} color={active ? '#FFFFFF' : MotoColors.accent}/></Pressable>
        </Pressable>;
      })}
      <Pressable onPress={() => router.push('/tambah-motor')} style={[styles.addCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Ionicons name="add-circle-outline" size={22} color={MotoColors.accent}/><Text style={[styles.addText, { color: colors.accent }]}>Tambahkan motor lain</Text><Ionicons name="chevron-forward" size={18} color={MotoColors.textSecondary}/></Pressable>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
 layar:{flex:1,backgroundColor:MotoColors.background},konten:{padding:20,gap:16},
 header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},eyebrow:{fontSize:11,fontWeight:'800',letterSpacing:1.5,color:MotoColors.accent},judul:{fontSize:30,fontWeight:'900',color:MotoColors.navy,marginTop:3},subjudul:{fontSize:13,color:MotoColors.textSecondary,marginTop:4},
 tambah:{width:48,height:48,borderRadius:17,backgroundColor:MotoColors.accent,alignItems:'center',justifyContent:'center',elevation:4},
 ringkasan:{flexDirection:'row',alignItems:'center',gap:9,padding:14,borderRadius:16,backgroundColor:MotoColors.accentSoft},ringkasanText:{fontSize:13,fontWeight:'700',color:MotoColors.navy},
 card:{flexDirection:'row',alignItems:'center',gap:13,padding:16,borderRadius:22,backgroundColor:MotoColors.card,borderWidth:1,borderColor:MotoColors.border,...CardShadow},cardActive:{borderColor:MotoColors.accent,borderWidth:1.5},
 motorIcon:{width:58,height:58,borderRadius:19,backgroundColor:MotoColors.accentSoft,alignItems:'center',justifyContent:'center'},motorIconActive:{backgroundColor:MotoColors.accent},
 info:{flex:1,gap:4},titleRow:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},nama:{fontSize:16,fontWeight:'800',color:MotoColors.text},meta:{fontSize:12,color:MotoColors.textSecondary},km:{fontSize:20,fontWeight:'900',color:MotoColors.navy,marginTop:4},kmUnit:{fontSize:11,fontWeight:'600',color:MotoColors.textSecondary},
 badge:{backgroundColor:MotoColors.accentSoft,paddingHorizontal:8,paddingVertical:4,borderRadius:99},badgeText:{fontSize:9,fontWeight:'900',color:MotoColors.accent},edit:{width:38,height:38,borderRadius:13,backgroundColor:MotoColors.navy,alignItems:'center',justifyContent:'center'},
 addCard:{flexDirection:'row',alignItems:'center',gap:10,padding:17,borderRadius:18,borderWidth:1,borderStyle:'dashed',borderColor:MotoColors.accent,backgroundColor:MotoColors.card},addText:{flex:1,fontSize:14,fontWeight:'700',color:MotoColors.accent},
 empty:{alignItems:'center',gap:12,padding:30,borderRadius:22,backgroundColor:MotoColors.card},emptyTitle:{fontSize:18,fontWeight:'800',color:MotoColors.text},primary:{paddingHorizontal:22,paddingVertical:13,borderRadius:14,backgroundColor:MotoColors.accent},primaryText:{color:'#fff',fontWeight:'800'},kosong:{padding:20,color:MotoColors.textSecondary}
});
