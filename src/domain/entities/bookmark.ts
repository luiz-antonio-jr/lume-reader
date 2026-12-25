export interface Bookmark {
  readonly id: string;
  readonly bookId: string;
  readonly cfi: string;
  readonly pageNumber: number;
  readonly chapterTitle: string;
  readonly excerpt: string;
  readonly createdAt: number;
}
