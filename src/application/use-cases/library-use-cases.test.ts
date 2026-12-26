import type { Book } from '@/domain/entities/book';
import { BookNotFoundError } from '@/domain/errors/domain-errors';
import {
  FixedClock,
  InMemoryBookRepository,
  InMemoryFileStorage,
} from '../__test-helpers__/in-memory-adapters';
import { GetBookUseCase } from './get-book';
import { ListRecentBooksUseCase } from './list-recent-books';
import { RemoveBookUseCase } from './remove-book';
import { SaveReadingProgressUseCase } from './save-reading-progress';

const makeBook = (overrides: Partial<Book> = {}): Book => ({
  id: 'book-1',
  title: 'Livro Teste',
  author: 'Autor Teste',
  fileUri: 'file:///documents/lume-books/book-1.epub',
  fileName: 'book-1.epub',
  coverUri: null,
  progressPercent: 0,
  currentCfi: null,
  currentChapterTitle: null,
  currentPage: 0,
  totalPages: 0,
  lastOpenedAt: 100,
  createdAt: 100,
  ...overrides,
});

describe('Book library & progress use cases', () => {
  it('lists books ordered by most recently opened', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(makeBook({ id: 'old', lastOpenedAt: 100 }));
    await repo.save(makeBook({ id: 'new', lastOpenedAt: 500 }));
    await repo.save(makeBook({ id: 'mid', lastOpenedAt: 300 }));

    const list = await new ListRecentBooksUseCase(repo).execute();
    expect(list.map((b) => b.id)).toEqual(['new', 'mid', 'old']);
  });

  it('gets book by id or throws BookNotFoundError', async () => {
    const repo = new InMemoryBookRepository();
    await repo.save(makeBook({ id: 'book-1' }));
    const getBook = new GetBookUseCase(repo);

    expect((await getBook.execute('book-1')).id).toBe('book-1');
    await expect(getBook.execute('missing')).rejects.toThrow(BookNotFoundError);
  });

  it('removes book record and deletes stored file gracefully', async () => {
    const repo = new InMemoryBookRepository();
    const storage = new InMemoryFileStorage();
    const book = makeBook({ id: 'book-1' });
    await repo.save(book);
    storage.files.set(book.fileUri, 'data');

    const removeBook = new RemoveBookUseCase(repo, storage);
    await removeBook.execute('book-1');

    expect(await repo.findById('book-1')).toBeNull();
    expect(await storage.exists(book.fileUri)).toBe(false);

    // Calling again on missing book/file should not throw
    await expect(removeBook.execute('book-1')).resolves.toBeUndefined();
  });

  it('saves clamped reading progress and updates lastOpenedAt', async () => {
    const repo = new InMemoryBookRepository();
    const clock = new FixedClock(9_999);
    await repo.save(makeBook({ id: 'book-1', lastOpenedAt: 100 }));

    await new SaveReadingProgressUseCase(repo, clock).execute({
      bookId: 'book-1',
      progressPercent: 142.4,
      currentCfi: 'epubcfi(/6/8)',
      currentChapterTitle: 'Capítulo 4',
      currentPage: 68,
      totalPages: 240,
    });

    const updated = await repo.findById('book-1');
    expect(updated).toMatchObject({
      progressPercent: 100,
      currentCfi: 'epubcfi(/6/8)',
      currentChapterTitle: 'Capítulo 4',
      currentPage: 68,
      totalPages: 240,
      lastOpenedAt: 9_999,
    });
  });
});
