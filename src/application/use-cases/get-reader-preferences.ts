import {
  DEFAULT_READER_PREFERENCES,
  type ReaderPreferences,
} from '@/domain/entities/reader-preferences';
import type { PreferencesRepository } from '@/domain/repositories/preferences-repository';

export class GetReaderPreferencesUseCase {
  constructor(private readonly preferencesRepository: PreferencesRepository) {}

  async execute(): Promise<ReaderPreferences> {
    return (await this.preferencesRepository.get()) ?? { ...DEFAULT_READER_PREFERENCES };
  }
}
