export const FONTS = {
  regular: { fontFamily: 'Peyda-Regular' } as const,
  medium: { fontFamily: 'Peyda-Medium' } as const,
  semibold: { fontFamily: 'Peyda-SemiBold' } as const,
  bold: { fontFamily: 'Peyda-Bold' } as const,
  extrabold: { fontFamily: 'Peyda-ExtraBold' } as const,
};

export interface ThemeColors {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  card: string;
  cardBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  purple: string;
  purpleSoft: string;
  inputBg: string;
  inputBorder: string;
  divider: string;
  tabBarBg: string;
  headerBg: string;
  modalOverlay: string;
  heroGradient: readonly [string, string, string];
}

export const LIGHT_COLORS: ThemeColors = {
  isDark: false,
  bg: '#F3F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  card: '#FFFFFF',
  cardBorder: '#E5EAF2',
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  primary: '#2563EB',
  primarySoft: '#EFF6FF',
  primaryText: '#1D4ED8',
  accent: '#06B6D4',
  success: '#10B981',
  successSoft: '#ECFDF5',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  purple: '#8B5CF6',
  purpleSoft: '#F5F3FF',
  inputBg: '#F8FAFC',
  inputBorder: '#CBD5E1',
  divider: '#EEF2F7',
  tabBarBg: '#FFFFFF',
  headerBg: '#FFFFFF',
  modalOverlay: 'rgba(15, 23, 42, 0.55)',
  heroGradient: ['#1E3A8A', '#2563EB', '#0891B2'],
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,
  bg: '#070B14',
  surface: '#0F172A',
  surfaceAlt: '#162033',
  card: '#11192B',
  cardBorder: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#3B82F6',
  primarySoft: 'rgba(59, 130, 246, 0.16)',
  primaryText: '#60A5FA',
  accent: '#22D3EE',
  success: '#34D399',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  purple: '#A78BFA',
  purpleSoft: 'rgba(139, 92, 246, 0.16)',
  inputBg: '#0B1221',
  inputBorder: '#263449',
  divider: '#1E293B',
  tabBarBg: '#0B1120',
  headerBg: '#0B1120',
  modalOverlay: 'rgba(2, 6, 23, 0.78)',
  heroGradient: ['#0F172A', '#1D4ED8', '#0E7490'],
};
