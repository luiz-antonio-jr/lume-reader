import {
  FixedClock,
  InMemoryBookmarkRepository,
  SequenceIdGenerator,
} from '../__test-helpers__/in-memory-adapters';
import { DeleteBookmarkUseCase } from './delete-bookmark';
import { ListBookmarksUseCase } from './list-bookmarks';
import { ToggleBookmarkUseCase } from './toggle-bookmark';

describe('Bookmark use cases', () => {
  it('adds a bookmark when none exists for (bookId, cfi) and removes it on second toggle', async () => {
    const repo = new InMemoryBookmarkRepository();
    const clock = new FixedClock(1_000);
    const idGenerator = new SequenceIdGenerator();
    const toggle = new ToggleBookmarkUseCase(repo, idGenerator, clock);
    const list = new ListBookmarksUseCase(repo);

    const added = await toggle.execute({
      bookId: 'book-1',
      cfi: 'epubcfi(/6/4)',
      pageNumber: 42,
      chapterTitle: 'Capítulo 2',
      excerpt: 'As cartas guardadas na gaveta...',
    });

    expect(added.bookmarked).toBe(true);
    expect(added.bookmark).toMatchObject({
      id: 'id-1',
      bookId: 'book-1',
      cfi: 'epubcfi(/6/4)',
      pageNumber: 42,
      createdAt: 1_000,
    });
    expect(await list.execute('book-1')).toHaveLength(1);

    const removed = await toggle.execute({
      bookId: 'book-1',
      cfi: 'epubcfi(/6/4)',
      pageNumber: 42,
      chapterTitle: 'Capítulo 2',
      excerpt: 'As cartas guardadas na gaveta...',
    });
    expect(removed).toEqual({ bookmarked: false, bookmark: null });
    expect(await list.execute('book-1')).toHaveLength(0);
  });

  it('orders bookmarks by most recent and deletes by id', async () => {
    const repo = new InMemoryBookmarkRepository();
    const clock = new FixedClock(1_000);
    const toggle = new ToggleBookmarkUseCase(repo, new SequenceIdGenerator(), clock);
    const list = new ListBookmarksUseCase(repo);
    const del = new DeleteBookmarkUseCase(repo);

    await toggle.execute({
      bookId: 'book-1',
      cfi: 'cfi-1',
      pageNumber: 10,
      chapterTitle: 'Cap. 1',
      excerpt: 'Primeiro',
    });
    clock.advance(500);
    await toggle.execute({
      bookId: 'book-1',
      cfi: 'cfi-2',
      pageNumber: 25,
      chapterTitle: 'Cap. 2',
      excerpt: 'Segundo',
    });

    const items = await list.execute('book-1');
    expect(items.map((item) => item.cfi)).toEqual(['cfi-2', 'cfi-1']);

    await del.execute(items[0]!.id);
    const afterDelete = await list.execute('book-1');
    expect(afterDelete.map((item) => item.cfi)).toEqual(['cfi-1']);
  });
});
