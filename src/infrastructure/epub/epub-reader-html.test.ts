import { buildEpubReaderHtml } from './epub-reader-html';

describe('buildEpubReaderHtml', () => {
  it('embeds offline JSZip and epub.js scripts with no external CDN script tags', () => {
    const html = buildEpubReaderHtml({
      epubBase64: 'U0FNUExF',
      initialCfi: 'epubcfi(/6/4)',
      colorScheme: 'light',
      fontLevel: 2,
    });

    expect(html).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(html).toContain('JSZip');
    expect(html).toContain('ePub');
    expect(html).toContain('#FDF9F3');
    expect(html).toContain('#1C1C18');
    expect(html).toContain('epubcfi(/6/4)');
    expect(html).toContain('window.__lumeReader');
    expect(html).toContain('syncHighlights');
    expect(html).toContain('searchBook');
    expect(html).toContain('selectionchange');
    expect(html).toContain('contextmenu');
    expect(html).toContain('-webkit-touch-callout');
    expect(html).toContain('::selection');
    expect(html).toContain('renderedHighlightsSignature');
    expect(html).toContain('touchedHighlightId');
    expect(html).toContain('lastHighlightHandledAt');
    expect(html).toContain('resolveTapZone');
    expect(html).toContain('.epub-container');
    expect(html).toContain('scrollLeft');
    expect(html).not.toContain('win.frameElement');
    expect(html).toContain('lastTouchEndAt');
    expect(html).toContain('longPress');
    expect(html).toContain('longPressTimer');
    expect(html).toContain('touchmove');
    expect(html).toContain('touchcancel');
    expect(html).toContain('lastLongPressAt');
    expect(html).toContain('tapLeft');
    expect(html).toContain('tapRight');
    expect(html).toContain('multiply');
  });

  it('uses official Stitch Sepia and Dark tokens including highlight palettes', () => {
    const sepiaHtml = buildEpubReaderHtml({
      epubBase64: 'U0FNUExF',
      initialCfi: null,
      colorScheme: 'sepia',
      fontLevel: 2,
      fontFamily: 'sans',
      lineSpacing: 'relaxed',
      marginLevel: 'wide',
      readingFlow: 'scrolled',
    });
    expect(sepiaHtml).toContain('#F1EDE7');
    expect(sepiaHtml).toContain('#2D241C');
    expect(sepiaHtml).toContain('#F5DFB5');
    expect(sepiaHtml).toContain('"readingFlow":"scrolled"');

    const darkHtml = buildEpubReaderHtml({
      epubBase64: 'U0FNUExF',
      initialCfi: null,
      colorScheme: 'dark',
      fontLevel: 3,
    });
    expect(darkHtml).toContain('#141310');
    expect(darkHtml).toContain('#E6E2DC');
    expect(darkHtml).toContain('#3E3019');
    expect(darkHtml).toContain('"fontLevel":3');
    expect(darkHtml).toContain('"fontSizePx":21');
  });
});
