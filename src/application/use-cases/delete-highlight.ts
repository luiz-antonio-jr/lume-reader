import type { HighlightRepository } from '@/domain/repositories/highlight-repository';

export class DeleteHighlightUseCase {
  constructor(private readonly highlightRepository: HighlightRepository) {}

  execute(highlightId: string): Promise<void> {
    return this.highlightRepository.delete(highlightId);
  }
}
