import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Book } from '@/domain/entities/book';
import type { Bookmark } from '@/domain/entities/bookmark';
import type { Chapter } from '@/domain/entities/chapter';
import type { Highlight, HighlightColor } from '@/domain/entities/highlight';
import {
  DEFAULT_READER_PREFERENCES,
  clampBrightness,
  type FontFamilyPreference,
  type FontLevel,
  type LineSpacingLevel,
  type MarginLevel,
  type ReaderPreferences,
  type ReadingFlow,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import type { ReadingLocation } from '@/domain/entities/reading-location';
import type { BookSearchResult } from '@/domain/entities/search-result';
import { useAppDependencies } from '@/infrastructure/di/container';
import type { ReaderInboundEvent } from '@/infrastructure/epub/epub-bridge-protocol';
import { useTheme } from '@/presentation/theme/theme-context';
import type { EpubWebViewHandle } from './epub-web-view';
import type { ReaderSheetTab } from './reader-bottom-sheet';

export interface PendingSelection {
  readonly cfiRange: string;
  readonly text: string;
}

export function useReaderScreen(bookId: string, webViewRef: RefObject<EpubWebViewHandle | null>) {
  const deps = useAppDependencies();
  const { colorScheme, themeMode, setThemeMode } = useTheme();
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [book, setBook] = useState<Book | null>(null);
  const [epubBase64, setEpubBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [location, setLocation] = useState<ReadingLocation | null>(null);
  const [preferences, setPreferences] = useState<ReaderPreferences>(DEFAULT_READER_PREFERENCES);
  const [sliderPercent, setSliderPercent] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const [chromeVisible, setChromeVisible] = useState(true);
  const [fontPanelOpen, setFontPanelOpen] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetTab, setSheetTab] = useState<ReaderSheetTab>('chapters');

  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BookSearchResult[]>([]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [loadedBook, loadedBookmarks, loadedHighlights, loadedPrefs] = await Promise.all([
          deps.getBook.execute(bookId),
          deps.listBookmarks.execute(bookId),
          deps.listHighlights.execute(bookId),
          deps.getReaderPreferences.execute(),
        ]);
        const base64 = await deps.fileStorage.readAsBase64(loadedBook.fileUri);

        if (!active) {
          return;
        }
        setBook(loadedBook);
        setEpubBase64(base64);
        setBookmarks(loadedBookmarks);
        setHighlights(loadedHighlights);
        setPreferences(loadedPrefs);
        setSliderPercent(loadedBook.progressPercent);
        setLocation(
          loadedBook.currentCfi
            ? {
                cfi: loadedBook.currentCfi,
                progressPercent: loadedBook.progressPercent,
                currentPage: Math.max(1, loadedBook.currentPage),
                totalPages: Math.max(1, loadedBook.totalPages),
                chapterHref: null,
                chapterTitle: loadedBook.currentChapterTitle,
                excerpt: loadedBook.currentChapterTitle ?? loadedBook.title,
              }
            : null,
        );
      } catch (err) {
        if (!active) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Não foi possível carregar este livro.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
      }
    };
  }, [bookId, deps]);

  const sendAppearance = useCallback(
    (nextPrefs: ReaderPreferences, nextColorScheme = colorScheme) => {
      webViewRef.current?.sendCommand({
        type: 'applyAppearance',
        appearance: {
          colorScheme: nextColorScheme,
          fontLevel: nextPrefs.fontLevel,
          fontFamily: nextPrefs.fontFamily,
          lineSpacing: nextPrefs.lineSpacing,
          marginLevel: nextPrefs.marginLevel,
          readingFlow: nextPrefs.readingFlow,
        },
      });
    },
    [colorScheme, webViewRef],
  );

  // Sync theme changes live into WebView
  useEffect(() => {
    if (epubBase64) {
      webViewRef.current?.sendCommand({ type: 'setColorScheme', colorScheme });
    }
  }, [colorScheme, epubBase64, webViewRef]);

  // Sync highlights into WebView whenever list changes
  useEffect(() => {
    if (epubBase64) {
      webViewRef.current?.sendCommand({
        type: 'syncHighlights',
        highlights: highlights.map((h) => ({
          id: h.id,
          cfiRange: h.cfiRange,
          color: h.color,
        })),
      });
    }
  }, [epubBase64, highlights, webViewRef]);

  const scheduleSaveProgress = useCallback(
    (nextLocation: ReadingLocation) => {
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
      }
      progressTimerRef.current = setTimeout(() => {
        void deps.saveReadingProgress.execute({
          bookId,
          progressPercent: nextLocation.progressPercent,
          currentCfi: nextLocation.cfi,
          currentChapterTitle: nextLocation.chapterTitle,
          currentPage: nextLocation.currentPage,
          totalPages: nextLocation.totalPages,
        });
      }, 250);
    },
    [bookId, deps.saveReadingProgress],
  );

  const handleWebViewEvent = useCallback(
    (event: ReaderInboundEvent) => {
      switch (event.type) {
        case 'bookLoaded':
          setChapters(event.chapters);
          setLocation((prev) =>
            prev ? { ...prev, totalPages: Math.max(1, event.totalPages) } : prev,
          );
          webViewRef.current?.sendCommand({
            type: 'syncHighlights',
            highlights: highlights.map((h) => ({
              id: h.id,
              cfiRange: h.cfiRange,
              color: h.color,
            })),
          });
          break;
        case 'relocated':
          setLocation(event.location);
          if (!isScrubbing) {
            setSliderPercent(event.location.progressPercent);
          }
          scheduleSaveProgress(event.location);
          break;
        case 'tapCenter':
          setPendingSelection(null);
          setChromeVisible((prev) => !prev);
          setFontPanelOpen(false);
          break;
        case 'longPress':
          setChromeVisible(true);
          setFontPanelOpen(false);
          break;
        case 'tapLeft':
        case 'tapRight':
          if (pendingSelection) {
            setPendingSelection(null);
            webViewRef.current?.sendCommand({ type: 'clearSelection' });
            setChromeVisible(false);
            setFontPanelOpen(false);
            break;
          }
          if (chromeVisible) {
            setChromeVisible(false);
            setFontPanelOpen(false);
            break;
          }
          if (preferences.readingFlow === 'paginated') {
            webViewRef.current?.sendCommand({
              type: event.type === 'tapLeft' ? 'prevPage' : 'nextPage',
            });
          } else {
            setChromeVisible(true);
          }
          break;
        case 'textSelected':
          setChromeVisible(true);
          setFontPanelOpen(false);
          setPendingSelection({ cfiRange: event.cfiRange, text: event.text });
          break;
        case 'selectionCleared':
          setPendingSelection(null);
          break;
        case 'highlightClicked':
          setSheetTab('highlights');
          setSheetVisible(true);
          break;
        case 'searchResults':
          setSearching(false);
          setSearchResults(event.results);
          break;
        case 'error':
          setError(event.message);
          break;
        case 'ready':
        case 'swipe':
          break;
      }
    },
    [
      chromeVisible,
      highlights,
      isScrubbing,
      pendingSelection,
      preferences.readingFlow,
      scheduleSaveProgress,
      webViewRef,
    ],
  );

  const updatePreference = useCallback(
    async (patch: Partial<ReaderPreferences>) => {
      const next: ReaderPreferences = {
        ...preferences,
        ...patch,
        brightness:
          patch.brightness !== undefined ? clampBrightness(patch.brightness) : preferences.brightness,
      };
      setPreferences(next);
      sendAppearance(next);
      await deps.updateReaderPreferences.execute(patch);
    },
    [deps.updateReaderPreferences, preferences, sendAppearance],
  );

  const handleNextPage = useCallback(() => {
    webViewRef.current?.sendCommand({ type: 'nextPage' });
  }, [webViewRef]);

  const handlePrevPage = useCallback(() => {
    webViewRef.current?.sendCommand({ type: 'prevPage' });
  }, [webViewRef]);

  const handleScrubChange = useCallback((percent: number) => {
    setIsScrubbing(true);
    setSliderPercent(percent);
  }, []);

  const handleScrubComplete = useCallback(
    (percent: number) => {
      setIsScrubbing(false);
      setSliderPercent(percent);
      webViewRef.current?.sendCommand({ type: 'goToPercent', percent });
    },
    [webViewRef],
  );

  const handleToggleBookmark = useCallback(async () => {
    if (!location) {
      return;
    }
    await deps.toggleBookmark.execute({
      bookId,
      cfi: location.cfi,
      pageNumber: location.currentPage,
      chapterTitle: location.chapterTitle ?? 'Capítulo atual',
      excerpt: location.excerpt || book?.title || 'Trecho salvo',
    });
    const updated = await deps.listBookmarks.execute(bookId);
    setBookmarks(updated);
  }, [book?.title, bookId, deps.listBookmarks, deps.toggleBookmark, location]);

  const handleFontLevelChange = useCallback(
    (fontLevel: FontLevel) => updatePreference({ fontLevel }),
    [updatePreference],
  );

  const handleFontFamilyChange = useCallback(
    (fontFamily: FontFamilyPreference) => updatePreference({ fontFamily }),
    [updatePreference],
  );

  const handleLineSpacingChange = useCallback(
    (lineSpacing: LineSpacingLevel) => updatePreference({ lineSpacing }),
    [updatePreference],
  );

  const handleMarginLevelChange = useCallback(
    (marginLevel: MarginLevel) => updatePreference({ marginLevel }),
    [updatePreference],
  );

  const handleReadingFlowChange = useCallback(
    (readingFlow: ReadingFlow) => updatePreference({ readingFlow }),
    [updatePreference],
  );

  const handleBrightnessChange = useCallback(
    (brightness: number) => updatePreference({ brightness }),
    [updatePreference],
  );

  const handleThemeModeChange = useCallback(
    async (mode: ThemeMode) => {
      setThemeMode(mode);
      setPreferences((prev) => ({ ...prev, themeMode: mode }));
      await deps.updateReaderPreferences.execute({ themeMode: mode });
    },
    [deps.updateReaderPreferences, setThemeMode],
  );

  const handleSaveHighlight = useCallback(
    async (color: HighlightColor, note: string | null) => {
      if (!pendingSelection) {
        return;
      }
      await deps.createHighlight.execute({
        bookId,
        cfiRange: pendingSelection.cfiRange,
        text: pendingSelection.text,
        note,
        color,
        chapterTitle: location?.chapterTitle ?? 'Capítulo atual',
        pageNumber: location?.currentPage ?? 1,
      });
      const updated = await deps.listHighlights.execute(bookId);
      setHighlights(updated);
      setPendingSelection(null);
      setChromeVisible(true);
      setFontPanelOpen(false);
      webViewRef.current?.sendCommand({ type: 'clearSelection' });
    },
    [bookId, deps.createHighlight, deps.listHighlights, location, pendingSelection, webViewRef],
  );

  const handleCancelSelection = useCallback(() => {
    setPendingSelection(null);
    webViewRef.current?.sendCommand({ type: 'clearSelection' });
  }, [webViewRef]);

  const handleOpenSheet = useCallback(
    async (tab: ReaderSheetTab) => {
      setSheetTab(tab);
      setSheetVisible(true);
      if (tab === 'bookmarks') {
        setBookmarks(await deps.listBookmarks.execute(bookId));
      } else if (tab === 'highlights') {
        setHighlights(await deps.listHighlights.execute(bookId));
      }
    },
    [bookId, deps.listBookmarks, deps.listHighlights],
  );

  const handleSelectChapter = useCallback(
    (chapter: Chapter) => {
      webViewRef.current?.sendCommand({ type: 'goToHref', href: chapter.href });
      setSheetVisible(false);
    },
    [webViewRef],
  );

  const handleSelectBookmark = useCallback(
    (bookmark: Bookmark) => {
      webViewRef.current?.sendCommand({ type: 'goToCfi', cfi: bookmark.cfi });
      setSheetVisible(false);
    },
    [webViewRef],
  );

  const handleDeleteBookmark = useCallback(
    async (bookmark: Bookmark) => {
      await deps.deleteBookmark.execute(bookmark.id);
      setBookmarks(await deps.listBookmarks.execute(bookId));
    },
    [bookId, deps.deleteBookmark, deps.listBookmarks],
  );

  const handleSelectHighlight = useCallback(
    (highlight: Highlight) => {
      webViewRef.current?.sendCommand({ type: 'goToCfi', cfi: highlight.cfiRange });
      setSheetVisible(false);
    },
    [webViewRef],
  );

  const handleDeleteHighlight = useCallback(
    async (highlight: Highlight) => {
      await deps.deleteHighlight.execute(highlight.id);
      setHighlights(await deps.listHighlights.execute(bookId));
    },
    [bookId, deps.deleteHighlight, deps.listHighlights],
  );

  const handleSubmitSearch = useCallback(() => {
    const clean = searchQuery.trim();
    if (clean.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    webViewRef.current?.sendCommand({ type: 'searchBook', query: clean });
  }, [searchQuery, webViewRef]);

  const handleSelectSearchResult = useCallback(
    (result: BookSearchResult) => {
      webViewRef.current?.sendCommand({ type: 'goToCfi', cfi: result.cfi });
      setSearchVisible(false);
    },
    [webViewRef],
  );

  const isCurrentPageBookmarked =
    location !== null && bookmarks.some((item) => item.cfi === location.cfi);

  return {
    book,
    epubBase64,
    loading,
    error,
    chapters,
    bookmarks,
    highlights,
    location,
    preferences,
    themeMode,
    colorScheme,
    sliderPercent,
    chromeVisible,
    fontPanelOpen,
    sheetVisible,
    sheetTab,
    pendingSelection,
    searchVisible,
    searchQuery,
    searching,
    searchResults,
    isCurrentPageBookmarked,
    setFontPanelOpen,
    setSheetVisible,
    setSearchVisible,
    setSearchQuery,
    handleWebViewEvent,
    handleNextPage,
    handlePrevPage,
    handleScrubChange,
    handleScrubComplete,
    handleToggleBookmark,
    handleFontLevelChange,
    handleThemeModeChange,
    handleFontFamilyChange,
    handleLineSpacingChange,
    handleMarginLevelChange,
    handleReadingFlowChange,
    handleBrightnessChange,
    handleSaveHighlight,
    handleCancelSelection,
    handleOpenSheet,
    handleSelectChapter,
    handleSelectBookmark,
    handleDeleteBookmark,
    handleSelectHighlight,
    handleDeleteHighlight,
    handleSubmitSearch,
    handleSelectSearchResult,
  };
}
