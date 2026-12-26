import type { TextStyle } from 'react-native';
import type { HighlightColor } from '@/domain/entities/highlight';
import type { ResolvedColorScheme } from '@/domain/entities/reader-preferences';

export interface LumeColors {
  readonly accent: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly primaryContainer: string;
  readonly onPrimaryContainer: string;
  readonly secondary: string;
  readonly onSecondary: string;
  readonly secondaryContainer: string;
  readonly onSecondaryContainer: string;
  readonly tertiary: string;
  readonly error: string;
  readonly onError: string;
  readonly errorContainer: string;
  readonly onErrorContainer: string;
  readonly background: string;
  readonly onBackground: string;
  readonly surface: string;
  readonly surfaceDim: string;
  readonly surfaceBright: string;
  readonly surfaceContainerLowest: string;
  readonly surfaceContainerLow: string;
  readonly surfaceContainer: string;
  readonly surfaceContainerHigh: string;
  readonly surfaceContainerHighest: string;
  readonly onSurface: string;
  readonly surfaceVariant: string;
  readonly onSurfaceVariant: string;
  readonly outline: string;
  readonly outlineVariant: string;
  readonly inverseSurface: string;
  readonly inverseOnSurface: string;
  readonly inversePrimary: string;
}

export interface HighlightColorPair {
  readonly fill: string;
  readonly accent: string;
}

export type HighlightPalette = Readonly<Record<HighlightColor, HighlightColorPair>>;

export const lightColors: LumeColors = {
  accent: '#D9822B',
  primary: '#953414',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B54B2A',
  onPrimaryContainer: '#FFEAE5',
  secondary: '#8F4E00',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#FEA047',
  onSecondaryContainer: '#6D3A00',
  tertiary: '#005C71',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#FDF9F3',
  onBackground: '#1C1C18',
  surface: '#FDF9F3',
  surfaceDim: '#DDDAD4',
  surfaceBright: '#FDF9F3',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F7F3ED',
  surfaceContainer: '#F1EDE7',
  surfaceContainerHigh: '#EBE8E2',
  surfaceContainerHighest: '#E6E2DC',
  onSurface: '#1C1C18',
  surfaceVariant: '#FBDCD3',
  onSurfaceVariant: '#57423C',
  outline: '#8A726B',
  outlineVariant: '#DEC0B8',
  inverseSurface: '#31302D',
  inverseOnSurface: '#F4F0EA',
  inversePrimary: '#FFB59F',
};

export const sepiaColors: LumeColors = {
  accent: '#D9822B',
  primary: '#8C3316',
  onPrimary: '#FFFFFF',
  primaryContainer: '#A8421F',
  onPrimaryContainer: '#FFEAE5',
  secondary: '#7D480A',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E6BC85',
  onSecondaryContainer: '#4E2D05',
  tertiary: '#0C5A6B',
  error: '#A62323',
  onError: '#FFFFFF',
  errorContainer: '#F8D8D2',
  onErrorContainer: '#6E1111',
  background: '#F1EDE7',
  onBackground: '#2D241C',
  surface: '#F1EDE7',
  surfaceDim: '#DDD4C7',
  surfaceBright: '#F8F4EE',
  surfaceContainerLowest: '#F8F4EE',
  surfaceContainerLow: '#EBE5DC',
  surfaceContainer: '#E5DDD2',
  surfaceContainerHigh: '#DDD4C7',
  surfaceContainerHighest: '#D4C9BA',
  onSurface: '#2D241C',
  surfaceVariant: '#F4CFC4',
  onSurfaceVariant: '#5F4E42',
  outline: '#8A7768',
  outlineVariant: '#CFC2B2',
  inverseSurface: '#2D241C',
  inverseOnSurface: '#F1EDE7',
  inversePrimary: '#FFB59F',
};

