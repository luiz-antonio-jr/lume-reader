import JSZip from 'jszip';
import { InvalidEpubError } from '@/domain/errors/domain-errors';
import { SAMPLE_BOOK_FILE_NAME, SAMPLE_EPUB_BASE64 } from './sample-book-data';
import { JsZipEpubMetadataParser } from './jszip-epub-metadata-parser';

describe('JsZipEpubMetadataParser', () => {
  const parser = new JsZipEpubMetadataParser();

  it('extracts title and author from the bundled sample EPUB 3', async () => {
    const metadata = await parser.parseFromBase64(SAMPLE_EPUB_BASE64, SAMPLE_BOOK_FILE_NAME);
    expect(metadata).toEqual({
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
    });
  });

  it('falls back to normalized file name and "Autor desconhecido" when OPF metadata is missing', async () => {
    const zip = new JSZip();
    zip.file(
      'META-INF/container.xml',
      '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>',
    );
    zip.file(
      'content.opf',
      '<?xml version="1.0"?><package><metadata></metadata></package>',
    );
    const base64 = await zip.generateAsync({ type: 'base64' });

    const metadata = await parser.parseFromBase64(base64, 'contos_de_inverno.epub');
    expect(metadata).toEqual({
      title: 'contos de inverno',
      author: 'Autor desconhecido',
    });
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
