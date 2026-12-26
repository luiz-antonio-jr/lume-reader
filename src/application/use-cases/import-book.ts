import { isSupportedEpubFile, type Book } from '@/domain/entities/book';
import { InvalidEpubError } from '@/domain/errors/domain-errors';
import type { ClockPort } from '@/domain/ports/clock';
import type { DocumentPickerPort } from '@/domain/ports/document-picker';
import type { EpubMetadataParserPort } from '@/domain/ports/epub-metadata-parser';
import type { FileStoragePort } from '@/domain/ports/file-storage';
import type { IdGeneratorPort } from '@/domain/ports/id-generator';
import type { BookRepository } from '@/domain/repositories/book-repository';

export interface ImportBookDependencies {
  readonly bookRepository: BookRepository;
  readonly fileStorage: FileStoragePort;
  readonly documentPicker: DocumentPickerPort;
  readonly metadataParser: EpubMetadataParserPort;
  readonly idGenerator: IdGeneratorPort;
  readonly clock: ClockPort;
}

export class ImportBookUseCase {
  constructor(private readonly deps: ImportBookDependencies) {}

  async execute(): Promise<Book | null> {
    const picked = await this.deps.documentPicker.pickEpub();
    if (!picked) {
      return null;
    }

    if (!isSupportedEpubFile(picked.name, picked.mimeType)) {
      throw new InvalidEpubError('Escolha um arquivo com extensão .epub.');
    }

    const id = this.deps.idGenerator.nextId();
    const targetFileName = `${id}.epub`;
    const fileUri = await this.deps.fileStorage.copyToBooksDirectory(picked.uri, targetFileName);
    let coverUri: string | null = null;

    try {
      const base64 = await this.deps.fileStorage.readAsBase64(fileUri);
      const metadata = await this.deps.metadataParser.parseFromBase64(base64, picked.name);

      if (metadata.cover) {
        coverUri = await this.deps.fileStorage
          .writeBase64Cover(metadata.cover.base64, `${id}.${metadata.cover.extension}`)
          .catch(() => null);
      }

      const now = this.deps.clock.now();

      const book: Book = {
        id,
        title: metadata.title,
        author: metadata.author,
        fileUri,
        fileName: picked.name,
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
    } catch (error) {
      await this.deps.fileStorage.delete(fileUri).catch(() => undefined);
      if (coverUri) {
        await this.deps.fileStorage.delete(coverUri).catch(() => undefined);
      }
      throw error;
    }
  }
}
