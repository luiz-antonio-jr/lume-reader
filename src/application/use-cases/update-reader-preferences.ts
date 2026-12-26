import {
  DEFAULT_READER_PREFERENCES,
  clampBrightness,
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
      fontFamily: patch.fontFamily ?? current.fontFamily,
      lineSpacing: patch.lineSpacing ?? current.lineSpacing,
      marginLevel: patch.marginLevel ?? current.marginLevel,
      readingFlow: patch.readingFlow ?? current.readingFlow,
      brightness:
        patch.brightness !== undefined ? clampBrightness(patch.brightness) : current.brightness,
    };
    await this.preferencesRepository.save(next);
    return next;
  }
}
