import type { Book } from '@/domain/entities/book';
import type { ClockPort } from '@/domain/ports/clock';
import type { EpubMetadataParserPort } from '@/domain/ports/epub-metadata-parser';
import type { FileStoragePort } from '@/domain/ports/file-storage';
import type { BookRepository } from '@/domain/repositories/book-repository';

export interface OpenSampleBookDependencies {
  readonly bookRepository: BookRepository;
  readonly fileStorage: FileStoragePort;
  readonly metadataParser: EpubMetadataParserPort;
  readonly clock: ClockPort;
  readonly sampleBookId: string;
  readonly sampleFileName: string;
  readonly sampleBase64: string;
}

export class OpenSampleBookUseCase {
  constructor(private readonly deps: OpenSampleBookDependencies) {}

  async execute(): Promise<Book> {
    const now = this.deps.clock.now();
    const existing = await this.deps.bookRepository.findById(this.deps.sampleBookId);

    if (existing) {
      const fileExists = await this.deps.fileStorage.exists(existing.fileUri);
      const fileUri = fileExists
        ? existing.fileUri
        : await this.deps.fileStorage.writeBase64ToBooksDirectory(
            this.deps.sampleBase64,
            this.deps.sampleFileName,
          );

      await this.deps.bookRepository.touchLastOpenedAt(existing.id, now);
      return {
        ...existing,
        fileUri,
        lastOpenedAt: now,
      };
    }

    const fileUri = await this.deps.fileStorage.writeBase64ToBooksDirectory(
      this.deps.sampleBase64,
      this.deps.sampleFileName,
    );
    const metadata = await this.deps.metadataParser.parseFromBase64(
      this.deps.sampleBase64,
      this.deps.sampleFileName,
    );
    const coverUri = metadata.cover
      ? await this.deps.fileStorage
          .writeBase64Cover(
            metadata.cover.base64,
            `${this.deps.sampleBookId}.${metadata.cover.extension}`,
          )
          .catch(() => null)
      : null;

    const book: Book = {
      id: this.deps.sampleBookId,
      title: metadata.title,
      author: metadata.author,
      fileUri,
      fileName: this.deps.sampleFileName,
      coverUri,
      progressPercent: 0,
      currentCfi: null,
      currentChapterTitle: null,
      currentPage: 0,
      totalPages: 0,
      lastOpenedAt: now,
      createdAt: now,
    };

    await this.deps.bookRepository.save(book);
    return book;
  }
}
