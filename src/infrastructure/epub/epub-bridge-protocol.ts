import type { Chapter } from '@/domain/entities/chapter';
import type { HighlightColor } from '@/domain/entities/highlight';
import type {
  FontFamilyPreference,
  FontLevel,
  LineSpacingLevel,
  MarginLevel,
  ReadingFlow,
  ResolvedColorScheme,
} from '@/domain/entities/reader-preferences';
import type { ReadingLocation } from '@/domain/entities/reading-location';
import type { BookSearchResult } from '@/domain/entities/search-result';

export interface ReaderAppearancePayload {
  readonly colorScheme: ResolvedColorScheme;
  readonly fontLevel: FontLevel;
  readonly fontFamily: FontFamilyPreference;
  readonly lineSpacing: LineSpacingLevel;
  readonly marginLevel: MarginLevel;
  readonly readingFlow: ReadingFlow;
}

export interface BridgeHighlightItem {
  readonly id: string;
  readonly cfiRange: string;
  readonly color: HighlightColor;
}

export type ReaderInboundEvent =
  | { readonly type: 'ready' }
  | { readonly type: 'bookLoaded'; readonly totalPages: number; readonly chapters: Chapter[] }
  | { readonly type: 'relocated'; readonly location: ReadingLocation }
  | { readonly type: 'tapCenter' }
  | { readonly type: 'tapLeft' }
  | { readonly type: 'tapRight' }
  | { readonly type: 'longPress' }
  | { readonly type: 'swipe'; readonly direction: 'next' | 'prev' }
  | { readonly type: 'textSelected'; readonly cfiRange: string; readonly text: string }
  | { readonly type: 'selectionCleared' }
  | { readonly type: 'highlightClicked'; readonly id: string }
  | {
      readonly type: 'searchResults';
      readonly query: string;
      readonly results: BookSearchResult[];
    }
  | { readonly type: 'error'; readonly message: string };

export type ReaderOutboundCommand =
  | { readonly type: 'nextPage' }
  | { readonly type: 'prevPage' }
  | { readonly type: 'goToHref'; readonly href: string }
  | { readonly type: 'goToCfi'; readonly cfi: string }
  | { readonly type: 'goToPercent'; readonly percent: number }
  | { readonly type: 'setFontLevel'; readonly fontLevel: FontLevel }
  | { readonly type: 'setColorScheme'; readonly colorScheme: ResolvedColorScheme }
  | { readonly type: 'applyAppearance'; readonly appearance: ReaderAppearancePayload }
  | { readonly type: 'syncHighlights'; readonly highlights: readonly BridgeHighlightItem[] }
  | { readonly type: 'searchBook'; readonly query: string }
  | { readonly type: 'clearSelection' };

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

function isSearchResult(value: unknown): value is BookSearchResult {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.cfi === 'string' &&
    (value.chapterHref === null || typeof value.chapterHref === 'string') &&
    typeof value.chapterTitle === 'string' &&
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
    case 'tapLeft':
      return { type: 'tapLeft' };
    case 'tapRight':
      return { type: 'tapRight' };
    case 'longPress':
      return { type: 'longPress' };
    case 'swipe':
      if (parsed.direction === 'next' || parsed.direction === 'prev') {
        return { type: 'swipe', direction: parsed.direction };
      }
      return null;
    case 'textSelected':
      if (typeof parsed.cfiRange === 'string' && typeof parsed.text === 'string') {
        return { type: 'textSelected', cfiRange: parsed.cfiRange, text: parsed.text };
      }
      return null;
    case 'selectionCleared':
      return { type: 'selectionCleared' };
    case 'highlightClicked':
      if (typeof parsed.id === 'string') {
        return { type: 'highlightClicked', id: parsed.id };
      }
      return null;
    case 'searchResults':
      if (
        typeof parsed.query === 'string' &&
        Array.isArray(parsed.results) &&
        parsed.results.every(isSearchResult)
      ) {
        return { type: 'searchResults', query: parsed.query, results: parsed.results };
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
