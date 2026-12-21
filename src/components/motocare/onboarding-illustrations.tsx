import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { cardShadow, type MotoPalette } from '@/constants/motocare-theme';
import { useAppTheme } from '@/context/theme-context';

/*
 * Ilustrasi onboarding dibuat dari View + ikon vektor yang sudah ada di project, tanpa gambar eksternal
 * dan tanpa dependensi native baru. Semua ukuran proporsional terhadap `ukuran` (sisi kanvas persegi),
 * dan semua warna berasal dari palet tema, jadi tampil benar di Light maupun Dark Mode.
 */

type Ikon = ComponentProps<typeof MaterialCommunityIcons>['name'];
type IlustrasiProps = { ukuran: number };

// Latar bersama: lingkaran lembut dengan cincin tipis, menjadi "panggung" tiap ilustrasi.
function Panggung({ ukuran, children }: IlustrasiProps & { children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ width: ukuran, height: ukuran, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: ukuran * 0.94,
          height: ukuran * 0.94,
          borderRadius: ukuran,
          backgroundColor: colors.accentSoft,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: ukuran * 0.72,
          height: ukuran * 0.72,
          borderRadius: ukuran,
          borderWidth: 1,
          borderColor: colors.accent,
          opacity: 0.22,
        }}
      />
      {children}
    </View>
  );
}

function Lencana({
  ikon,
  ukuran,
  latar,
  warnaIkon,
  gaya,
}: {
  ikon: Ikon;
  ukuran: number;
  latar: string;
  warnaIkon: string;
  gaya?: ViewStyle;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        {
          width: ukuran,
          height: ukuran,
          borderRadius: ukuran / 2,
          backgroundColor: latar,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: colors.card,
        },
        cardShadow(colors),
        gaya,
      ]}>
      <MaterialCommunityIcons name={ikon} size={ukuran * 0.5} color={warnaIkon} />
    </View>
  );
}

// 1. Kenali kondisi motor: panel dashboard kilometer + motor di bawahnya.
export function IlustrasiKondisi({ ukuran }: IlustrasiProps) {
  const { colors } = useAppTheme();
  const f = (n: number) => Math.round((n * ukuran) / 320);
  const s = kartuGaya(colors);
  return (
    <Panggung ukuran={ukuran}>
      <View style={[s, { position: 'absolute', top: ukuran * 0.1, width: ukuran * 0.78, padding: f(16), gap: f(8), borderRadius: f(22) }]}>
        <View style={styles.baris}>
          <Text style={{ fontSize: f(11), fontWeight: '800', letterSpacing: 1.2, color: colors.accent }}>KILOMETER</Text>
          <MaterialCommunityIcons name="speedometer" size={f(20)} color={colors.accent} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: f(5) }}>
          <Text style={{ fontSize: f(34), fontWeight: '800', color: colors.text, lineHeight: f(40) }}>12.450</Text>
          <Text style={{ fontSize: f(14), fontWeight: '700', color: colors.textSecondary, marginBottom: f(5) }}>km</Text>
        </View>
        <View style={{ height: f(8), borderRadius: f(4), backgroundColor: colors.mutedSurface, overflow: 'hidden' }}>
          <View style={{ width: '68%', height: '100%', borderRadius: f(4), backgroundColor: colors.primary }} />
        </View>
        <Text style={{ fontSize: f(11), color: colors.textSecondary }}>Servis berikutnya di 13.000 km</Text>
      </View>

      <View style={{ position: 'absolute', bottom: ukuran * 0.07, alignItems: 'center' }}>
        <MaterialCommunityIcons name="motorbike" size={ukuran * 0.42} color={colors.text} />
      </View>

      <View
        style={[
          styles.chip,
          {
            position: 'absolute',
            top: ukuran * 0.04,
            right: ukuran * 0.03,
            backgroundColor: colors.status.aman.bg,
            paddingHorizontal: f(10),
            paddingVertical: f(5),
          },
        ]}>
        <View style={{ width: f(7), height: f(7), borderRadius: f(4), backgroundColor: colors.status.aman.bar }} />
        <Text style={{ fontSize: f(11), fontWeight: '700', color: colors.status.aman.fg }}>Kondisi baik</Text>
      </View>
    </Panggung>
  );
}

