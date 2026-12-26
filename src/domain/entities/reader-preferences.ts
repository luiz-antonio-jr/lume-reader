export type FontLevel = 1 | 2 | 3;

export type ThemeMode = 'system' | 'light' | 'sepia' | 'dark';

export type ResolvedColorScheme = 'light' | 'sepia' | 'dark';

export type FontFamilyPreference = 'serif' | 'sans' | 'dyslexic';

export type LineSpacingLevel = 'compact' | 'normal' | 'relaxed';

export type MarginLevel = 'narrow' | 'normal' | 'wide';

export type ReadingFlow = 'paginated' | 'scrolled';

export interface FontPreset {
  readonly level: FontLevel;
  readonly label: string;
  readonly fontSizePx: number;
  readonly lineHeight: number;
}

export interface ReaderPreferences {
  readonly fontLevel: FontLevel;
  readonly themeMode: ThemeMode;
  readonly fontFamily: FontFamilyPreference;
  readonly lineSpacing: LineSpacingLevel;
  readonly marginLevel: MarginLevel;
  readonly readingFlow: ReadingFlow;
  readonly brightness: number;
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  fontLevel: 2,
  themeMode: 'system',
  fontFamily: 'serif',
  lineSpacing: 'normal',
  marginLevel: 'normal',
  readingFlow: 'paginated',
  brightness: 1,
};

export const FONT_PRESETS: Readonly<Record<FontLevel, FontPreset>> = {
  1: { level: 1, label: 'Compacto', fontSizePx: 15, lineHeight: 1.55 },
  2: { level: 2, label: 'Padrão', fontSizePx: 18, lineHeight: 1.65 },
  3: { level: 3, label: 'Amplo', fontSizePx: 21, lineHeight: 1.7 },
};

export const LINE_SPACING_VALUES: Readonly<Record<LineSpacingLevel, number>> = {
  compact: 1.45,
  normal: 1.65,
  relaxed: 1.85,
};

export const MARGIN_VALUES_PX: Readonly<Record<MarginLevel, number>> = {
  narrow: 16,
  normal: 24,
  wide: 32,
};

export function clampFontLevel(level: number): FontLevel {
  if (!Number.isFinite(level)) {
    return DEFAULT_READER_PREFERENCES.fontLevel;
  }
  const rounded = Math.round(level);
  if (rounded <= 1) {
    return 1;
  }
  if (rounded >= 3) {
    return 3;
  }
  return 2;
}

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_READER_PREFERENCES.brightness;
  }
  const clamped = Math.max(0.4, Math.min(1, value));
  return Math.round(clamped * 100) / 100;
}

export function resolveColorScheme(
  themeMode: ThemeMode,
  deviceScheme: 'light' | 'dark' | null | undefined,
): ResolvedColorScheme {
  if (themeMode === 'light' || themeMode === 'sepia' || themeMode === 'dark') {
    return themeMode;
  }
  return deviceScheme === 'dark' ? 'dark' : 'light';
}
