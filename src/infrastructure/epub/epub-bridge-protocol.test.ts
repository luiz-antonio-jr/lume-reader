import {
  parseReaderInboundEvent,
  serializeReaderCommand,
} from './epub-bridge-protocol';

describe('epub-bridge-protocol', () => {
  describe('parseReaderInboundEvent', () => {
    it('parses ready, tapCenter, swipe, textSelected, highlightClicked, and error events', () => {
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'ready' }))).toEqual({
        type: 'ready',
      });
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'tapCenter' }))).toEqual({
        type: 'tapCenter',
      });
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'tapLeft' }))).toEqual({
        type: 'tapLeft',
      });
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'tapRight' }))).toEqual({
        type: 'tapRight',
      });
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'longPress' }))).toEqual({
        type: 'longPress',
      });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'swipe', direction: 'next' })),
      ).toEqual({ type: 'swipe', direction: 'next' });
      expect(
        parseReaderInboundEvent(
          JSON.stringify({
            type: 'textSelected',
            cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:12)',
            text: 'O cheiro de sal',
          }),
        ),
      ).toEqual({
        type: 'textSelected',
        cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:12)',
        text: 'O cheiro de sal',
      });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'highlightClicked', id: 'hl-1' })),
      ).toEqual({ type: 'highlightClicked', id: 'hl-1' });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'selectionCleared' })),
      ).toEqual({ type: 'selectionCleared' });
      expect(
        parseReaderInboundEvent(JSON.stringify({ type: 'error', message: 'Falha' })),
      ).toEqual({ type: 'error', message: 'Falha' });
    });

    it('parses bookLoaded, relocated, and searchResults events', () => {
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

      const searchResults = parseReaderInboundEvent(
        JSON.stringify({
          type: 'searchResults',
          query: 'maré',
          results: [
            {
              id: '0-0',
              cfi: 'epubcfi(/6/4)',
              chapterHref: 'chapter-4.xhtml',
              chapterTitle: '4. As águas de março',
              excerpt: 'observou a maré recuar',
            },
          ],
        }),
      );
      expect(searchResults).toEqual({
        type: 'searchResults',
        query: 'maré',
        results: [
          {
            id: '0-0',
            cfi: 'epubcfi(/6/4)',
            chapterHref: 'chapter-4.xhtml',
            chapterTitle: '4. As águas de março',
            excerpt: 'observou a maré recuar',
          },
        ],
      });
    });

    it('returns null for malformed JSON or unknown events', () => {
      expect(parseReaderInboundEvent('{invalid')).toBeNull();
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'unknown' }))).toBeNull();
      expect(parseReaderInboundEvent(JSON.stringify({ type: 'swipe', direction: 'up' }))).toBeNull();
    });
  });

  describe('serializeReaderCommand', () => {
    it('wraps serialized V2 commands in safe window.__lumeReader.handleCommand call', () => {
      const script = serializeReaderCommand({ type: 'searchBook', query: 'maré' });
      expect(script).toContain('window.__lumeReader');
      expect(script).toContain('"type":"searchBook"');
      expect(script).toContain('"query":"maré"');
      expect(script.trim().endsWith('true;')).toBe(true);
    });
  });
});
