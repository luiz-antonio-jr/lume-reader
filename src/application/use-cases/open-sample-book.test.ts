import {
  FakeMetadataParser,
  FixedClock,
  InMemoryBookRepository,
  InMemoryFileStorage,
} from '../__test-helpers__/in-memory-adapters';
import { OpenSampleBookUseCase } from './open-sample-book';

describe('OpenSampleBookUseCase', () => {
  const createSubject = () => {
    const bookRepository = new InMemoryBookRepository();
    const fileStorage = new InMemoryFileStorage();
    const metadataParser = new FakeMetadataParser(async () => ({
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
    }));
    const clock = new FixedClock(1_000);
    const useCase = new OpenSampleBookUseCase({
      bookRepository,
      fileStorage,
      metadataParser,
      clock,
      sampleBookId: 'sample-a-casa-das-mares',
      sampleFileName: 'a-casa-das-mares.epub',
      sampleBase64: 'U0FNUExF',
    });
    return { useCase, bookRepository, fileStorage, clock };
  };

  it('writes sample EPUB and creates book record on first call', async () => {
    const { useCase, bookRepository, fileStorage } = createSubject();
    const book = await useCase.execute();

    expect(book.id).toBe('sample-a-casa-das-mares');
    expect(book.title).toBe('A Casa das Marés');
    expect(book.author).toBe('Clara Vasconcelos');
    expect(await fileStorage.exists(book.fileUri)).toBe(true);
    expect(await bookRepository.findById(book.id)).toEqual(book);
  });

  it('reuses existing sample book and refreshes lastOpenedAt when file still exists', async () => {
    const { useCase, clock } = createSubject();
    const first = await useCase.execute();
    clock.advance(5_000);
    const second = await useCase.execute();

    expect(second.id).toBe(first.id);
    expect(second.createdAt).toBe(1_000);
    expect(second.lastOpenedAt).toBe(6_000);
  });

  it('rewrites sample file if it was missing on disk', async () => {
    const { useCase, fileStorage, clock } = createSubject();
    const first = await useCase.execute();
    await fileStorage.delete(first.fileUri);

    clock.advance(2_000);
    const second = await useCase.execute();

    expect(await fileStorage.exists(second.fileUri)).toBe(true);
    expect(second.lastOpenedAt).toBe(3_000);
  });
});
