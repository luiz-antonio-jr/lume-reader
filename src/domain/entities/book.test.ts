import {
  clampProgressPercent,
  estimateRemainingMinutes,
  filterAndSearchBooks,
  formatProgressLabel,
  isSupportedEpubFile,
  normalizeBookTitleFromFileName,
  type Book,
} from './book';

const makeBook = (overrides: Partial<Book> = {}): Book => ({
  id: 'b1',
  title: 'A Casa das Marés',
  author: 'Clara Vasconcelos',
  fileUri: 'file:///books/b1.epub',
  fileName: 'b1.epub',
  coverUri: null,
  progressPercent: 0,
  currentCfi: null,
  currentChapterTitle: null,
  currentPage: 0,
  totalPages: 0,
  lastOpenedAt: 100,
  createdAt: 100,
  ...overrides,
});

describe('domain/entities/book', () => {
  describe('normalizeBookTitleFromFileName', () => {
    it('strips .epub extension case-insensitively and normalizes separators', () => {
      expect(normalizeBookTitleFromFileName('A_Casa-das_Mares.EPUB')).toBe('A Casa das Mares');
      expect(normalizeBookTitleFromFileName('  dom-casmurro.epub  ')).toBe('dom casmurro');
    });

    it('falls back to "Livro sem título" when name becomes empty', () => {
      expect(normalizeBookTitleFromFileName('.epub')).toBe('Livro sem título');
      expect(normalizeBookTitleFromFileName('   ---___   ')).toBe('Livro sem título');
    });
  });

  describe('isSupportedEpubFile', () => {
    it('accepts .epub extension case-insensitively', () => {
      expect(isSupportedEpubFile('livro.epub')).toBe(true);
      expect(isSupportedEpubFile('LIVRO.EPUB')).toBe(true);
    });

    it('accepts application/epub+zip mime type even without extension', () => {
      expect(isSupportedEpubFile('document', 'application/epub+zip')).toBe(true);
    });

    it('rejects unsupported extensions and mime types', () => {
      expect(isSupportedEpubFile('livro.pdf', 'application/pdf')).toBe(false);
      expect(isSupportedEpubFile('notes.txt', 'text/plain')).toBe(false);
      expect(isSupportedEpubFile('archive.zip', 'application/zip')).toBe(false);
    });
  });

  describe('clampProgressPercent', () => {
    it('clamps values to integer range 0..100', () => {
      expect(clampProgressPercent(-15)).toBe(0);
      expect(clampProgressPercent(28.6)).toBe(29);
      expect(clampProgressPercent(145)).toBe(100);
      expect(clampProgressPercent(Number.NaN)).toBe(0);
      expect(clampProgressPercent(Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe('formatProgressLabel', () => {
    it('returns "Novo" when book has never been read', () => {
      expect(formatProgressLabel({ progressPercent: 0, currentCfi: null })).toBe('Novo');
    });

    it('returns percentage string once reading has started', () => {
      expect(formatProgressLabel({ progressPercent: 0, currentCfi: 'epubcfi(/6/2)' })).toBe('0%');
      expect(formatProgressLabel({ progressPercent: 28, currentCfi: 'epubcfi(/6/4)' })).toBe('28%');
      expect(formatProgressLabel({ progressPercent: 100, currentCfi: null })).toBe('100%');
    });
  });

  describe('filterAndSearchBooks', () => {
    const books: Book[] = [
      makeBook({ id: '1', title: 'A Casa das Marés', author: 'Clara Vasconcelos', progressPercent: 28 }),
      makeBook({ id: '2', title: 'Cartografias do Silêncio', author: 'Henrique Moura', progressPercent: 0 }),
      makeBook({ id: '3', title: 'Caderno de Inverno', author: 'Beatriz Nogueira', progressPercent: 100 }),
    ];

    it('filters by reading status', () => {
      expect(filterAndSearchBooks(books, 'all', '').map((b) => b.id)).toEqual(['1', '2', '3']);
      expect(filterAndSearchBooks(books, 'reading', '').map((b) => b.id)).toEqual(['1']);
      expect(filterAndSearchBooks(books, 'completed', '').map((b) => b.id)).toEqual(['3']);
    });

    it('searches title and author case- and accent-insensitively', () => {
      expect(filterAndSearchBooks(books, 'all', 'mare').map((b) => b.id)).toEqual(['1']);
      expect(filterAndSearchBooks(books, 'all', 'silencio').map((b) => b.id)).toEqual(['2']);
      expect(filterAndSearchBooks(books, 'all', 'BEATRIZ').map((b) => b.id)).toEqual(['3']);
      expect(filterAndSearchBooks(books, 'reading', 'beatriz')).toEqual([]);
    });
  });

  describe('estimateRemainingMinutes', () => {
    it('estimates reading time left based on remaining pages', () => {
      expect(estimateRemainingMinutes(68, 73)).toBe(6);
      expect(estimateRemainingMinutes(0, 10)).toBe(12);
      expect(estimateRemainingMinutes(9, 10)).toBe(1);
    });

    it('returns null when book is finished or totalPages <= 1', () => {
      expect(estimateRemainingMinutes(0, 0)).toBeNull();
      expect(estimateRemainingMinutes(1, 1)).toBeNull();
      expect(estimateRemainingMinutes(100, 100)).toBeNull();
      expect(estimateRemainingMinutes(120, 100)).toBeNull();
    });
  });
});
