import type { Bookmark } from '@/domain/entities/bookmark';
import type { ClockPort } from '@/domain/ports/clock';
import type { IdGeneratorPort } from '@/domain/ports/id-generator';
import type { BookmarkRepository } from '@/domain/repositories/bookmark-repository';

export interface ToggleBookmarkInput {
  readonly bookId: string;
  readonly cfi: string;
  readonly pageNumber: number;
  readonly chapterTitle: string;
  readonly excerpt: string;
}

export interface ToggleBookmarkResult {
  readonly bookmarked: boolean;
  readonly bookmark: Bookmark | null;
}

export class ToggleBookmarkUseCase {
  constructor(
    private readonly bookmarkRepository: BookmarkRepository,
    private readonly idGenerator: IdGeneratorPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: ToggleBookmarkInput): Promise<ToggleBookmarkResult> {
    const existing = await this.bookmarkRepository.findByBookIdAndCfi(input.bookId, input.cfi);
    if (existing) {
      await this.bookmarkRepository.delete(existing.id);
      return { bookmarked: false, bookmark: null };
    }

    const bookmark: Bookmark = {
      id: this.idGenerator.nextId(),
      bookId: input.bookId,
      cfi: input.cfi,
      pageNumber: Math.max(1, Math.round(input.pageNumber)),
      chapterTitle: input.chapterTitle,
      excerpt: input.excerpt.trim(),
      createdAt: this.clock.now(),
    };

    await this.bookmarkRepository.save(bookmark);
    return { bookmarked: true, bookmark };
  }
}
