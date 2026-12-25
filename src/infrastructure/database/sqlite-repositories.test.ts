import { initializeDatabase, type SqlDatabaseLike } from './sqlite-client';
import { SqliteBookRepository } from './sqlite-book-repository';
import { SqliteBookmarkRepository } from './sqlite-bookmark-repository';
import { SqlitePreferencesRepository } from './sqlite-preferences-repository';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

function createMockDb() {
  const execCalls: string[] = [];
  const runCalls: { sql: string; params: unknown[] }[] = [];
  const getFirstImpl = jest.fn<Promise<unknown>, [string, unknown[]]>().mockResolvedValue(null);
  const getAllImpl = jest.fn<Promise<unknown[]>, [string, unknown[]]>().mockResolvedValue([]);

  const db: SqlDatabaseLike = {
    execAsync: async (source: string) => {
      execCalls.push(source);
    },
    runAsync: async (source: string, ...params: unknown[]) => {
      runCalls.push({ sql: source, params });
      return { changes: 1, lastInsertRowId: 1 };
    },
    getFirstAsync: async <T,>(source: string, ...params: unknown[]) => {
      return (await getFirstImpl(source, params)) as T | null;
    },
    getAllAsync: async <T,>(source: string, ...params: unknown[]) => {
      return (await getAllImpl(source, params)) as T[];
    },
  };

  return { db, execCalls, runCalls, getFirstImpl, getAllImpl };
}

describe('SQLite repositories', () => {
  it('initializes schema with WAL, foreign keys, books, bookmarks, and preferences tables', async () => {
    const { db, execCalls } = createMockDb();
    await initializeDatabase(db);
    const sql = execCalls.join('\n');
    expect(sql).toContain('PRAGMA journal_mode = WAL;');
    expect(sql).toContain('PRAGMA foreign_keys = ON');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS books');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS bookmarks');
    expect(sql).toContain('ON DELETE CASCADE');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS preferences');
  });

  it('continues initializing schema when WAL journal mode throws', async () => {
    const execCalls: string[] = [];
    const db: SqlDatabaseLike = {
      execAsync: async (source: string) => {
        execCalls.push(source);
        if (source.includes('journal_mode')) {
          throw new Error('WAL unsupported');
        }
      },
      runAsync: async () => ({ changes: 0, lastInsertRowId: 0 }),
      getFirstAsync: async () => null,
      getAllAsync: async () => [],
    };

    await expect(initializeDatabase(db)).resolves.toBeUndefined();
    expect(execCalls).toHaveLength(2);
    expect(execCalls[1]).toContain('CREATE TABLE IF NOT EXISTS books');
  });

  it('maps book rows and binds parameters correctly', async () => {
    const { db, runCalls, getAllImpl } = createMockDb();
    const repo = new SqliteBookRepository(db);

    await repo.save({
      id: 'b1',
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
      fileUri: 'file:///books/b1.epub',
      fileName: 'b1.epub',
      progressPercent: 28,
      currentCfi: 'epubcfi(/6/4)',
      currentChapterTitle: 'Capítulo 4',
      currentPage: 68,
      totalPages: 240,
      lastOpenedAt: 200,
      createdAt: 100,
    });
    expect(runCalls[0]?.sql).toContain('INSERT OR REPLACE INTO books');
    expect(runCalls[0]?.params).toEqual([
      'b1',
      'A Casa das Marés',
      'Clara Vasconcelos',
      'file:///books/b1.epub',
      'b1.epub',
      28,
      'epubcfi(/6/4)',
      'Capítulo 4',
      68,
      240,
      200,
      100,
    ]);

    getAllImpl.mockResolvedValueOnce([
      {
        id: 'b1',
        title: 'A Casa das Marés',
        author: 'Clara Vasconcelos',
        file_uri: 'file:///books/b1.epub',
        file_name: 'b1.epub',
        progress_percent: 28,
        current_cfi: 'epubcfi(/6/4)',
        current_chapter_title: 'Capítulo 4',
        current_page: 68,
        total_pages: 240,
        last_opened_at: 200,
        created_at: 100,
      },
    ]);
    const list = await repo.findAllOrderedByRecent();
    expect(list[0]?.fileUri).toBe('file:///books/b1.epub');
    expect(list[0]?.progressPercent).toBe(28);
  });

  it('saves and maps bookmark rows', async () => {
    const { db, runCalls, getAllImpl } = createMockDb();
    const repo = new SqliteBookmarkRepository(db);

    await repo.save({
      id: 'bm-1',
      bookId: 'b1',
      cfi: 'epubcfi(/6/4)',
      pageNumber: 42,
      chapterTitle: 'Capítulo 2',
      excerpt: 'As cartas...',
      createdAt: 500,
    });
    expect(runCalls[0]?.sql).toContain('INSERT OR REPLACE INTO bookmarks');

    getAllImpl.mockResolvedValueOnce([
      {
        id: 'bm-1',
        book_id: 'b1',
        cfi: 'epubcfi(/6/4)',
        page_number: 42,
        chapter_title: 'Capítulo 2',
        excerpt: 'As cartas...',
        created_at: 500,
      },
    ]);
    const items = await repo.findByBookId('b1');
    expect(items[0]).toEqual({
      id: 'bm-1',
      bookId: 'b1',
      cfi: 'epubcfi(/6/4)',
      pageNumber: 42,
      chapterTitle: 'Capítulo 2',
      excerpt: 'As cartas...',
      createdAt: 500,
    });
  });

  it('saves and reads reader preferences with validation', async () => {
    const { db, runCalls, getFirstImpl } = createMockDb();
    const repo = new SqlitePreferencesRepository(db);

    expect(await repo.get()).toBeNull();

    await repo.save({ fontLevel: 3, themeMode: 'dark' });
    expect(runCalls[0]?.sql).toContain('INSERT OR REPLACE INTO preferences');
    expect(runCalls[0]?.params).toEqual([1, 3, 'dark']);

    getFirstImpl.mockResolvedValueOnce({ font_level: 3, theme_mode: 'dark' });
    expect(await repo.get()).toEqual({ fontLevel: 3, themeMode: 'dark' });

    getFirstImpl.mockResolvedValueOnce({ font_level: 9, theme_mode: 'invalid' });
    expect(await repo.get()).toEqual({ fontLevel: 3, themeMode: 'system' });
  });
});
