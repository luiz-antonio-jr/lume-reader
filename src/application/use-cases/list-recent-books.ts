import type { Book } from '@/domain/entities/book';
import type { BookRepository } from '@/domain/repositories/book-repository';

export class ListRecentBooksUseCase {
  constructor(private readonly bookRepository: BookRepository) {}

  execute(): Promise<Book[]> {
    return this.bookRepository.findAllOrderedByRecent();
  }
}
