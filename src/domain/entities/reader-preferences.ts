export type FontLevel = 1 | 2 | 3;

export type ThemeMode = 'system' | 'light' | 'dark';

export type ResolvedColorScheme = 'light' | 'dark';

export interface FontPreset {
  readonly level: FontLevel;
  readonly label: string;
  readonly fontSizePx: number;
  readonly lineHeight: number;
}

export interface ReaderPreferences {
  readonly fontLevel: FontLevel;
  readonly themeMode: ThemeMode;
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  fontLevel: 2,
  themeMode: 'system',
};

export const FONT_PRESETS: Readonly<Record<FontLevel, FontPreset>> = {
  1: { level: 1, label: 'Compacto', fontSizePx: 15, lineHeight: 1.55 },
  2: { level: 2, label: 'Padrão', fontSizePx: 18, lineHeight: 1.65 },
  3: { level: 3, label: 'Amplo', fontSizePx: 21, lineHeight: 1.7 },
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

export function resolveColorScheme(
  themeMode: ThemeMode,
  deviceScheme: 'light' | 'dark' | null | undefined,
): ResolvedColorScheme {
  if (themeMode === 'light' || themeMode === 'dark') {
    return themeMode;
  }
  return deviceScheme === 'dark' ? 'dark' : 'light';
}