export const darkColors: LumeColors = {
  accent: '#D9822B',
  primary: '#FFB59F',
  onPrimary: '#5F1600',
  primaryContainer: '#B54B2A',
  onPrimaryContainer: '#FFEAE5',
  secondary: '#FFB77A',
  onSecondary: '#4C2700',
  secondaryContainer: '#AC5E00',
  onSecondaryContainer: '#FFF7F3',
  tertiary: '#7DD2F0',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#141310',
  onBackground: '#E6E2DC',
  surface: '#141310',
  surfaceDim: '#141310',
  surfaceBright: '#3A3935',
  surfaceContainerLowest: '#0F0E0B',
  surfaceContainerLow: '#1C1C18',
  surfaceContainer: '#20201C',
  surfaceContainerHigh: '#2B2A26',
  surfaceContainerHighest: '#363531',
  onSurface: '#E6E2DC',
  surfaceVariant: '#57423C',
  onSurfaceVariant: '#DEC0B8',
  outline: '#A58B84',
  outlineVariant: '#57423C',
  inverseSurface: '#E6E2DC',
  inverseOnSurface: '#31302D',
  inversePrimary: '#A33E1E',
};

export const colorPalettes: Readonly<Record<ResolvedColorScheme, LumeColors>> = {
  light: lightColors,
  sepia: sepiaColors,
  dark: darkColors,
};

export const highlightPalettes: Readonly<Record<ResolvedColorScheme, HighlightPalette>> = {
  light: {
    amber: { fill: '#FCECC9', accent: '#B87414' },
    terracotta: { fill: '#FBDCD3', accent: '#953414' },
    olive: { fill: '#E8EED6', accent: '#5A6B2C' },
    teal: { fill: '#D8EEF2', accent: '#005C71' },
  },
  sepia: {
    amber: { fill: '#F5DFB5', accent: '#9E5E0B' },
    terracotta: { fill: '#F4CFC4', accent: '#8C3316' },
    olive: { fill: '#DFDFC2', accent: '#526127' },
    teal: { fill: '#CEE2E4', accent: '#0C5A6B' },
  },
  dark: {
    amber: { fill: '#3E3019', accent: '#E5A94C' },
    terracotta: { fill: '#47271E', accent: '#E88B6E' },
    olive: { fill: '#2F351F', accent: '#A8BD6B' },
    teal: { fill: '#1B363D', accent: '#6BBFD4' },
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  section: 40,
  pageMargin: 24,
} as const;

export const radius = {
  sm: 4,
  default: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const fontFamilies = {
  crimsonRegular: 'CrimsonPro_400Regular',
  crimsonSemiBold: 'CrimsonPro_600SemiBold',
  commissionerRegular: 'Commissioner_400Regular',
  commissionerMedium: 'Commissioner_500Medium',
  commissionerSemiBold: 'Commissioner_600SemiBold',
  splineMonoMedium: 'SplineSansMono_500Medium',
} as const;

export const typography = {
  displayLg: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  displayLgMobile: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.25,
  },
  headlineLgMobile: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.15,
  },
  headlineMd: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0,
  },
  titleLg: {
    fontFamily: fontFamilies.commissionerSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleLgSerif: {
    fontFamily: fontFamilies.crimsonSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMd: {
    fontFamily: fontFamilies.commissionerSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0,
  },
  proseLg: {
    fontFamily: fontFamilies.crimsonRegular,
    fontSize: 20,
    lineHeight: 32,
    letterSpacing: 0,
  },
  proseMd: {
    fontFamily: fontFamilies.crimsonRegular,
    fontSize: 18,
    lineHeight: 29,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: fontFamilies.commissionerRegular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  labelLg: {
    fontFamily: fontFamilies.commissionerMedium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelMd: {
    fontFamily: fontFamilies.commissionerMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  labelSm: {
    fontFamily: fontFamilies.commissionerMedium,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.3,
  },
  monoSm: {
    fontFamily: fontFamilies.splineMonoMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const motion = {
  stateChange: 120,
  surfaceEnter: 220,
  surfaceExit: 160,
} as const;
