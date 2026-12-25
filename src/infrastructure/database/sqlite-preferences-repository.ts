import {
  clampFontLevel,
  type ReaderPreferences,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import type { PreferencesRepository } from '@/domain/repositories/preferences-repository';
import type { SqlDatabaseLike } from './sqlite-client';

interface PreferencesRow {
  font_level: number;
  theme_mode: string;
}

function normalizeThemeMode(value: string): ThemeMode {
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

export class SqlitePreferencesRepository implements PreferencesRepository {
  constructor(private readonly db: SqlDatabaseLike) {}

  async get(): Promise<ReaderPreferences | null> {
    const row = await this.db.getFirstAsync<PreferencesRow>(
      'SELECT font_level, theme_mode FROM preferences WHERE id = 1',
    );
    if (!row) {
      return null;
    }
    return {
      fontLevel: clampFontLevel(row.font_level),
      themeMode: normalizeThemeMode(row.theme_mode),
    };
  }

  async save(preferences: ReaderPreferences): Promise<void> {
    await this.db.runAsync(
      'INSERT OR REPLACE INTO preferences (id, font_level, theme_mode) VALUES (?, ?, ?)',
      1,
      clampFontLevel(preferences.fontLevel),
      preferences.themeMode,
    );
  }
}
