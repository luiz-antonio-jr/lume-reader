import type { Highlight, HighlightColor } from '@/domain/entities/highlight';
import type {
  HighlightRepository,
  HighlightUpdatePatch,
} from '@/domain/repositories/highlight-repository';
import type { SqlDatabaseLike } from './sqlite-client';

interface HighlightRow {
  id: string;
  book_id: string;
  cfi_range: string;
  text: string;
  note: string | null;
  color: string;
  chapter_title: string;
  page_number: number;
  created_at: number;
}

function normalizeHighlightColor(value: string): HighlightColor {
  if (value === 'amber' || value === 'terracotta' || value === 'olive' || value === 'teal') {
    return value;
  }
  return 'amber';
}

function mapHighlightRow(row: HighlightRow): Highlight {
  return {
    id: row.id,
    bookId: row.book_id,
    cfiRange: row.cfi_range,
    text: row.text,
    note: row.note,
    color: normalizeHighlightColor(row.color),
    chapterTitle: row.chapter_title,
    pageNumber: row.page_number,
    createdAt: row.created_at,
  };
}

export class SqliteHighlightRepository implements HighlightRepository {
  constructor(private readonly db: SqlDatabaseLike) {}

  async findByBookId(bookId: string): Promise<Highlight[]> {
    const rows = await this.db.getAllAsync<HighlightRow>(
      'SELECT * FROM highlights WHERE book_id = ? ORDER BY created_at DESC',
      bookId,
    );
    return rows.map(mapHighlightRow);
  }

  async save(highlight: Highlight): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO highlights (
        id, book_id, cfi_range, text, note, color, chapter_title, page_number, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      highlight.id,
      highlight.bookId,
      highlight.cfiRange,
      highlight.text,
      highlight.note,
      highlight.color,
      highlight.chapterTitle,
      highlight.pageNumber,
      highlight.createdAt,
    );
  }

  async update(id: string, patch: HighlightUpdatePatch): Promise<void> {
    if (patch.note !== undefined && patch.color !== undefined) {
      await this.db.runAsync(
        'UPDATE highlights SET note = ?, color = ? WHERE id = ?',
        patch.note,
        patch.color,
        id,
      );
      return;
    }
    if (patch.note !== undefined) {
      await this.db.runAsync('UPDATE highlights SET note = ? WHERE id = ?', patch.note, id);
      return;
    }
    if (patch.color !== undefined) {
      await this.db.runAsync('UPDATE highlights SET color = ? WHERE id = ?', patch.color, id);
    }
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM highlights WHERE id = ?', id);
  }
}
