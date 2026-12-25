import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Book } from '@/domain/entities/book';
import type { Bookmark } from '@/domain/entities/bookmark';
import type { Chapter } from '@/domain/entities/chapter';
import {
  DEFAULT_READER_PREFERENCES,
  type FontLevel,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import type { ReadingLocation } from '@/domain/entities/reading-location';
import { useAppDependencies } from '@/infrastructure/di/container';
import type { ReaderInboundEvent } from '@/infrastructure/epub/epub-bridge-protocol';
import { useTheme } from '@/presentation/theme/theme-context';
import type { EpubWebViewHandle } from './epub-web-view';
import type { ReaderSheetTab } from './reader-bottom-sheet';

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
  const [location, setLocation] = useState<ReadingLocation | null>(null);
  const [fontLevel, setFontLevel] = useState<FontLevel>(DEFAULT_READER_PREFERENCES.fontLevel);
  const [sliderPercent, setSliderPercent] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const [chromeVisible, setChromeVisible] = useState(true);
  const [fontPanelOpen, setFontPanelOpen] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetTab, setSheetTab] = useState<ReaderSheetTab>('chapters');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [loadedBook, loadedBookmarks, loadedPrefs] = await Promise.all([
          deps.getBook.execute(bookId),
          deps.listBookmarks.execute(bookId),
          deps.getReaderPreferences.execute(),
        ]);
        const base64 = await deps.fileStorage.readAsBase64(loadedBook.fileUri);

        if (!active) {
          return;
        }
        setBook(loadedBook);
        setEpubBase64(base64);
        setBookmarks(loadedBookmarks);
        setFontLevel(loadedPrefs.fontLevel);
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

  // Keep WebView theme in sync when resolved colorScheme changes
  useEffect(() => {
    if (epubBase64) {
      webViewRef.current?.sendCommand({ type: 'setColorScheme', colorScheme });
    }
  }, [colorScheme, epubBase64, webViewRef]);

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
          break;
        case 'relocated':
          setLocation(event.location);
          if (!isScrubbing) {
            setSliderPercent(event.location.progressPercent);
          }
          scheduleSaveProgress(event.location);
          break;
        case 'tapCenter':
          setChromeVisible((prev) => !prev);
          setFontPanelOpen(false);
          break;
        case 'error':
          setError(event.message);
          break;
        case 'ready':
        case 'swipe':
          break;
      }
    },
    [isScrubbing, scheduleSaveProgress],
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

  const handleScrubComplete = useCallback((percent: number) => {
    setIsScrubbing(false);
    setSliderPercent(percent);
    webViewRef.current?.sendCommand({ type: 'goToPercent', percent });
  }, [webViewRef]);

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
    async (level: FontLevel) => {
      setFontLevel(level);
      webViewRef.current?.sendCommand({ type: 'setFontLevel', fontLevel: level });
      await deps.updateReaderPreferences.execute({ fontLevel: level });
    },
    [deps.updateReaderPreferences, webViewRef],
  );

  const handleThemeModeChange = useCallback(
    async (mode: ThemeMode) => {
      setThemeMode(mode);
      await deps.updateReaderPreferences.execute({ themeMode: mode });
    },
    [deps.updateReaderPreferences, setThemeMode],
  );

  const handleOpenSheet = useCallback(
    async (tab: ReaderSheetTab) => {
      setSheetTab(tab);
      setSheetVisible(true);
      if (tab === 'bookmarks') {
        const refreshed = await deps.listBookmarks.execute(bookId);
        setBookmarks(refreshed);
      }
    },
    [bookId, deps.listBookmarks],
  );

  const handleSelectChapter = useCallback((chapter: Chapter) => {
    webViewRef.current?.sendCommand({ type: 'goToHref', href: chapter.href });
    setSheetVisible(false);
  }, [webViewRef]);

  const handleSelectBookmark = useCallback((bookmark: Bookmark) => {
    webViewRef.current?.sendCommand({ type: 'goToCfi', cfi: bookmark.cfi });
    setSheetVisible(false);
  }, [webViewRef]);

  const handleDeleteBookmark = useCallback(
    async (bookmark: Bookmark) => {
      await deps.deleteBookmark.execute(bookmark.id);
      const updated = await deps.listBookmarks.execute(bookId);
      setBookmarks(updated);
    },
    [bookId, deps.deleteBookmark, deps.listBookmarks],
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
    location,
    fontLevel,
    themeMode,
    colorScheme,
    sliderPercent,
    chromeVisible,
    fontPanelOpen,
    sheetVisible,
    sheetTab,
    isCurrentPageBookmarked,
    setFontPanelOpen,
    setSheetVisible,
    setSheetTab,
    handleWebViewEvent,
    handleNextPage,
    handlePrevPage,
    handleScrubChange,
    handleScrubComplete,
    handleToggleBookmark,
    handleFontLevelChange,
    handleThemeModeChange,
    handleOpenSheet,
    handleSelectChapter,
    handleSelectBookmark,
    handleDeleteBookmark,
  };
}
