import type { Book } from '@/domain/entities/book';
import type { Bookmark } from '@/domain/entities/bookmark';
import type { Highlight } from '@/domain/entities/highlight';
import type { ReaderPreferences } from '@/domain/entities/reader-preferences';
import type { ClockPort } from '@/domain/ports/clock';
import type { DocumentPickerPort, PickedDocument } from '@/domain/ports/document-picker';
import type { EpubMetadata, EpubMetadataParserPort } from '@/domain/ports/epub-metadata-parser';
import type { FileStoragePort } from '@/domain/ports/file-storage';
import type { IdGeneratorPort } from '@/domain/ports/id-generator';
import type { BookProgressUpdate, BookRepository } from '@/domain/repositories/book-repository';
import type { BookmarkRepository } from '@/domain/repositories/bookmark-repository';
import type {
  HighlightRepository,
  HighlightUpdatePatch,
} from '@/domain/repositories/highlight-repository';
import type { PreferencesRepository } from '@/domain/repositories/preferences-repository';

export class InMemoryBookRepository implements BookRepository {
  private readonly items = new Map<string, Book>();

  async findAllOrderedByRecent(): Promise<Book[]> {
    return Array.from(this.items.values()).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
  }

  async findById(id: string): Promise<Book | null> {
    return this.items.get(id) ?? null;
  }

  async save(book: Book): Promise<void> {
    this.items.set(book.id, { ...book });
  }

  async updateProgress(id: string, update: BookProgressUpdate): Promise<void> {
    const existing = this.items.get(id);
    if (!existing) {
      return;
    }
    this.items.set(id, {
      ...existing,
      progressPercent: update.progressPercent,
      currentCfi: update.currentCfi,
      currentChapterTitle: update.currentChapterTitle,
      currentPage: update.currentPage,
      totalPages: update.totalPages,
      lastOpenedAt: update.lastOpenedAt,
    });
  }

  async touchLastOpenedAt(id: string, timestamp: number): Promise<void> {
    const existing = this.items.get(id);
    if (!existing) {
      return;
    }
    this.items.set(id, { ...existing, lastOpenedAt: timestamp });
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }
}

export class InMemoryBookmarkRepository implements BookmarkRepository {
  private readonly items = new Map<string, Bookmark>();

  async findByBookId(bookId: string): Promise<Bookmark[]> {
    return Array.from(this.items.values())
      .filter((item) => item.bookId === bookId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  async findByBookIdAndCfi(bookId: string, cfi: string): Promise<Bookmark | null> {
    for (const item of this.items.values()) {
      if (item.bookId === bookId && item.cfi === cfi) {
        return item;
      }
    }
    return null;
  }

  async save(bookmark: Bookmark): Promise<void> {
    this.items.set(bookmark.id, { ...bookmark });
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }
}

export class InMemoryHighlightRepository implements HighlightRepository {
  private readonly items = new Map<string, Highlight>();

  async findByBookId(bookId: string): Promise<Highlight[]> {
    return Array.from(this.items.values())
      .filter((item) => item.bookId === bookId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  async save(highlight: Highlight): Promise<void> {
    this.items.set(highlight.id, { ...highlight });
  }

  async update(id: string, patch: HighlightUpdatePatch): Promise<void> {
    const existing = this.items.get(id);
    if (!existing) {
      return;
    }
    this.items.set(id, {
      ...existing,
      note: patch.note !== undefined ? patch.note : existing.note,
      color: patch.color !== undefined ? patch.color : existing.color,
    });
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }
}

export class InMemoryPreferencesRepository implements PreferencesRepository {
  private value: ReaderPreferences | null = null;

  async get(): Promise<ReaderPreferences | null> {
    return this.value ? { ...this.value } : null;
  }

  async save(preferences: ReaderPreferences): Promise<void> {
    this.value = { ...preferences };
  }
}

export class InMemoryFileStorage implements FileStoragePort {
  public readonly files = new Map<string, string>();
  public readonly deletedUris: string[] = [];

  async copyToBooksDirectory(sourceUri: string, targetFileName: string): Promise<string> {
    const targetUri = `file:///documents/lume-books/${targetFileName}`;
    this.files.set(targetUri, this.files.get(sourceUri) ?? 'ZmFrZS1lcHVi');
    return targetUri;
  }

  async writeBase64ToBooksDirectory(base64: string, targetFileName: string): Promise<string> {
    const targetUri = `file:///documents/lume-books/${targetFileName}`;
    this.files.set(targetUri, base64);
    return targetUri;
  }

  async writeBase64Cover(base64: string, targetFileName: string): Promise<string> {
    const targetUri = `file:///documents/lume-covers/${targetFileName}`;
    this.files.set(targetUri, base64);
    return targetUri;
  }

  async readAsBase64(fileUri: string): Promise<string> {
    const value = this.files.get(fileUri);
    if (value === undefined) {
      throw new Error(`File not found: ${fileUri}`);
    }
    return value;
  }

  async exists(fileUri: string): Promise<boolean> {
    return this.files.has(fileUri);
  }

  async delete(fileUri: string): Promise<void> {
    this.deletedUris.push(fileUri);
    this.files.delete(fileUri);
  }
}

export class FakeDocumentPicker implements DocumentPickerPort {
  constructor(private nextResult: PickedDocument | null) {}

  setNextResult(result: PickedDocument | null): void {
    this.nextResult = result;
  }

  async pickEpub(): Promise<PickedDocument | null> {
    return this.nextResult;
  }
}

export class FakeMetadataParser implements EpubMetadataParserPort {
  constructor(private readonly handler: (base64: string, fileName: string) => Promise<EpubMetadata>) {}

  parseFromBase64(base64: string, fileName: string): Promise<EpubMetadata> {
    return this.handler(base64, fileName);
  }
}

export class FixedClock implements ClockPort {
  constructor(private currentTime: number) {}

  now(): number {
    return this.currentTime;
  }

  advance(ms: number): void {
    this.currentTime += ms;
  }
}

export class SequenceIdGenerator implements IdGeneratorPort {
  private counter = 0;

  nextId(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}
