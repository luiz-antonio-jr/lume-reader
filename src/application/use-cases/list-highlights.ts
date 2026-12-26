import type { Highlight } from '@/domain/entities/highlight';
import type { HighlightRepository } from '@/domain/repositories/highlight-repository';

export class ListHighlightsUseCase {
  constructor(private readonly highlightRepository: HighlightRepository) {}

  execute(bookId: string): Promise<Highlight[]> {
    return this.highlightRepository.findByBookId(bookId);
  }
}
