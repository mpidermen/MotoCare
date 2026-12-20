import type { StatusServis } from '@/data/motocare';

/**
 * Design tokens MotoCare.
 *
 * Sumber kebenaran warna adalah `MotoPalette` (LIGHT_PALETTE / DARK_PALETTE) yang disediakan oleh
 * `useAppTheme()` di `src/context/theme-context.tsx`. Layar dan komponen wajib membaca warna dari
 * palet itu (langsung lewat `colors`, atau lewat `useThemedStyles`) supaya Light, Dark, dan Sistem
 * selalu konsisten. `MotoColors` di bawah hanya nilai default Light untuk kode di luar React.
 */

export type StatusTone = { fg: string; bg: string; bar: string };
export type StatusPalette = Record<StatusServis, StatusTone>;

export type MotoPalette = {
  // Permukaan
  background: string; // latar halaman
  card: string; // kartu dan container utama
  mutedSurface: string; // permukaan sekunder: chip, input tersemat, catatan
  border: string; // garis tepi dan pemisah
  overlay: string; // latar gelap di belakang modal / bottom sheet

  // Teks
  text: string;
  textSecondary: string;
  placeholder: string;
  textDisabled: string;

  // Aksen. `accent` untuk teks/ikon/outline di atas permukaan, `primary` untuk isi tombol.
  accent: string;
  accentSoft: string;
  primary: string;
  onPrimary: string;

  // Hero card (kartu motor, statistik) dan teks di atasnya
  navy: string;
  navyLight: string;
  onNavy: string;
  onNavyMuted: string;

  // Form
  inputBackground: string;
  inputBorder: string;

  // Navigasi
  header: string;
  tabBar: string;

  // Semantik
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  status: StatusPalette;

  shadow: string;
};

export const LIGHT_PALETTE: MotoPalette = {
  background: '#F4F7FC',
  card: '#FFFFFF',
  mutedSurface: '#EDF2FA',
  border: '#E1E8F3',
  overlay: 'rgba(11,27,51,0.55)',

  text: '#0F1D36',
  textSecondary: '#5A6B86',
  placeholder: '#7A889F',
  textDisabled: '#9AA7BC',

  accent: '#2563EB',
  accentSoft: '#E6EFFF',
  primary: '#2563EB',
  onPrimary: '#FFFFFF',

  navy: '#10213D',
  navyLight: '#1C3D70',
  onNavy: '#FFFFFF',
  onNavyMuted: '#B8C8E3',

  inputBackground: '#F6F9FE',
  inputBorder: '#D6DFEE',

  header: '#F4F7FC',
  tabBar: '#FFFFFF',

  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  status: {
    aman: { fg: '#15803D', bg: '#DCFCE7', bar: '#22C55E' },
    segera: { fg: '#B45309', bg: '#FEF3C7', bar: '#F59E0B' },
    perlu: { fg: '#B91C1C', bg: '#FEE2E2', bar: '#EF4444' },
    belum: { fg: '#475569', bg: '#E2E8F0', bar: '#94A3B8' },
  },

  shadow: '#10213D',
};

// Dark Mode dirancang sendiri (bukan pembalikan Light): permukaan bertingkat dari background ke card
// ke mutedSurface, aksen lebih terang untuk teks/ikon, dan isi tombol tetap cukup gelap agar teks putih terbaca.
export const DARK_PALETTE: MotoPalette = {
  background: '#0A1322',
  card: '#131F33',
  mutedSurface: '#1B2A42',
  border: '#27374F',
  overlay: 'rgba(2,8,20,0.72)',

  text: '#EEF3FB',
  textSecondary: '#9FB0C8',
  placeholder: '#7486A1',
  textDisabled: '#5C6D87',

  accent: '#7FB0FF',
  accentSoft: '#1B3358',
  primary: '#2F6FED',
  onPrimary: '#FFFFFF',

  navy: '#132B52',
  navyLight: '#1F4686',
  onNavy: '#FFFFFF',
  onNavyMuted: '#B3C4E0',

  inputBackground: '#0E192B',
  inputBorder: '#2C3E58',

  header: '#0A1322',
  tabBar: '#0F1A2D',

  danger: '#F87171',
  dangerSoft: '#2B1518',
  dangerBorder: '#5B2227',
  status: {
    aman: { fg: '#4ADE80', bg: '#12331F', bar: '#22C55E' },
    segera: { fg: '#FBBF24', bg: '#3A2C0E', bar: '#F59E0B' },
    perlu: { fg: '#F87171', bg: '#3B1618', bar: '#EF4444' },
    belum: { fg: '#B6C2D4', bg: '#233349', bar: '#6B7D96' },
  },

  shadow: '#000000',
};

// Nilai default Light untuk kode di luar komponen React. Di dalam komponen, pakai `useAppTheme().colors`.
export const MotoColors = {
  navy: LIGHT_PALETTE.navy,
  navyLight: LIGHT_PALETTE.navyLight,
  background: LIGHT_PALETTE.background,
  card: LIGHT_PALETTE.card,
  text: LIGHT_PALETTE.text,
  textSecondary: LIGHT_PALETTE.textSecondary,
  border: LIGHT_PALETTE.border,
  accent: LIGHT_PALETTE.accent,
  accentSoft: LIGHT_PALETTE.accentSoft,
  onNavy: LIGHT_PALETTE.onNavy,
  onNavyMuted: LIGHT_PALETTE.onNavyMuted,
} as const;

export const StatusColors: StatusPalette = LIGHT_PALETTE.status;

export const Gap = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32 } as const;

export const Radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;

// Skala tipografi bersama supaya hierarki judul konsisten antarhalaman.
export const Type = {
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  pageTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.3 },
  pageSubtitle: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 17 },
} as const;

// Bayangan kartu mengikuti tema: di Dark Mode bayangan nyaris tak terlihat, jadi kartu dibedakan oleh border.
export function cardShadow(c: MotoPalette) {
  const gelap = c.shadow === '#000000';
  return {
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: gelap ? 4 : 7 },
    shadowOpacity: gelap ? 0.3 : 0.07,
    shadowRadius: gelap ? 10 : 18,
    elevation: gelap ? 2 : 3,
  } as const;
}

// Dipertahankan untuk kompatibilitas; gunakan cardShadow(colors) pada kode baru.
export const CardShadow = cardShadow(LIGHT_PALETTE);
