import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/motocare/empty-state';
import { ScreenHeader } from '@/components/motocare/screen-header';
import { useMotoCare } from '@/context/motocare-context';
import { useAppTheme } from '@/context/theme-context';
import { formatKm } from '@/data/motocare';
import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export default function MotorScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { daftarMotor, motor, pilihMotor, isLoading } = useMotoCare();

  return (
    <ScrollView style={[styles.layar, { backgroundColor: colors.background }]} contentContainerStyle={[styles.konten, { paddingTop: 16, paddingBottom: insets.bottom + 100 }]}>
      <ScreenHeader
        eyebrow="GARASI SAYA"
        title="Kendaraan"
        subtitle="Kelola semua motor dalam satu tempat."
        right={<Pressable accessibilityRole="button" accessibilityLabel="Tambah motor" onPress={() => router.push('/tambah-motor')} style={styles.tambah}><Ionicons name="add" size={23} color={colors.onPrimary} /></Pressable>}
      />
      <View style={[styles.ringkasan, { backgroundColor: colors.accentSoft }]}><MaterialCommunityIcons name="motorbike" size={22} color={colors.accent}/><Text style={[styles.ringkasanText, { color: colors.text }]}>{daftarMotor.length} motor terdaftar</Text></View>
      {isLoading ? <Text style={[styles.kosong, { color: colors.textSecondary }]}>Memuat garasi...</Text> : daftarMotor.length === 0 ? (
        <EmptyState
          icon="motorbike"
          title="Garasi masih kosong"
          description="Tambahkan motor untuk mulai mengelola perawatan."
          actionLabel="Tambah Motor"
          onAction={() => router.push('/tambah-motor')}
        />
      ) : daftarMotor.map((item) => {
        const active = item.id === motor.id;
        return <Pressable key={item.id} onPress={() => pilihMotor(item.id)} style={[styles.card, { backgroundColor: colors.card, borderColor: active ? colors.accent : colors.border }, active && styles.cardActive]}>
          <View style={[styles.motorIcon, { backgroundColor: active ? colors.primary : colors.accentSoft }]}><MaterialCommunityIcons name="motorbike" size={30} color={active ? colors.onPrimary : colors.accent}/></View>
          <View style={styles.info}><View style={styles.titleRow}><Text style={[styles.nama, { color: colors.text }]}>{item.nama}</Text>{active && <View style={styles.badge}><Text style={styles.badgeText}>AKTIF</Text></View>}</View>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{[item.merek, item.model].filter(Boolean).join(' • ') || 'Motor pribadi'}</Text>
            <Text style={[styles.km, { color: colors.text }]}>{formatKm(item.kilometerSaatIni)} <Text style={[styles.kmUnit, { color: colors.textSecondary }]}>km</Text></Text>
          </View>
          <Pressable hitSlop={10} onPress={(event) => { event.stopPropagation(); if (active) router.push('/ubah-motor'); else { pilihMotor(item.id); router.push('/ubah-motor'); } }} style={[styles.edit, { backgroundColor: active ? colors.navy : colors.mutedSurface }]}><Ionicons name="create-outline" size={20} color={active ? colors.onNavy : colors.accent}/></Pressable>
        </Pressable>;
      })}
      <Pressable onPress={() => router.push('/tambah-motor')} style={[styles.addCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Ionicons name="add-circle-outline" size={22} color={colors.accent}/><Text style={[styles.addText, { color: colors.accent }]}>Tambahkan motor lain</Text><Ionicons name="chevron-forward" size={18} color={colors.textSecondary}/></Pressable>
    </ScrollView>
  );
}
const createStyles = (c: MotoPalette) => StyleSheet.create({
 layar:{flex:1,backgroundColor:c.background},konten:{padding:20,gap:16},
 header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},eyebrow:{fontSize:11,fontWeight:'800',letterSpacing:1.5,color:c.accent},judul:{fontSize:30,fontWeight:'900',color:c.text,marginTop:3},subjudul:{fontSize:13,color:c.textSecondary,marginTop:4},
 tambah:{width:48,height:48,borderRadius:17,backgroundColor:c.primary,alignItems:'center',justifyContent:'center',elevation:4},
 ringkasan:{flexDirection:'row',alignItems:'center',gap:9,padding:14,borderRadius:16,backgroundColor:c.accentSoft},ringkasanText:{fontSize:13,fontWeight:'700',color:c.text},
 card:{flexDirection:'row',alignItems:'center',gap:13,padding:16,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:c.border,...cardShadow(c)},cardActive:{borderColor:c.accent,borderWidth:1.5},
 motorIcon:{width:58,height:58,borderRadius:19,backgroundColor:c.accentSoft,alignItems:'center',justifyContent:'center'},motorIconActive:{backgroundColor:c.primary},
 info:{flex:1,gap:4},titleRow:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},nama:{fontSize:16,fontWeight:'800',color:c.text},meta:{fontSize:12,color:c.textSecondary},km:{fontSize:20,fontWeight:'900',color:c.text,marginTop:4},kmUnit:{fontSize:11,fontWeight:'600',color:c.textSecondary},
 badge:{backgroundColor:c.accentSoft,paddingHorizontal:8,paddingVertical:4,borderRadius:99},badgeText:{fontSize:9,fontWeight:'900',color:c.accent},edit:{width:38,height:38,borderRadius:13,backgroundColor:c.navy,alignItems:'center',justifyContent:'center'},
 addCard:{flexDirection:'row',alignItems:'center',gap:10,padding:17,borderRadius:18,borderWidth:1,borderStyle:'dashed',borderColor:c.accent,backgroundColor:c.card},addText:{flex:1,fontSize:14,fontWeight:'700',color:c.accent},
 empty:{alignItems:'center',gap:12,padding:30,borderRadius:22,backgroundColor:c.card},emptyTitle:{fontSize:18,fontWeight:'800',color:c.text},primary:{paddingHorizontal:22,paddingVertical:13,borderRadius:14,backgroundColor:c.primary},primaryText:{color:c.onPrimary,fontWeight:'800'},kosong:{padding:20,color:c.textSecondary}
});