// 2. Servis tepat waktu: kalender, lonceng pengingat, dan kunci servis.
export function IlustrasiJadwal({ ukuran }: IlustrasiProps) {
  const { colors } = useAppTheme();
  const f = (n: number) => Math.round((n * ukuran) / 320);
  const s = kartuGaya(colors);
  const sel = f(26);
  const hari = Array.from({ length: 15 }, (_, i) => i + 10);
  const tandai = 18;
  return (
    <Panggung ukuran={ukuran}>
      <View style={[s, { width: ukuran * 0.66, borderRadius: f(20), overflow: 'hidden' }]}>
        <View style={{ backgroundColor: colors.primary, paddingVertical: f(10), paddingHorizontal: f(14), flexDirection: 'row', alignItems: 'center', gap: f(8) }}>
          <MaterialCommunityIcons name="calendar-month" size={f(18)} color={colors.onPrimary} />
          <Text style={{ fontSize: f(13), fontWeight: '800', letterSpacing: 1, color: colors.onPrimary }}>DESEMBER</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', padding: f(10), gap: f(4) }}>
          {hari.map((d) => {
            const aktif = d === tandai;
            return (
              <View
                key={d}
                style={{
                  width: sel,
                  height: sel,
                  borderRadius: sel / 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: aktif ? colors.accent : 'transparent',
                }}>
                <Text style={{ fontSize: f(11), fontWeight: aktif ? '800' : '600', color: aktif ? colors.card : colors.textSecondary }}>{d}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <Lencana ikon="bell-ring" ukuran={f(52)} latar={colors.primary} warnaIkon={colors.onPrimary} gaya={{ position: 'absolute', top: ukuran * 0.05, right: ukuran * 0.07 }} />
      <Lencana ikon="wrench" ukuran={f(46)} latar={colors.navy} warnaIkon={colors.onNavy} gaya={{ position: 'absolute', bottom: ukuran * 0.14, left: ukuran * 0.04 }} />

      <View
        style={[
          s,
          {
            position: 'absolute',
            bottom: ukuran * 0.07,
            right: ukuran * 0.02,
            flexDirection: 'row',
            alignItems: 'center',
            gap: f(8),
            paddingVertical: f(8),
            paddingHorizontal: f(12),
            borderRadius: f(16),
          },
        ]}>
        <View style={{ width: f(30), height: f(30), borderRadius: f(10), backgroundColor: colors.status.segera.bg, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialCommunityIcons name="oil" size={f(18)} color={colors.status.segera.fg} />
        </View>
        <View>
          <Text style={{ fontSize: f(12), fontWeight: '800', color: colors.text }}>Ganti Oli</Text>
          <Text style={{ fontSize: f(10), color: colors.status.segera.fg, fontWeight: '700' }}>500 km lagi</Text>
        </View>
      </View>
    </Panggung>
  );
}

// 3. Riwayat servis: daftar catatan dengan garis waktu.
export function IlustrasiRiwayat({ ukuran }: IlustrasiProps) {
  const { colors } = useAppTheme();
  const f = (n: number) => Math.round((n * ukuran) / 320);
  const s = kartuGaya(colors);
  const data: { ikon: Ikon; judul: string; meta: string }[] = [
    { ikon: 'oil', judul: 'Ganti Oli', meta: '20 Sep 2026 · 12.000 km' },
    { ikon: 'cog', judul: 'Servis CVT', meta: '10 Agu 2026 · 11.500 km' },
    { ikon: 'wrench', judul: 'Cek Rem', meta: '15 Jun 2026 · 10.000 km' },
  ];
  return (
    <Panggung ukuran={ukuran}>
      <View style={{ width: ukuran * 0.8, gap: f(12) }}>
        {data.map((item, i) => (
          <View key={item.judul} style={{ flexDirection: 'row', alignItems: 'center', gap: f(10) }}>
            <View style={{ alignItems: 'center', width: f(34) }}>
              <View style={{ width: f(34), height: f(34), borderRadius: f(17), backgroundColor: i === 0 ? colors.primary : colors.card, borderWidth: 1, borderColor: i === 0 ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name={item.ikon} size={f(18)} color={i === 0 ? colors.onPrimary : colors.accent} />
              </View>
            </View>
            <View style={[s, { flex: 1, paddingVertical: f(10), paddingHorizontal: f(12), borderRadius: f(14), opacity: i === 0 ? 1 : i === 1 ? 0.92 : 0.8 }]}>
              <Text style={{ fontSize: f(13), fontWeight: '800', color: colors.text }}>{item.judul}</Text>
              <Text style={{ fontSize: f(10.5), color: colors.textSecondary, marginTop: f(2) }}>{item.meta}</Text>
            </View>
          </View>
        ))}
      </View>
      <Lencana ikon="check-circle" ukuran={f(50)} latar={colors.status.aman.bg} warnaIkon={colors.status.aman.fg} gaya={{ position: 'absolute', top: ukuran * 0.06, right: ukuran * 0.08 }} />
    </Panggung>
  );
}

// 4. Mulai: kartu motor bergaya aplikasi + tiga fitur utama.
export function IlustrasiMulai({ ukuran }: IlustrasiProps) {
  const { colors } = useAppTheme();
  const f = (n: number) => Math.round((n * ukuran) / 320);
  const s = kartuGaya(colors);
  const fitur: { ikon: Ikon; label: string }[] = [
    { ikon: 'plus-circle-outline', label: 'Catat' },
    { ikon: 'bell-ring-outline', label: 'Ingatkan' },
    { ikon: 'history', label: 'Riwayat' },
  ];
  return (
    <Panggung ukuran={ukuran}>
      <View style={{ width: ukuran * 0.8, gap: f(12) }}>
        <View style={{ backgroundColor: colors.navy, borderRadius: f(22), padding: f(16), overflow: 'hidden', ...cardShadow(colors) }}>
          <View style={{ position: 'absolute', top: -f(50), right: -f(40), width: f(150), height: f(150), borderRadius: f(75), backgroundColor: colors.navyLight, opacity: 0.7 }} />
          <View style={styles.baris}>
            <View style={{ gap: f(4) }}>
              <Text style={{ fontSize: f(10), fontWeight: '700', letterSpacing: 1.4, color: colors.onNavyMuted }}>MOTOCARE</Text>
              <Text style={{ fontSize: f(18), fontWeight: '800', color: colors.onNavy }}>Motor Saya</Text>
              <View style={[styles.chip, { backgroundColor: colors.status.aman.bg, paddingHorizontal: f(9), paddingVertical: f(4), alignSelf: 'flex-start' }]}>
                <View style={{ width: f(6), height: f(6), borderRadius: f(3), backgroundColor: colors.status.aman.bar }} />
                <Text style={{ fontSize: f(10), fontWeight: '700', color: colors.status.aman.fg }}>Semua aman</Text>
              </View>
            </View>
            <View style={{ width: f(66), height: f(66), borderRadius: f(33), backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name="scooter" size={f(42)} color={colors.onNavy} />
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: f(10) }}>
          {fitur.map((item) => (
            <View key={item.label} style={[s, { flex: 1, alignItems: 'center', paddingVertical: f(12), gap: f(6), borderRadius: f(16) }]}>
              <View style={{ width: f(32), height: f(32), borderRadius: f(10), backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name={item.ikon} size={f(18)} color={colors.accent} />
              </View>
              <Text style={{ fontSize: f(10.5), fontWeight: '700', color: colors.text }}>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>
      <Lencana ikon="shield-check" ukuran={f(52)} latar={colors.primary} warnaIkon={colors.onPrimary} gaya={{ position: 'absolute', top: ukuran * 0.05, left: ukuran * 0.07 }} />
    </Panggung>
  );
}

function kartuGaya(c: MotoPalette): ViewStyle {
  return {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    ...cardShadow(c),
  };
}

const styles = StyleSheet.create({
  baris: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999 },
});
