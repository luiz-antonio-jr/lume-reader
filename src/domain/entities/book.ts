export interface Book {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly fileUri: string;
  readonly fileName: string;
  readonly coverUri: string | null;
  readonly progressPercent: number;
  readonly currentCfi: string | null;
  readonly currentChapterTitle: string | null;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly lastOpenedAt: number;
  readonly createdAt: number;
}

export type BookFilter = 'all' | 'reading' | 'completed';

const EPUB_EXTENSION_REGEX = /\.epub$/i;
const EPUB_MIME_TYPE = 'application/epub+zip';
const FALLBACK_BOOK_TITLE = 'Livro sem título';
const MINUTES_PER_PAGE = 1.2;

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

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterAndSearchBooks(
  books: readonly Book[],
  filter: BookFilter,
  query: string,
): Book[] {
  const normalizedQuery = normalizeSearchText(query);

  return books.filter((book) => {
    if (filter === 'reading' && !(book.progressPercent > 0 && book.progressPercent < 100)) {
      return false;
    }
    if (filter === 'completed' && book.progressPercent < 100) {
      return false;
    }
    if (normalizedQuery.length === 0) {
      return true;
    }
    return (
      normalizeSearchText(book.title).includes(normalizedQuery) ||
      normalizeSearchText(book.author).includes(normalizedQuery)
    );
  });
}

export function estimateRemainingMinutes(currentPage: number, totalPages: number): number | null {
  if (!Number.isFinite(currentPage) || !Number.isFinite(totalPages)) {
    return null;
  }
  if (totalPages <= 1 || currentPage >= totalPages) {
    return null;
  }
  const remainingPages = Math.max(1, totalPages - Math.max(0, currentPage));
  return Math.max(1, Math.round(remainingPages * MINUTES_PER_PAGE));
}
