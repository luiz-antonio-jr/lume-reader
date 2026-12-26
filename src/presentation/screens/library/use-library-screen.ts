import { useCallback, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  filterAndSearchBooks,
  type Book,
  type BookFilter,
} from '@/domain/entities/book';
import { FileStorageError, InvalidEpubError } from '@/domain/errors/domain-errors';
import { useAppDependencies } from '@/infrastructure/di/container';

export type LibraryViewMode = 'list' | 'grid';

export function useLibraryScreen() {
  const deps = useAppDependencies();
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [openingSample, setOpeningSample] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<BookFilter>('all');
  const [viewMode, setViewMode] = useState<LibraryViewMode>('list');

  const filteredBooks = useMemo(
    () => filterAndSearchBooks(books, filter, searchQuery),
    [books, filter, searchQuery],
  );

  const loadBooks = useCallback(async () => {
    try {
      const items = await deps.listRecentBooks.execute();
      setBooks(items);
    } finally {
      setLoading(false);
    }
  }, [deps.listRecentBooks]);

  const handleImportBook = useCallback(async () => {
    setFeedbackError(null);
    setImporting(true);
    try {
      const imported = await deps.importBook.execute();
      if (imported) {
        await loadBooks();
        router.push(`/reader/${imported.id}`);
      }
    } catch (error) {
      if (error instanceof InvalidEpubError || error instanceof FileStorageError) {
        setFeedbackError(error.message);
      } else {
        setFeedbackError('Não foi possível abrir o arquivo EPUB selecionado.');
      }
    } finally {
      setImporting(false);
    }
  }, [deps.importBook, loadBooks, router]);

  const handleOpenSampleBook = useCallback(async () => {
    setFeedbackError(null);
    setOpeningSample(true);
    try {
      const sample = await deps.openSampleBook.execute();
      await loadBooks();
      router.push(`/reader/${sample.id}`);
    } catch (error) {
      if (error instanceof InvalidEpubError || error instanceof FileStorageError) {
        setFeedbackError(error.message);
      } else {
        setFeedbackError('Não foi possível abrir o livro de exemplo.');
      }
    } finally {
      setOpeningSample(false);
    }
  }, [deps.openSampleBook, loadBooks, router]);

  const handleOpenBook = useCallback(
    (bookId: string) => {
      router.push(`/reader/${bookId}`);
    },
    [router],
  );

  const handleConfirmRemoveBook = useCallback(
    (book: Book) => {
      Alert.alert(
        'Remover livro',
        `Deseja remover "${book.title}" da lista de abertos recentemente? O arquivo salvo no app também será apagado.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Remover',
            style: 'destructive',
            onPress: () => {
              void deps.removeBook.execute(book.id).then(loadBooks);
            },
          },
        ],
      );
    },
    [deps.removeBook, loadBooks],
  );

  return {
    books,
    filteredBooks,
    loading,
    importing,
    openingSample,
    feedbackError,
    searchQuery,
    filter,
    viewMode,
    setSearchQuery,
    setFilter,
    setViewMode,
    loadBooks,
    handleImportBook,
    handleOpenSampleBook,
    handleOpenBook,
    handleConfirmRemoveBook,
  };
}
