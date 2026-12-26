import type { Highlight, HighlightColor } from '@/domain/entities/highlight';
import type { ClockPort } from '@/domain/ports/clock';
import type { IdGeneratorPort } from '@/domain/ports/id-generator';
import type { HighlightRepository } from '@/domain/repositories/highlight-repository';

export interface CreateHighlightInput {
  readonly bookId: string;
  readonly cfiRange: string;
  readonly text: string;
  readonly note?: string | null;
  readonly color: HighlightColor;
  readonly chapterTitle: string;
  readonly pageNumber: number;
}

export class CreateHighlightUseCase {
  constructor(
    private readonly highlightRepository: HighlightRepository,
    private readonly idGenerator: IdGeneratorPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: CreateHighlightInput): Promise<Highlight> {
    const trimmedNote = input.note?.trim() ?? '';
    const highlight: Highlight = {
      id: this.idGenerator.nextId(),
      bookId: input.bookId,
      cfiRange: input.cfiRange,
      text: input.text.trim(),
      note: trimmedNote.length > 0 ? trimmedNote : null,
      color: input.color,
      chapterTitle: input.chapterTitle,
      pageNumber: Math.max(1, Math.round(input.pageNumber)),
      createdAt: this.clock.now(),
    };

    await this.highlightRepository.save(highlight);
    return highlight;
  }
}
