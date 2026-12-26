import {
  DEFAULT_READER_PREFERENCES,
  FONT_PRESETS,
  LINE_SPACING_VALUES,
  MARGIN_VALUES_PX,
  clampBrightness,
  clampFontLevel,
  resolveColorScheme,
} from './reader-preferences';

describe('domain/entities/reader-preferences', () => {
  it('defines sensible V2 defaults aligned with DESIGN.md', () => {
    expect(DEFAULT_READER_PREFERENCES).toEqual({
      fontLevel: 2,
      themeMode: 'system',
      fontFamily: 'serif',
      lineSpacing: 'normal',
      marginLevel: 'normal',
      readingFlow: 'paginated',
      brightness: 1,
    });
    expect(FONT_PRESETS[1]).toEqual({ level: 1, label: 'Compacto', fontSizePx: 15, lineHeight: 1.55 });
    expect(FONT_PRESETS[2]).toEqual({ level: 2, label: 'Padrão', fontSizePx: 18, lineHeight: 1.65 });
    expect(FONT_PRESETS[3]).toEqual({ level: 3, label: 'Amplo', fontSizePx: 21, lineHeight: 1.7 });
    expect(LINE_SPACING_VALUES).toEqual({ compact: 1.45, normal: 1.65, relaxed: 1.85 });
    expect(MARGIN_VALUES_PX).toEqual({ narrow: 16, normal: 24, wide: 32 });
  });

  describe('clampFontLevel', () => {
    it('clamps numeric values into 1 | 2 | 3', () => {
      expect(clampFontLevel(0)).toBe(1);
      expect(clampFontLevel(-3)).toBe(1);
      expect(clampFontLevel(1.4)).toBe(1);
      expect(clampFontLevel(2)).toBe(2);
      expect(clampFontLevel(3.9)).toBe(3);
      expect(clampFontLevel(99)).toBe(3);
      expect(clampFontLevel(Number.NaN)).toBe(2);
    });
  });

  describe('clampBrightness', () => {
    it('clamps brightness into 0.4..1.0 rounded to 2 decimals', () => {
      expect(clampBrightness(0.1)).toBe(0.4);
      expect(clampBrightness(0.734)).toBe(0.73);
      expect(clampBrightness(1.5)).toBe(1);
      expect(clampBrightness(Number.NaN)).toBe(1);
    });
  });

  describe('resolveColorScheme', () => {
    it('follows device scheme when mode is "system"', () => {
      expect(resolveColorScheme('system', 'dark')).toBe('dark');
      expect(resolveColorScheme('system', 'light')).toBe('light');
      expect(resolveColorScheme('system', null)).toBe('light');
      expect(resolveColorScheme('system', undefined)).toBe('light');
    });

    it('respects explicit light, sepia, and dark overrides', () => {
      expect(resolveColorScheme('light', 'dark')).toBe('light');
      expect(resolveColorScheme('sepia', 'dark')).toBe('sepia');
      expect(resolveColorScheme('sepia', 'light')).toBe('sepia');
      expect(resolveColorScheme('dark', 'light')).toBe('dark');
    });
  });
});
