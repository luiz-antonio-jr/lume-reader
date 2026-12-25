import type { Bookmark } from '@/domain/entities/bookmark';
import type { BookmarkRepository } from '@/domain/repositories/bookmark-repository';
import type { SqlDatabaseLike } from './sqlite-client';

interface BookmarkRow {
  id: string;
  book_id: string;
  cfi: string;
  page_number: number;
  chapter_title: string;
  excerpt: string;
  created_at: number;
}

function mapBookmarkRow(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    bookId: row.book_id,
    cfi: row.cfi,
    pageNumber: row.page_number,
    chapterTitle: row.chapter_title,
    excerpt: row.excerpt,
    createdAt: row.created_at,
  };
}

export class SqliteBookmarkRepository implements BookmarkRepository {
  constructor(private readonly db: SqlDatabaseLike) {}

  async findByBookId(bookId: string): Promise<Bookmark[]> {
    const rows = await this.db.getAllAsync<BookmarkRow>(
      'SELECT * FROM bookmarks WHERE book_id = ? ORDER BY created_at DESC',
      bookId,
    );
    return rows.map(mapBookmarkRow);
  }

  async findByBookIdAndCfi(bookId: string, cfi: string): Promise<Bookmark | null> {
    const row = await this.db.getFirstAsync<BookmarkRow>(
      'SELECT * FROM bookmarks WHERE book_id = ? AND cfi = ?',
      bookId,
      cfi,
    );
    return row ? mapBookmarkRow(row) : null;
  }

  async save(bookmark: Bookmark): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO bookmarks (
        id, book_id, cfi, page_number, chapter_title, excerpt, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      bookmark.id,
      bookmark.bookId,
      bookmark.cfi,
      bookmark.pageNumber,
      bookmark.chapterTitle,
      bookmark.excerpt,
      bookmark.createdAt,
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM bookmarks WHERE id = ?', id);
  }
}
