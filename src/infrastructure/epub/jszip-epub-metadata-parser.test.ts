import JSZip from 'jszip';
import { InvalidEpubError } from '@/domain/errors/domain-errors';
import { SAMPLE_BOOK_FILE_NAME, SAMPLE_EPUB_BASE64 } from './sample-book-data';
import { JsZipEpubMetadataParser } from './jszip-epub-metadata-parser';

describe('JsZipEpubMetadataParser', () => {
  const parser = new JsZipEpubMetadataParser();

  it('extracts title and author from the bundled sample EPUB 3', async () => {
    const metadata = await parser.parseFromBase64(SAMPLE_EPUB_BASE64, SAMPLE_BOOK_FILE_NAME);
    expect(metadata).toMatchObject({
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
      cover: null,
    });
  });

  it('extracts EPUB 3 cover-image when declared in OPF manifest', async () => {
    const zip = new JSZip();
    zip.file(
      'META-INF/container.xml',
      '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>',
    );
    zip.file(
      'OEBPS/content.opf',
      `<?xml version="1.0"?>
       <package>
         <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
           <dc:title>Com Capa</dc:title>
           <dc:creator>Autora</dc:creator>
         </metadata>
         <manifest>
           <item id="cover-img" href="images/cover.png" media-type="image/png" properties="cover-image"/>
         </manifest>
       </package>`,
    );
    zip.file('OEBPS/images/cover.png', 'FAKEPNGDATA');
    const base64 = await zip.generateAsync({ type: 'base64' });

    const metadata = await parser.parseFromBase64(base64, 'com-capa.epub');
    expect(metadata.title).toBe('Com Capa');
    expect(metadata.cover?.extension).toBe('png');
    expect(metadata.cover?.base64.length).toBeGreaterThan(0);
  });

  it('extracts EPUB 2 cover via meta tag', async () => {
    const zip = new JSZip();
    zip.file(
      'META-INF/container.xml',
      '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>',
    );
    zip.file(
      'content.opf',
      `<?xml version="1.0"?>
       <package>
         <metadata><meta name="cover" content="c1"/></metadata>
         <manifest><item id="c1" href="cover.jpg" media-type="image/jpeg"/></manifest>
       </package>`,
    );
    zip.file('cover.jpg', 'FAKEJPGDATA');
    const base64 = await zip.generateAsync({ type: 'base64' });

    const metadata = await parser.parseFromBase64(base64, 'contos_de_inverno.epub');
    expect(metadata.title).toBe('contos de inverno');
    expect(metadata.author).toBe('Autor desconhecido');
    expect(metadata.cover?.extension).toBe('jpg');
  });

  it('throws InvalidEpubError for invalid base64 or missing container.xml', async () => {
    await expect(parser.parseFromBase64('not-a-valid-zip', 'bad.epub')).rejects.toThrow(
      InvalidEpubError,
    );

    const zipWithoutContainer = new JSZip();
    zipWithoutContainer.file('hello.txt', 'world');
    const base64 = await zipWithoutContainer.generateAsync({ type: 'base64' });
    await expect(parser.parseFromBase64(base64, 'empty.epub')).rejects.toThrow(InvalidEpubError);
  });
});
