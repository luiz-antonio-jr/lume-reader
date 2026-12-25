export interface Book {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly fileUri: string;
  readonly fileName: string;
  readonly progressPercent: number;
  readonly currentCfi: string | null;
  readonly currentChapterTitle: string | null;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly lastOpenedAt: number;
  readonly createdAt: number;
}

const EPUB_EXTENSION_REGEX = /\.epub$/i;
const EPUB_MIME_TYPE = 'application/epub+zip';
const FALLBACK_BOOK_TITLE = 'Livro sem título';

export function normalizeBookTitleFromFileName(fileName: string): string {
  const withoutExtension = fileName.trim().replace(EPUB_EXTENSION_REGEX, '');
  const normalized = withoutExtension.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return normalized.length > 0 ? normalized : FALLBACK_BOOK_TITLE;
}

export function isSupportedEpubFile(fileName: string, mimeType?: string | null): boolean {
  if (EPUB_EXTENSION_REGEX.test(fileName.trim())) {
    return true;
  }
  return mimeType?.toLowerCase() === EPUB_MIME_TYPE;
}

export function clampProgressPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatProgressLabel(
  book: Pick<Book, 'progressPercent' | 'currentCfi'>,
): string {
  const clamped = clampProgressPercent(book.progressPercent);
  if (clamped === 0 && book.currentCfi === null) {
    return 'Novo';
  }
  return `${clamped}%`;
}
