import type { Chapter } from '@/domain/entities/chapter';
import type { FontLevel, ResolvedColorScheme } from '@/domain/entities/reader-preferences';
import type { ReadingLocation } from '@/domain/entities/reading-location';

export type ReaderInboundEvent =
  | { readonly type: 'ready' }
  | { readonly type: 'bookLoaded'; readonly totalPages: number; readonly chapters: Chapter[] }
  | { readonly type: 'relocated'; readonly location: ReadingLocation }
  | { readonly type: 'tapCenter' }
  | { readonly type: 'swipe'; readonly direction: 'next' | 'prev' }
  | { readonly type: 'error'; readonly message: string };

export type ReaderOutboundCommand =
  | { readonly type: 'nextPage' }
  | { readonly type: 'prevPage' }
  | { readonly type: 'goToHref'; readonly href: string }
  | { readonly type: 'goToCfi'; readonly cfi: string }
  | { readonly type: 'goToPercent'; readonly percent: number }
  | { readonly type: 'setFontLevel'; readonly fontLevel: FontLevel }
  | { readonly type: 'setColorScheme'; readonly colorScheme: ResolvedColorScheme };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isChapter(value: unknown): value is Chapter {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.href === 'string' &&
    typeof value.level === 'number'
  );
}

function isReadingLocation(value: unknown): value is ReadingLocation {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.cfi === 'string' &&
    typeof value.progressPercent === 'number' &&
    typeof value.currentPage === 'number' &&
    typeof value.totalPages === 'number' &&
    (value.chapterHref === null || typeof value.chapterHref === 'string') &&
    (value.chapterTitle === null || typeof value.chapterTitle === 'string') &&
    typeof value.excerpt === 'string'
  );
}

export function parseReaderInboundEvent(rawData: string): ReaderInboundEvent | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || typeof parsed.type !== 'string') {
    return null;
  }

  switch (parsed.type) {
    case 'ready':
      return { type: 'ready' };
    case 'tapCenter':
      return { type: 'tapCenter' };
    case 'swipe':
      if (parsed.direction === 'next' || parsed.direction === 'prev') {
        return { type: 'swipe', direction: parsed.direction };
      }
      return null;
    case 'error':
      if (typeof parsed.message === 'string') {
        return { type: 'error', message: parsed.message };
      }
      return null;
    case 'bookLoaded':
      if (
        typeof parsed.totalPages === 'number' &&
        Array.isArray(parsed.chapters) &&
        parsed.chapters.every(isChapter)
      ) {
        return {
          type: 'bookLoaded',
          totalPages: parsed.totalPages,
          chapters: parsed.chapters,
        };
      }
      return null;
    case 'relocated':
      if (isReadingLocation(parsed.location)) {
        return { type: 'relocated', location: parsed.location };
      }
      return null;
    default:
      return null;
  }
}

export function serializeReaderCommand(command: ReaderOutboundCommand): string {
  const payload = JSON.stringify(command);
  return `window.__lumeReader && window.__lumeReader.handleCommand(${payload}); true;`;
}
