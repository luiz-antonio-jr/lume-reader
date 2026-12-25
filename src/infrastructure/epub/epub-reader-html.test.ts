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
  });

  it('uses Lume dark charcoal surface palette when colorScheme is dark', () => {
    const html = buildEpubReaderHtml({
      epubBase64: 'U0FNUExF',
      initialCfi: null,
      colorScheme: 'dark',
      fontLevel: 3,
    });

    expect(html).toContain('#141310');
    expect(html).toContain('#E6E2DC');
    expect(html).toContain('"fontLevel":3');
    expect(html).toContain('"fontSizePx":21');
  });
});
