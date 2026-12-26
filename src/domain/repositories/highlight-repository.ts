import type { Highlight, HighlightColor } from '../entities/highlight';

export interface HighlightUpdatePatch {
  readonly note?: string | null;
  readonly color?: HighlightColor;
}

export interface HighlightRepository {
  findByBookId(bookId: string): Promise<Highlight[]>;
  save(highlight: Highlight): Promise<void>;
  update(id: string, patch: HighlightUpdatePatch): Promise<void>;
  delete(id: string): Promise<void>;
}
