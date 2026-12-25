export class InvalidEpubError extends Error {
  constructor(message = 'O arquivo selecionado não é um EPUB válido.') {
    super(message);
    this.name = 'InvalidEpubError';
  }
}

export class BookNotFoundError extends Error {
  constructor(bookId: string) {
    super(`Livro não encontrado: ${bookId}`);
    this.name = 'BookNotFoundError';
  }
}

export class FileStorageError extends Error {
  constructor(message = 'Não foi possível acessar o arquivo do livro no aparelho.') {
    super(message);
    this.name = 'FileStorageError';
  }
}
