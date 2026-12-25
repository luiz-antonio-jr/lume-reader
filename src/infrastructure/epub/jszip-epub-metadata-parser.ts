import JSZip from 'jszip';
import { normalizeBookTitleFromFileName } from '@/domain/entities/book';
import { InvalidEpubError } from '@/domain/errors/domain-errors';
import type { EpubMetadata, EpubMetadataParserPort } from '@/domain/ports/epub-metadata-parser';

const FALLBACK_AUTHOR = 'Autor desconhecido';

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    );
}

function extractFirstTagText(xml: string, tagName: string): string | null {
  const escaped = tagName.replace(/:/g, '\\:');
  const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = regex.exec(xml);
  if (!match || !match[1]) {
    return null;
  }
  const stripped = match[1].replace(/<[^>]+>/g, '').trim();
  const decoded = decodeXmlEntities(stripped).trim();
  return decoded.length > 0 ? decoded : null;
}

function extractOpfPath(containerXml: string): string | null {
  const match = /full-path\s*=\s*["']([^"']+)["']/i.exec(containerXml);
  return match?.[1] ?? null;
}

export class JsZipEpubMetadataParser implements EpubMetadataParserPort {
  async parseFromBase64(base64: string, fileName: string): Promise<EpubMetadata> {
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(base64, { base64: true });
    } catch {
      throw new InvalidEpubError('Não foi possível abrir o arquivo EPUB. Ele pode estar corrompido.');
    }

    const containerFile = zip.file('META-INF/container.xml');
    if (!containerFile) {
      throw new InvalidEpubError('Arquivo EPUB inválido: META-INF/container.xml ausente.');
    }

    const containerXml = await containerFile.async('text');
    const opfPath = extractOpfPath(containerXml);
    if (!opfPath) {
      throw new InvalidEpubError('Arquivo EPUB inválido: caminho do pacote OPF ausente.');
    }

    const opfFile = zip.file(opfPath);
    if (!opfFile) {
      throw new InvalidEpubError('Arquivo EPUB inválido: arquivo content.opf ausente.');
    }

    const opfXml = await opfFile.async('text');
    const rawTitle = extractFirstTagText(opfXml, 'dc:title');
    const rawAuthor = extractFirstTagText(opfXml, 'dc:creator');

    return {
      title: rawTitle ?? normalizeBookTitleFromFileName(fileName),
      author: rawAuthor ?? FALLBACK_AUTHOR,
    };
  }
}
