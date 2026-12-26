import { DEFAULT_READER_PREFERENCES } from '@/domain/entities/reader-preferences';
import { InMemoryPreferencesRepository } from '../__test-helpers__/in-memory-adapters';
import { GetReaderPreferencesUseCase } from './get-reader-preferences';
import { UpdateReaderPreferencesUseCase } from './update-reader-preferences';

describe('Reader preferences use cases', () => {
  it('returns default V2 preferences when none have been saved', async () => {
    const repo = new InMemoryPreferencesRepository();
    const prefs = await new GetReaderPreferencesUseCase(repo).execute();
    expect(prefs).toEqual(DEFAULT_READER_PREFERENCES);
  });

  it('merges partial updates and clamps fontLevel and brightness', async () => {
    const repo = new InMemoryPreferencesRepository();
    const update = new UpdateReaderPreferencesUseCase(repo);

    const first = await update.execute({
      themeMode: 'sepia',
      fontFamily: 'sans',
      lineSpacing: 'relaxed',
      marginLevel: 'wide',
      readingFlow: 'scrolled',
    });
    expect(first).toEqual({
      fontLevel: 2,
      themeMode: 'sepia',
      fontFamily: 'sans',
      lineSpacing: 'relaxed',
      marginLevel: 'wide',
      readingFlow: 'scrolled',
      brightness: 1,
    });

    const second = await update.execute({
      fontLevel: 99 as unknown as 3,
      brightness: 0.1,
    });
    expect(second).toMatchObject({
      fontLevel: 3,
      themeMode: 'sepia',
      brightness: 0.4,
    });
  });
});
