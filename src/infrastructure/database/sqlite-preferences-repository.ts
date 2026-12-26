import {
  clampBrightness,
  clampFontLevel,
  type FontFamilyPreference,
  type LineSpacingLevel,
  type MarginLevel,
  type ReaderPreferences,
  type ReadingFlow,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import type { PreferencesRepository } from '@/domain/repositories/preferences-repository';
import type { SqlDatabaseLike } from './sqlite-client';

interface PreferencesRow {
  font_level: number;
  theme_mode: string;
  font_family?: string;
  line_spacing?: string;
  margin_level?: string;
  reading_flow?: string;
  brightness?: number;
}

function normalizeThemeMode(value: string): ThemeMode {
  if (value === 'light' || value === 'sepia' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

function normalizeFontFamily(value: string | undefined): FontFamilyPreference {
  if (value === 'serif' || value === 'sans' || value === 'dyslexic') {
    return value;
  }
  return 'serif';
}

function normalizeLineSpacing(value: string | undefined): LineSpacingLevel {
  if (value === 'compact' || value === 'normal' || value === 'relaxed') {
    return value;
  }
  return 'normal';
}

function normalizeMarginLevel(value: string | undefined): MarginLevel {
  if (value === 'narrow' || value === 'normal' || value === 'wide') {
    return value;
  }
  return 'normal';
}

function normalizeReadingFlow(value: string | undefined): ReadingFlow {
  if (value === 'paginated' || value === 'scrolled') {
    return value;
  }
  return 'paginated';
}

export class SqlitePreferencesRepository implements PreferencesRepository {
  constructor(private readonly db: SqlDatabaseLike) {}

  async get(): Promise<ReaderPreferences | null> {
    const row = await this.db.getFirstAsync<PreferencesRow>(
      `SELECT font_level, theme_mode, font_family, line_spacing, margin_level, reading_flow, brightness
       FROM preferences WHERE id = 1`,
    );
    if (!row) {
      return null;
    }
    return {
      fontLevel: clampFontLevel(row.font_level),
      themeMode: normalizeThemeMode(row.theme_mode),
      fontFamily: normalizeFontFamily(row.font_family),
      lineSpacing: normalizeLineSpacing(row.line_spacing),
      marginLevel: normalizeMarginLevel(row.margin_level),
      readingFlow: normalizeReadingFlow(row.reading_flow),
      brightness: clampBrightness(row.brightness ?? 1),
    };
  }

  async save(preferences: ReaderPreferences): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO preferences (
        id, font_level, theme_mode, font_family, line_spacing, margin_level, reading_flow, brightness
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      1,
      clampFontLevel(preferences.fontLevel),
      preferences.themeMode,
      preferences.fontFamily,
      preferences.lineSpacing,
      preferences.marginLevel,
      preferences.readingFlow,
      clampBrightness(preferences.brightness),
    );
  }
}
