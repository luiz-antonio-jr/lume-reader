import type { BookmarkRepository } from '@/domain/repositories/bookmark-repository';

export class DeleteBookmarkUseCase {
  constructor(private readonly bookmarkRepository: BookmarkRepository) {}

  execute(bookmarkId: string): Promise<void> {
    return this.bookmarkRepository.delete(bookmarkId);
  }
}
