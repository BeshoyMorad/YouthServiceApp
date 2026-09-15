export const COLORS = {
  // Primary Liturgical Palette
  primary: '#1E3A8A', // Deep Navy / Royal Blue
  primaryDark: '#0F172A',
  primaryLight: '#3B82F6',
  primaryBackground: '#EFF6FF',

  // Accent & Warm highlights
  accent: '#D97706', // Warm Gold / Amber
  accentLight: '#FEF3C7',
  accentDark: '#B45309',

  // Status colors
  success: '#10B981', // Emerald Green
  successLight: '#D1FAE5',
  danger: '#EF4444', // Red for red flags and errors
  dangerLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  info: '#06B6D4',
  infoLight: '#CFFAFE',

  // Neutrals & Surfaces
  background: '#F8FAFC',
  card: '#FFFFFF',
  cardElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderDark: '#CBD5E1',

  // Typography
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textLight: '#FFFFFF',

  // Overlays
  overlay: 'rgba(15, 23, 42, 0.4)',
} as const;

export type ColorTheme = typeof COLORS;
