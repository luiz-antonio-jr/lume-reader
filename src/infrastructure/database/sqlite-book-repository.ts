import type { Book } from '@/domain/entities/book';
import type { BookProgressUpdate, BookRepository } from '@/domain/repositories/book-repository';
import type { SqlDatabaseLike } from './sqlite-client';

interface BookRow {
  id: string;
  title: string;
  author: string;
  file_uri: string;
  file_name: string;
  cover_uri: string | null;
  progress_percent: number;
  current_cfi: string | null;
  current_chapter_title: string | null;
  current_page: number;
  total_pages: number;
  last_opened_at: number;
  created_at: number;
}

function mapBookRow(row: BookRow): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    fileUri: row.file_uri,
    fileName: row.file_name,
    coverUri: row.cover_uri ?? null,
    progressPercent: row.progress_percent,
    currentCfi: row.current_cfi,
    currentChapterTitle: row.current_chapter_title,
    currentPage: row.current_page,
    totalPages: row.total_pages,
    lastOpenedAt: row.last_opened_at,
    createdAt: row.created_at,
  };
}

export class SqliteBookRepository implements BookRepository {
  constructor(private readonly db: SqlDatabaseLike) {}

  async findAllOrderedByRecent(): Promise<Book[]> {
    const rows = await this.db.getAllAsync<BookRow>(
      'SELECT * FROM books ORDER BY last_opened_at DESC',
    );
    return rows.map(mapBookRow);
  }

  async findById(id: string): Promise<Book | null> {
    const row = await this.db.getFirstAsync<BookRow>('SELECT * FROM books WHERE id = ?', id);
    return row ? mapBookRow(row) : null;
  }

  async save(book: Book): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO books (
        id, title, author, file_uri, file_name, cover_uri, progress_percent,
        current_cfi, current_chapter_title, current_page, total_pages,
        last_opened_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      book.id,
      book.title,
      book.author,
      book.fileUri,
      book.fileName,
      book.coverUri,
      book.progressPercent,
      book.currentCfi,
      book.currentChapterTitle,
      book.currentPage,
      book.totalPages,
      book.lastOpenedAt,
      book.createdAt,
    );
  }

  async updateProgress(id: string, update: BookProgressUpdate): Promise<void> {
    await this.db.runAsync(
      `UPDATE books
       SET progress_percent = ?,
           current_cfi = ?,
           current_chapter_title = ?,
           current_page = ?,
           total_pages = ?,
           last_opened_at = ?
       WHERE id = ?`,
      update.progressPercent,
      update.currentCfi,
      update.currentChapterTitle,
      update.currentPage,
      update.totalPages,
      update.lastOpenedAt,
      id,
    );
  }

  async touchLastOpenedAt(id: string, timestamp: number): Promise<void> {
    await this.db.runAsync('UPDATE books SET last_opened_at = ? WHERE id = ?', timestamp, id);
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM books WHERE id = ?', id);
  }
}
