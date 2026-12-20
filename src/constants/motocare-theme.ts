import type { StatusServis } from '@/data/motocare';

// Design tokens MotoCare: premium automotive blue, soft surfaces, and high-contrast text.
export const MotoColors = {
  navy: '#10213D',
  navyLight: '#1C3D70',
  background: '#F3F6FC',
  card: '#FFFFFF',
  text: '#13213A',
  textSecondary: '#71809A',
  border: '#E2E9F4',
  accent: '#2563EB',
  accentSoft: '#E7F0FF',
  onNavy: '#FFFFFF',
  onNavyMuted: '#B8C8E3',
} as const;

export const StatusColors: Record<StatusServis, { fg: string; bg: string; bar: string }> = {
  aman: { fg: '#15803D', bg: '#DCFCE7', bar: '#22C55E' },
  segera: { fg: '#B45309', bg: '#FEF3C7', bar: '#F59E0B' },
  perlu: { fg: '#B91C1C', bg: '#FEE2E2', bar: '#EF4444' },
  belum: { fg: '#475569', bg: '#E2E8F0', bar: '#94A3B8' },
};

export const Gap = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 32 } as const;

export const Radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;

export const CardShadow = {
  shadowColor: '#10213D',
  shadowOffset: { width: 0, height: 7 },
  shadowOpacity: 0.08,
  shadowRadius: 18,
  elevation: 4,
} as const;
