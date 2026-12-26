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
import {
  FakeDocumentPicker,
  FakeMetadataParser,
  FixedClock,
  InMemoryBookRepository,
  InMemoryBookmarkRepository,
  InMemoryFileStorage,
  InMemoryHighlightRepository,
  InMemoryPreferencesRepository,
  SequenceIdGenerator,
} from '@/application/__test-helpers__/in-memory-adapters';
import type { AppDependencies } from '@/infrastructure/di/container';

export function createTestDependencies() {
  const bookRepository = new InMemoryBookRepository();
  const bookmarkRepository = new InMemoryBookmarkRepository();
  const highlightRepository = new InMemoryHighlightRepository();
  const preferencesRepository = new InMemoryPreferencesRepository();
  const fileStorage = new InMemoryFileStorage();
  const documentPicker = new FakeDocumentPicker(null);
  const metadataParser = new FakeMetadataParser(async () => ({
    title: 'A Casa das Marés',
    author: 'Clara Vasconcelos',
    cover: null,
  }));
  const idGenerator = new SequenceIdGenerator();
  const clock = new FixedClock(1_700_000_000_000);

  const dependencies: AppDependencies = {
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
      sampleBookId: 'sample-a-casa-das-mares',
      sampleFileName: 'a-casa-das-mares.epub',
      sampleBase64: 'U0FNUExF',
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

  return {
    dependencies,
    bookRepository,
    bookmarkRepository,
    highlightRepository,
    preferencesRepository,
    fileStorage,
    documentPicker,
    metadataParser,
    clock,
  };
}
