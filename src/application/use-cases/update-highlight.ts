import type { HighlightColor } from '@/domain/entities/highlight';
import type { HighlightRepository } from '@/domain/repositories/highlight-repository';

export interface UpdateHighlightInput {
  readonly id: string;
  readonly note?: string | null;
  readonly color?: HighlightColor;
}

export class UpdateHighlightUseCase {
  constructor(private readonly highlightRepository: HighlightRepository) {}

  async execute(input: UpdateHighlightInput): Promise<void> {
    const normalizedNote =
      input.note === undefined ? undefined : input.note && input.note.trim().length > 0 ? input.note.trim() : null;

    await this.highlightRepository.update(input.id, {
      note: normalizedNote,
      color: input.color,
    });
  }
}
