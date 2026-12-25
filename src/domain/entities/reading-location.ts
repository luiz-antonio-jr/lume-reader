export interface ReadingLocation {
  readonly cfi: string;
  readonly progressPercent: number;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly chapterHref: string | null;
  readonly chapterTitle: string | null;
  readonly excerpt: string;
}
