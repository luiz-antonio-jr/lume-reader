import {
  DEFAULT_READER_PREFERENCES,
  FONT_PRESETS,
  clampFontLevel,
  resolveColorScheme,
} from './reader-preferences';

describe('domain/entities/reader-preferences', () => {
  it('defines sensible defaults aligned with DESIGN.md', () => {
    expect(DEFAULT_READER_PREFERENCES).toEqual({
      fontLevel: 2,
      themeMode: 'system',
    });
    expect(FONT_PRESETS[1]).toEqual({ level: 1, label: 'Compacto', fontSizePx: 15, lineHeight: 1.55 });
    expect(FONT_PRESETS[2]).toEqual({ level: 2, label: 'Padrão', fontSizePx: 18, lineHeight: 1.65 });
    expect(FONT_PRESETS[3]).toEqual({ level: 3, label: 'Amplo', fontSizePx: 21, lineHeight: 1.7 });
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

  describe('resolveColorScheme', () => {
    it('follows device scheme when mode is "system"', () => {
      expect(resolveColorScheme('system', 'dark')).toBe('dark');
      expect(resolveColorScheme('system', 'light')).toBe('light');
      expect(resolveColorScheme('system', null)).toBe('light');
      expect(resolveColorScheme('system', undefined)).toBe('light');
    });

    it('respects explicit light and dark overrides', () => {
      expect(resolveColorScheme('light', 'dark')).toBe('light');
      expect(resolveColorScheme('dark', 'light')).toBe('dark');
    });
  });
});
