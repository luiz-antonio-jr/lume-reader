import JSZip from 'jszip';
import { normalizeBookTitleFromFileName } from '@/domain/entities/book';
import { InvalidEpubError } from '@/domain/errors/domain-errors';
import type {
  EpubCover,
  EpubMetadata,
  EpubMetadataParserPort,
} from '@/domain/ports/epub-metadata-parser';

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

function getAttribute(tag: string, name: string): string | null {
  const regex = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i');
  const match = regex.exec(tag);
  return match?.[1] ?? null;
}

function resolveRelativePath(opfPath: string, href: string): string {
  const cleanHref = decodeURIComponent(href.split('#')[0] ?? href).replace(/^\/+/, '');
  const lastSlash = opfPath.lastIndexOf('/');
  const baseDir = lastSlash >= 0 ? opfPath.slice(0, lastSlash + 1) : '';
  const combined = `${baseDir}${cleanHref}`;
  const parts = combined.split('/');
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') {
      continue;
    }
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return resolved.join('/');
}

function extensionFromMediaTypeOrHref(mediaType: string | null, href: string): string {
  const mime = mediaType?.toLowerCase() ?? '';
  if (mime.includes('png') || /\.png$/i.test(href)) {
    return 'png';
  }
  if (mime.includes('webp') || /\.webp$/i.test(href)) {
    return 'webp';
  }
  return 'jpg';
}

async function extractCover(
  zip: JSZip,
  opfXml: string,
  opfPath: string,
): Promise<EpubCover | null> {
  const itemMatches = opfXml.match(/<item\b[^>]*>/gi) ?? [];

  // EPUB 3: properties="cover-image"
  let coverHref: string | null = null;
  let coverMediaType: string | null = null;

  for (const tag of itemMatches) {
    const props = getAttribute(tag, 'properties');
    if (props && /\bcover-image\b/i.test(props)) {
      coverHref = getAttribute(tag, 'href');
      coverMediaType = getAttribute(tag, 'media-type');
      break;
    }
  }

  // EPUB 2: <meta name="cover" content="cover-id" />
  if (!coverHref) {
    const metaMatches = opfXml.match(/<meta\b[^>]*>/gi) ?? [];
    let coverId: string | null = null;
    for (const tag of metaMatches) {
      if (getAttribute(tag, 'name')?.toLowerCase() === 'cover') {
        coverId = getAttribute(tag, 'content');
        break;
      }
    }
    if (coverId) {
      for (const tag of itemMatches) {
        if (getAttribute(tag, 'id') === coverId) {
          coverHref = getAttribute(tag, 'href');
          coverMediaType = getAttribute(tag, 'media-type');
          break;
        }
      }
    }
  }

  if (!coverHref) {
    return null;
  }

  const resolvedPath = resolveRelativePath(opfPath, coverHref);
  const coverFile = zip.file(resolvedPath);
  if (!coverFile) {
    return null;
  }

  const base64 = await coverFile.async('base64');
  if (!base64 || base64.length === 0) {
    return null;
  }

  return {
    base64,
    extension: extensionFromMediaTypeOrHref(coverMediaType, coverHref),
  };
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
    const cover = await extractCover(zip, opfXml, opfPath).catch(() => null);

    return {
      title: rawTitle ?? normalizeBookTitleFromFileName(fileName),
      author: rawAuthor ?? FALLBACK_AUTHOR,
      cover,
    };
  }
}
