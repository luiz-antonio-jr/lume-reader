import { InvalidEpubError } from '@/domain/errors/domain-errors';
import {
  FakeDocumentPicker,
  FakeMetadataParser,
  FixedClock,
  InMemoryBookRepository,
  InMemoryFileStorage,
  SequenceIdGenerator,
} from '../__test-helpers__/in-memory-adapters';
import { ImportBookUseCase } from './import-book';

describe('ImportBookUseCase', () => {
  const createSubject = () => {
    const bookRepository = new InMemoryBookRepository();
    const fileStorage = new InMemoryFileStorage();
    const documentPicker = new FakeDocumentPicker(null);
    const metadataParser = new FakeMetadataParser(async () => ({
      title: 'Memórias Póstumas',
      author: 'Machado de Assis',
    }));
    const idGenerator = new SequenceIdGenerator();
    const clock = new FixedClock(1_700_000_000_000);

    const useCase = new ImportBookUseCase({
      bookRepository,
      fileStorage,
      documentPicker,
      metadataParser,
      idGenerator,
      clock,
    });

    return { useCase, bookRepository, fileStorage, documentPicker, metadataParser, clock };
  };

  it('returns null when user cancels picking', async () => {
    const { useCase, bookRepository } = createSubject();
    const result = await useCase.execute();
    expect(result).toBeNull();
    expect(await bookRepository.findAllOrderedByRecent()).toHaveLength(0);
  });

  it('throws InvalidEpubError when selected file is not an EPUB', async () => {
    const { useCase, documentPicker, fileStorage } = createSubject();
    documentPicker.setNextResult({
      uri: 'file:///cache/manual.pdf',
      name: 'manual.pdf',
      mimeType: 'application/pdf',
    });

    await expect(useCase.execute()).rejects.toThrow(InvalidEpubError);
    expect(fileStorage.files.size).toBe(0);
  });

  it('copies EPUB, parses metadata, and saves book with initial 0% progress', async () => {
    const { useCase, documentPicker, bookRepository, fileStorage } = createSubject();
    documentPicker.setNextResult({
      uri: 'file:///cache/memorias.epub',
      name: 'memorias.epub',
      mimeType: 'application/epub+zip',
    });

    const book = await useCase.execute();
    expect(book).toEqual({
      id: 'id-1',
      title: 'Memórias Póstumas',
      author: 'Machado de Assis',
      fileUri: 'file:///documents/lume-books/id-1.epub',
      fileName: 'memorias.epub',
      coverUri: null,
      progressPercent: 0,
      currentCfi: null,
      currentChapterTitle: null,
      currentPage: 0,
      totalPages: 0,
      lastOpenedAt: 1_700_000_000_000,
      createdAt: 1_700_000_000_000,
    });
    expect(await fileStorage.exists(book!.fileUri)).toBe(true);
    expect(await bookRepository.findById('id-1')).toEqual(book);
  });

  it('deletes copied file if metadata parsing fails', async () => {
    const bookRepository = new InMemoryBookRepository();
    const fileStorage = new InMemoryFileStorage();
    const documentPicker = new FakeDocumentPicker({
      uri: 'file:///cache/corrupted.epub',
      name: 'corrupted.epub',
      mimeType: 'application/epub+zip',
    });
    const metadataParser = new FakeMetadataParser(async () => {
      throw new InvalidEpubError('Corrupted archive');
    });

    const useCase = new ImportBookUseCase({
      bookRepository,
      fileStorage,
      documentPicker,
      metadataParser,
      idGenerator: new SequenceIdGenerator(),
      clock: new FixedClock(1000),
    });

    await expect(useCase.execute()).rejects.toThrow(InvalidEpubError);
    expect(fileStorage.files.size).toBe(0);
    expect(fileStorage.deletedUris).toEqual(['file:///documents/lume-books/id-1.epub']);
    expect(await bookRepository.findAllOrderedByRecent()).toHaveLength(0);
  });
});
