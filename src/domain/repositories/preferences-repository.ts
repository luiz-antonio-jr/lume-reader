import type { ReaderPreferences } from '../entities/reader-preferences';

export interface PreferencesRepository {
  get(): Promise<ReaderPreferences | null>;
  save(preferences: ReaderPreferences): Promise<void>;
}
