import type { Bookmark } from '../entities/bookmark';

export interface BookmarkRepository {
  findByBookId(bookId: string): Promise<Bookmark[]>;
  findByBookIdAndCfi(bookId: string, cfi: string): Promise<Bookmark | null>;
  save(bookmark: Bookmark): Promise<void>;
  delete(id: string): Promise<void>;
}
