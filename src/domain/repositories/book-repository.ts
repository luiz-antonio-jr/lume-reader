import type { Book } from '../entities/book';

export interface BookProgressUpdate {
  readonly progressPercent: number;
  readonly currentCfi: string;
  readonly currentChapterTitle: string | null;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly lastOpenedAt: number;
}

export interface BookRepository {
  findAllOrderedByRecent(): Promise<Book[]>;
  findById(id: string): Promise<Book | null>;
  save(book: Book): Promise<void>;
  updateProgress(id: string, update: BookProgressUpdate): Promise<void>;
  touchLastOpenedAt(id: string, timestamp: number): Promise<void>;
  delete(id: string): Promise<void>;
}
