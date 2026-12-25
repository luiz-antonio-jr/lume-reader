import type { Book } from '@/domain/entities/book';
import { BookNotFoundError } from '@/domain/errors/domain-errors';
import type { BookRepository } from '@/domain/repositories/book-repository';

export class GetBookUseCase {
  constructor(private readonly bookRepository: BookRepository) {}

  async execute(bookId: string): Promise<Book> {
    const book = await this.bookRepository.findById(bookId);
    if (!book) {
      throw new BookNotFoundError(bookId);
    }
    return book;
  }
}
