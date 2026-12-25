import type { Bookmark } from '@/domain/entities/bookmark';
import type { BookmarkRepository } from '@/domain/repositories/bookmark-repository';

export class ListBookmarksUseCase {
  constructor(private readonly bookmarkRepository: BookmarkRepository) {}

  execute(bookId: string): Promise<Bookmark[]> {
    return this.bookmarkRepository.findByBookId(bookId);
  }
}
