import { createContext, useContext, type PropsWithChildren } from 'react';
import { CreateHighlightUseCase } from '@/application/use-cases/create-highlight';
import { DeleteBookmarkUseCase } from '@/application/use-cases/delete-bookmark';
import { DeleteHighlightUseCase } from '@/application/use-cases/delete-highlight';
import { GetBookUseCase } from '@/application/use-cases/get-book';
import { GetReaderPreferencesUseCase } from '@/application/use-cases/get-reader-preferences';
import { ImportBookUseCase } from '@/application/use-cases/import-book';
import { ListBookmarksUseCase } from '@/application/use-cases/list-bookmarks';
import { ListHighlightsUseCase } from '@/application/use-cases/list-highlights';
import { ListRecentBooksUseCase } from '@/application/use-cases/list-recent-books';
import { OpenSampleBookUseCase } from '@/application/use-cases/open-sample-book';
import { RemoveBookUseCase } from '@/application/use-cases/remove-book';
import { SaveReadingProgressUseCase } from '@/application/use-cases/save-reading-progress';
import { ToggleBookmarkUseCase } from '@/application/use-cases/toggle-bookmark';
import { UpdateHighlightUseCase } from '@/application/use-cases/update-highlight';
import { UpdateReaderPreferencesUseCase } from '@/application/use-cases/update-reader-preferences';
import type { FileStoragePort } from '@/domain/ports/file-storage';
import { SqliteBookRepository } from '../database/sqlite-book-repository';
import { SqliteBookmarkRepository } from '../database/sqlite-bookmark-repository';
import type { SqlDatabaseLike } from '../database/sqlite-client';
import { SqliteHighlightRepository } from '../database/sqlite-highlight-repository';
import { SqlitePreferencesRepository } from '../database/sqlite-preferences-repository';
import { JsZipEpubMetadataParser } from '../epub/jszip-epub-metadata-parser';
import { SAMPLE_BOOK_FILE_NAME, SAMPLE_BOOK_ID, SAMPLE_EPUB_BASE64 } from '../epub/sample-book-data';
import { ExpoDocumentPickerAdapter } from '../picker/expo-document-picker-adapter';
import { ExpoFileStorage } from '../storage/expo-file-storage';
import { RandomIdGenerator } from '../system/random-id-generator';
import { SystemClock } from '../system/system-clock';

export interface AppDependencies {
  readonly fileStorage: FileStoragePort;
  readonly importBook: ImportBookUseCase;
  readonly openSampleBook: OpenSampleBookUseCase;
  readonly listRecentBooks: ListRecentBooksUseCase;
  readonly getBook: GetBookUseCase;
  readonly removeBook: RemoveBookUseCase;
  readonly saveReadingProgress: SaveReadingProgressUseCase;
  readonly toggleBookmark: ToggleBookmarkUseCase;
  readonly listBookmarks: ListBookmarksUseCase;
  readonly deleteBookmark: DeleteBookmarkUseCase;
  readonly createHighlight: CreateHighlightUseCase;
  readonly listHighlights: ListHighlightsUseCase;
  readonly updateHighlight: UpdateHighlightUseCase;
  readonly deleteHighlight: DeleteHighlightUseCase;
  readonly getReaderPreferences: GetReaderPreferencesUseCase;
  readonly updateReaderPreferences: UpdateReaderPreferencesUseCase;
}

export function createAppDependencies(db: SqlDatabaseLike): AppDependencies {
  const bookRepository = new SqliteBookRepository(db);
  const bookmarkRepository = new SqliteBookmarkRepository(db);
  const highlightRepository = new SqliteHighlightRepository(db);
  const preferencesRepository = new SqlitePreferencesRepository(db);
  const fileStorage = new ExpoFileStorage();
  const documentPicker = new ExpoDocumentPickerAdapter();
  const metadataParser = new JsZipEpubMetadataParser();
  const idGenerator = new RandomIdGenerator();
  const clock = new SystemClock();

  return {
    fileStorage,
    importBook: new ImportBookUseCase({
      bookRepository,
      fileStorage,
      documentPicker,
      metadataParser,
      idGenerator,
      clock,
    }),
    openSampleBook: new OpenSampleBookUseCase({
      bookRepository,
      fileStorage,
      metadataParser,
      clock,
      sampleBookId: SAMPLE_BOOK_ID,
      sampleFileName: SAMPLE_BOOK_FILE_NAME,
      sampleBase64: SAMPLE_EPUB_BASE64,
    }),
    listRecentBooks: new ListRecentBooksUseCase(bookRepository),
    getBook: new GetBookUseCase(bookRepository),
    removeBook: new RemoveBookUseCase(bookRepository, fileStorage),
    saveReadingProgress: new SaveReadingProgressUseCase(bookRepository, clock),
    toggleBookmark: new ToggleBookmarkUseCase(bookmarkRepository, idGenerator, clock),
    listBookmarks: new ListBookmarksUseCase(bookmarkRepository),
    deleteBookmark: new DeleteBookmarkUseCase(bookmarkRepository),
    createHighlight: new CreateHighlightUseCase(highlightRepository, idGenerator, clock),
    listHighlights: new ListHighlightsUseCase(highlightRepository),
    updateHighlight: new UpdateHighlightUseCase(highlightRepository),
    deleteHighlight: new DeleteHighlightUseCase(highlightRepository),
    getReaderPreferences: new GetReaderPreferencesUseCase(preferencesRepository),
    updateReaderPreferences: new UpdateReaderPreferencesUseCase(preferencesRepository),
  };
}

const AppDependenciesContext = createContext<AppDependencies | null>(null);

export function AppDependenciesProvider({
  dependencies,
  children,
}: PropsWithChildren<{ dependencies: AppDependencies }>) {
  return (
    <AppDependenciesContext.Provider value={dependencies}>
      {children}
    </AppDependenciesContext.Provider>
  );
}

export function useAppDependencies(): AppDependencies {
  const deps = useContext(AppDependenciesContext);
  if (!deps) {
    throw new Error('useAppDependencies must be used inside AppDependenciesProvider');
  }
  return deps;
}
