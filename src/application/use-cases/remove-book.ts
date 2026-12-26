import type { FileStoragePort } from '@/domain/ports/file-storage';
import type { BookRepository } from '@/domain/repositories/book-repository';

export class RemoveBookUseCase {
  constructor(
    private readonly bookRepository: BookRepository,
    private readonly fileStorage: FileStoragePort,
  ) {}

  async execute(bookId: string): Promise<void> {
    const existing = await this.bookRepository.findById(bookId);
    await this.bookRepository.delete(bookId);
    if (existing) {
      await this.fileStorage.delete(existing.fileUri).catch(() => undefined);
      if (existing.coverUri) {
        await this.fileStorage.delete(existing.coverUri).catch(() => undefined);
      }
    }
  }
}
