import { clampProgressPercent } from '@/domain/entities/book';
import type { ClockPort } from '@/domain/ports/clock';
import type { BookRepository } from '@/domain/repositories/book-repository';

export interface SaveReadingProgressInput {
  readonly bookId: string;
  readonly progressPercent: number;
  readonly currentCfi: string;
  readonly currentChapterTitle: string | null;
  readonly currentPage: number;
  readonly totalPages: number;
}

export class SaveReadingProgressUseCase {
  constructor(
    private readonly bookRepository: BookRepository,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: SaveReadingProgressInput): Promise<void> {
    await this.bookRepository.updateProgress(input.bookId, {
      progressPercent: clampProgressPercent(input.progressPercent),
      currentCfi: input.currentCfi,
      currentChapterTitle: input.currentChapterTitle,
      currentPage: Math.max(0, Math.round(input.currentPage)),
      totalPages: Math.max(0, Math.round(input.totalPages)),
      lastOpenedAt: this.clock.now(),
    });
  }
}
