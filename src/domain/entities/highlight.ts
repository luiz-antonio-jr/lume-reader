export type HighlightColor = 'amber' | 'terracotta' | 'olive' | 'teal';

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = [
  'amber',
  'terracotta',
  'olive',
  'teal',
];

export interface Highlight {
  readonly id: string;
  readonly bookId: string;
  readonly cfiRange: string;
  readonly text: string;
  readonly note: string | null;
  readonly color: HighlightColor;
  readonly chapterTitle: string;
  readonly pageNumber: number;
  readonly createdAt: number;
}
