import { DEFAULT_READER_PREFERENCES } from '@/domain/entities/reader-preferences';
import { InMemoryPreferencesRepository } from '../__test-helpers__/in-memory-adapters';
import { GetReaderPreferencesUseCase } from './get-reader-preferences';
import { UpdateReaderPreferencesUseCase } from './update-reader-preferences';

describe('Reader preferences use cases', () => {
  it('returns default preferences when none have been saved', async () => {
    const repo = new InMemoryPreferencesRepository();
    const prefs = await new GetReaderPreferencesUseCase(repo).execute();
    expect(prefs).toEqual(DEFAULT_READER_PREFERENCES);
  });

  it('merges partial updates and clamps fontLevel', async () => {
    const repo = new InMemoryPreferencesRepository();
    const update = new UpdateReaderPreferencesUseCase(repo);

    const first = await update.execute({ themeMode: 'dark' });
    expect(first).toEqual({ fontLevel: 2, themeMode: 'dark' });

    const second = await update.execute({ fontLevel: 99 as unknown as 3 });
    expect(second).toEqual({ fontLevel: 3, themeMode: 'dark' });
  });
});
