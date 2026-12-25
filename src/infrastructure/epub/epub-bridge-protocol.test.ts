import {
  parseReaderInboundEvent,
  serializeReaderCommand,
} from './epub-bridge-protocol';

describe('epub-bridge-protocol', () => {
  describe('parseReaderInboundEvent', () => {
    it('parses ready, tapCenter, swipe, and error events', () => {
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'ready' }))).toEqual({
        type: 'ready',
      });
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'tapCenter' }))).toEqual({
        type: 'tapCenter',
      });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'swipe', direction: 'next' })),
      ).toEqual({ type: 'swipe', direction: 'next' });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'error', message: 'Falha' })),
      ).toEqual({ type: 'error', message: 'Falha' });
    });

    it('parses bookLoaded and relocated events', () => {
      const loaded = parseReaderInboundEvent(
        JSON.stringify({
          type: 'bookLoaded',
          totalPages: 120,
          chapters: [{ id: 'ch-1', label: '1. O cais antigo', href: 'chapter-1.xhtml', level: 0 }],
        }),
      );
      expect(loaded).toEqual({
        type: 'bookLoaded',
        totalPages: 120,
        chapters: [{ id: 'ch-1', label: '1. O cais antigo', href: 'chapter-1.xhtml', level: 0 }],
      });

      const relocated = parseReaderInboundEvent(
        JSON.stringify({
          type: 'relocated',
          location: {
            cfi: 'epubcfi(/6/4)',
            progressPercent: 28,
            currentPage: 68,
            totalPages: 240,
            chapterHref: 'chapter-4.xhtml',
            chapterTitle: '4. As águas de março',
            excerpt: 'O cheiro de sal...',
          },
        }),
      );
      expect(relocated).toEqual({
        type: 'relocated',
        location: {
          cfi: 'epubcfi(/6/4)',
          progressPercent: 28,
          currentPage: 68,
          totalPages: 240,
          chapterHref: 'chapter-4.xhtml',
          chapterTitle: '4. As águas de março',
          excerpt: 'O cheiro de sal...',
        },
      });
    });

    it('returns null for malformed JSON or unknown events', () => {
      expect(parseReaderInboundEvent('{invalid')).toBeNull();
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'unknown' }))).toBeNull();
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'swipe', direction: 'up' }))).toBeNull();
    });
  });

  describe('serializeReaderCommand', () => {
    it('wraps serialized command in safe window.__lumeReader.handleCommand call', () => {
      const script = serializeReaderCommand({ type: 'goToHref', href: 'chapter-2.xhtml' });
      expect(script).toContain('window.__lumeReader');
      expect(script).toContain('"type":"goToHref"');
      expect(script).toContain('"href":"chapter-2.xhtml"');
      expect(script.trim().endsWith('true;')).toBe(true);
    });
  });
});
