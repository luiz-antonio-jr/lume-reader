export interface BookSearchResult {
  readonly id: string;
  readonly cfi: string;
  readonly chapterHref: string | null;
  readonly chapterTitle: string;
  readonly excerpt: string;
}
