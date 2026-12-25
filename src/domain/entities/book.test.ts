import {
  clampProgressPercent,
  formatProgressLabel,
  isSupportedEpubFile,
  normalizeBookTitleFromFileName,
} from './book';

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
});
