import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { AppDependenciesProvider } from '@/infrastructure/di/container';
import { createTestDependencies } from '@/presentation/__test-helpers__/create-test-dependencies';
import { ThemeProvider } from '@/presentation/theme/theme-context';
import { LibraryScreen } from './library-screen';

jest.mock('@expo/vector-icons', () => ({
  MaterialIcons: () => null,
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('LibraryScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('shows minimal header, picker card, empty state, and opens sample book', async () => {
    const { dependencies } = createTestDependencies();

    const { getByText, findByText } = await render(
      <AppDependenciesProvider dependencies={dependencies}>
        <ThemeProvider>
          <LibraryScreen />
        </ThemeProvider>
      </AppDependenciesProvider>,
    );

    expect(getByText('Lume')).toBeTruthy();
    expect(getByText('Leitor de EPUB')).toBeTruthy();
    expect(getByText('Abrir um livro do celular')).toBeTruthy();
    expect(await findByText('Nenhum livro aberto ainda')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByText('Abrir livro de exemplo'));
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/reader/sample-a-casa-das-mares');
    });
  });

  it('imports an EPUB file and navigates to the reader', async () => {
    const { dependencies, documentPicker } = createTestDependencies();
    documentPicker.setNextResult({
      uri: 'file:///cache/novo.epub',
      name: 'novo.epub',
      mimeType: 'application/epub+zip',
    });

    const { getByText } = await render(
      <AppDependenciesProvider dependencies={dependencies}>
        <ThemeProvider>
          <LibraryScreen />
        </ThemeProvider>
      </AppDependenciesProvider>,
    );

    await act(async () => {
      fireEvent.press(getByText('Buscar arquivo EPUB'));
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/reader/id-1');
    });
  });

  it('shows friendly error message when selected file is not an EPUB', async () => {
    const { dependencies, documentPicker } = createTestDependencies();
    documentPicker.setNextResult({
      uri: 'file:///cache/nota.pdf',
      name: 'nota.pdf',
      mimeType: 'application/pdf',
    });

    const { getByText, findByText } = await render(
      <AppDependenciesProvider dependencies={dependencies}>
        <ThemeProvider>
          <LibraryScreen />
        </ThemeProvider>
      </AppDependenciesProvider>,
    );

    await act(async () => {
      fireEvent.press(getByText('Buscar arquivo EPUB'));
    });
    expect(await findByText('Escolha um arquivo com extensão .epub.')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('supports search, status filters, list/grid toggle, and long-press deletion', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { dependencies, bookRepository } = createTestDependencies();
    await bookRepository.save({
      id: 'book-1',
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
      fileUri: 'file:///books/book-1.epub',
      fileName: 'book-1.epub',
      coverUri: null,
      progressPercent: 28,
      currentCfi: 'epubcfi(/6/4)',
      currentChapterTitle: 'Cap. 4',
      currentPage: 68,
      totalPages: 240,
      lastOpenedAt: 300,
      createdAt: 100,
    });
    await bookRepository.save({
      id: 'book-2',
      title: 'Caderno de Inverno',
      author: 'Beatriz Nogueira',
      fileUri: 'file:///books/book-2.epub',
      fileName: 'book-2.epub',
      coverUri: null,
      progressPercent: 100,
      currentCfi: 'epubcfi(/6/8)',
      currentChapterTitle: 'Epílogo',
      currentPage: 180,
      totalPages: 180,
      lastOpenedAt: 200,
      createdAt: 90,
    });

    const { findByText, getByText, getByLabelText, queryAllByText } = await render(
      <AppDependenciesProvider dependencies={dependencies}>
        <ThemeProvider>
          <LibraryScreen />
        </ThemeProvider>
      </AppDependenciesProvider>,
    );

    expect((await findByText('2 arquivos'))).toBeTruthy();

    // Filter to completed
    await act(async () => {
      fireEvent.press(getByText('Concluídos'));
    });
    expect(getByText('1 arquivo')).toBeTruthy();
    expect(queryAllByText('Clara Vasconcelos · Cap. 4')).toHaveLength(0);

    // Back to all and search
    await act(async () => {
      fireEvent.press(getByText('Todos'));
      fireEvent.changeText(getByLabelText('Buscar por título ou autor'), 'mare');
    });
    expect(getByText('1 arquivo')).toBeTruthy();
    expect(getByText('Clara Vasconcelos · Cap. 4')).toBeTruthy();

    // Clear search and toggle to grid view
    await act(async () => {
      fireEvent.press(getByLabelText('Limpar busca'));
      fireEvent.press(getByLabelText('Visualização em grade'));
    });
    expect(getByText('2 arquivos')).toBeTruthy();

    // Press navigates and long-press confirms delete
    const firstTitle = queryAllByText('A Casa das Marés')[0]!;
    fireEvent.press(firstTitle);
    expect(mockPush).toHaveBeenCalledWith('/reader/book-1');

    fireEvent(firstTitle, 'longPress');
    expect(alertSpy).toHaveBeenCalledWith(
      'Remover livro',
      expect.stringContaining('A Casa das Marés'),
      expect.any(Array),
    );
    alertSpy.mockRestore();
  });
});
