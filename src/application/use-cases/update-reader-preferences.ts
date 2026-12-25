import {
  DEFAULT_READER_PREFERENCES,
  clampFontLevel,
  type ReaderPreferences,
} from '@/domain/entities/reader-preferences';
import type { PreferencesRepository } from '@/domain/repositories/preferences-repository';

export class UpdateReaderPreferencesUseCase {
  constructor(private readonly preferencesRepository: PreferencesRepository) {}

  async execute(patch: Partial<ReaderPreferences>): Promise<ReaderPreferences> {
    const current = (await this.preferencesRepository.get()) ?? { ...DEFAULT_READER_PREFERENCES };
    const next: ReaderPreferences = {
      fontLevel: patch.fontLevel !== undefined ? clampFontLevel(patch.fontLevel) : current.fontLevel,
      themeMode: patch.themeMode ?? current.themeMode,
    };
    await this.preferencesRepository.save(next);
    return next;
  }
}
