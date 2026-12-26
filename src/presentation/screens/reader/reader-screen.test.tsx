import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDependenciesProvider } from '@/infrastructure/di/container';
import type { ReaderInboundEvent } from '@/infrastructure/epub/epub-bridge-protocol';
import { createTestDependencies } from '@/presentation/__test-helpers__/create-test-dependencies';
import { ThemeProvider } from '@/presentation/theme/theme-context';
import { ReaderScreen } from './reader-screen';

jest.mock('@expo/vector-icons', () => ({
  MaterialIcons: () => null,
}));

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack }),
}));

const mockSendCommand = jest.fn();
let mockLatestOnEvent: ((event: ReaderInboundEvent) => void) | null = null;

jest.mock('./epub-web-view', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pressable, Text, View } = require('react-native');
  return {
    EpubWebView: React.forwardRef(function MockEpubWebView(
      { onEvent }: { onEvent: (event: ReaderInboundEvent) => void },
      ref: React.ForwardedRef<{ sendCommand: (cmd: unknown) => void }>,
    ) {
      mockLatestOnEvent = onEvent;
      React.useImperativeHandle(ref, () => ({
        sendCommand: mockSendCommand,
      }));
      return React.createElement(
        View,
        { testID: 'mock-epub-webview' },
        React.createElement(
          Pressable,
          {
            accessibilityRole: 'button',
            onPress: () => onEvent({ type: 'tapCenter' }),
          },
          React.createElement(Text, null, 'Simular toque central'),
        ),
      );
    }),
  };
});

describe('ReaderScreen V2', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockSendCommand.mockClear();
    mockLatestOnEvent = null;
  });

  afterEach(async () => {
    await cleanup();
  });

  async function seedBookAndRender(options?: { withBookmark?: boolean }) {
    const ctx = createTestDependencies();
    await ctx.fileStorage.writeBase64ToBooksDirectory('U0FNUExF', 'book-1.epub');
    await ctx.bookRepository.save({
      id: 'book-1',
      title: 'A Casa das Marés',
      author: 'Clara Vasconcelos',
      fileUri: 'file:///documents/lume-books/book-1.epub',
      fileName: 'book-1.epub',
      coverUri: null,
      progressPercent: 28,
      currentCfi: 'epubcfi(/6/4)',
      currentChapterTitle: '4. As águas de março',
      currentPage: 68,
      totalPages: 73,
      lastOpenedAt: 200,
      createdAt: 100,
    });

    if (options?.withBookmark) {
      await ctx.bookmarkRepository.save({
        id: 'bm-1',
        bookId: 'book-1',
        cfi: 'epubcfi(/6/2)',
        pageNumber: 12,
        chapterTitle: '1. O cais antigo',
        excerpt: 'A vila acordava antes dos barcos.',
        createdAt: 1000,
      });
    }

    const rendered = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <AppDependenciesProvider dependencies={ctx.dependencies}>
          <ThemeProvider>
            <ReaderScreen bookId="book-1" />
          </ThemeProvider>
        </AppDependenciesProvider>
      </SafeAreaProvider>,
    );

    await rendered.findByTestId('mock-epub-webview');

    await act(async () => {
      mockLatestOnEvent?.({
        type: 'bookLoaded',
        totalPages: 73,
        chapters: [
          { id: 'c1', label: '1. O cais antigo', href: 'chapter-1.xhtml', level: 0 },
          { id: 'c4', label: '4. As águas de março', href: 'chapter-4.xhtml', level: 0 },
        ],
      });
      mockLatestOnEvent?.({
        type: 'relocated',
        location: {
          cfi: 'epubcfi(/6/4)',
          progressPercent: 28,
          currentPage: 68,
          totalPages: 73,
          chapterHref: 'chapter-4.xhtml',
          chapterTitle: '4. As águas de março',
          excerpt: 'O cheiro de sal e madeira úmida...',
        },
      });
    });

    return { ...rendered, ...ctx };
  }

  it('renders header, remaining time, toggles bookmark, and toggles chrome on center tap', async () => {
    const { getByText, findByText, getByLabelText, queryByLabelText, bookmarkRepository } =
      await seedBookAndRender();

    expect(await findByText('A Casa das Marés')).toBeTruthy();
    expect(await findByText('p. 68 de 73 · 28%')).toBeTruthy();
    expect(await findByText('~6 min restantes')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByLabelText('Próxima página'));
      fireEvent.press(getByLabelText('Página anterior'));
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'nextPage' });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'prevPage' });

    await act(async () => {
      fireEvent.press(getByLabelText('Adicionar marcador nesta página'));
    });
    await waitFor(async () => {
      expect(await bookmarkRepository.findByBookId('book-1')).toHaveLength(1);
    });

    await act(async () => {
      fireEvent.press(getByText('Simular toque central'));
    });
    expect(queryByLabelText('Voltar para biblioteca')).toBeNull();
  });

  it('expands V2 appearance panel with Sepia, font family, flow, and persists preferences', async () => {
    const { getByText, getByLabelText, preferencesRepository } = await seedBookAndRender();

    await act(async () => {
      fireEvent.press(getByText('Fonte'));
    });
    expect(getByText('Tamanho do texto')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByLabelText('Aumentar tamanho da fonte'));
    });
    await act(async () => {
      fireEvent.press(getByText('Sépia'));
    });
    await act(async () => {
      fireEvent.press(getByText('Sem serifa'));
    });
    await act(async () => {
      fireEvent.press(getByText('Rolagem'));
    });

    await waitFor(async () => {
      expect(await preferencesRepository.get()).toMatchObject({
        fontLevel: 3,
        themeMode: 'sepia',
        fontFamily: 'sans',
        readingFlow: 'scrolled',
      });
    });
  });

  it('creates highlight with note from text selection and manages it in Destaques tab', async () => {
    const { getByText, findByText, getByLabelText, highlightRepository } =
      await seedBookAndRender();

    await act(async () => {
      mockLatestOnEvent?.({
        type: 'textSelected',
        cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:25)',
        text: 'O cheiro de sal e madeira',
      });
    });

    await act(async () => {
      fireEvent.press(getByLabelText('Adicionar nota ao destaque'));
    });
    await act(async () => {
      fireEvent.changeText(getByLabelText('Nota do destaque'), 'Abertura marcante');
    });
    await act(async () => {
      fireEvent.press(getByLabelText('Salvar destaque'));
    });

    await waitFor(async () => {
      expect(await highlightRepository.findByBookId('book-1')).toHaveLength(1);
    });

    await act(async () => {
      fireEvent.press(getByText('Sumário'));
    });
    await act(async () => {
      fireEvent.press(getByText('Destaques'));
    });

    expect(await findByText('Abertura marcante')).toBeTruthy();
    expect(await findByText('O cheiro de sal e madeira')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByLabelText('Remover destaque da página 68'));
    });
    await waitFor(async () => {
      expect(await highlightRepository.findByBookId('book-1')).toHaveLength(0);
    });
  });

  it('dismisses floating selection toolbar when selectionCleared event arrives', async () => {
    const { queryByLabelText, findByLabelText } = await seedBookAndRender();

    await act(async () => {
      mockLatestOnEvent?.({
        type: 'textSelected',
        cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:10)',
        text: 'O cheiro de sal',
      });
    });
    expect(await findByLabelText('Adicionar nota ao destaque')).toBeTruthy();

    await act(async () => {
      mockLatestOnEvent?.({ type: 'selectionCleared' });
    });
    expect(queryByLabelText('Adicionar nota ao destaque')).toBeNull();
  });

  it('overlays top and bottom chrome absolutely so the WebView canvas never resizes', async () => {
    const { getByTestId, getByText, queryByText } = await seedBookAndRender();

    const topBar = getByTestId('reader-top-bar');
    const bottomChrome = getByTestId('reader-bottom-chrome');
    expect(StyleSheet.flatten(topBar.props.style).position).toBe('absolute');
    expect(StyleSheet.flatten(bottomChrome.props.style).position).toBe('absolute');

    await act(async () => {
      fireEvent.press(getByText('Fonte'));
    });
    expect(getByText('Tamanho do texto')).toBeTruthy();

    await act(async () => {
      mockLatestOnEvent?.({
        type: 'textSelected',
        cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:12)',
        text: 'O cheiro de sal',
      });
    });
    expect(queryByText('Tamanho do texto')).toBeNull();
  });

  it('opens menu on longPress, turns pages on normal taps in reading mode, and closes menu first without turning after highlighting', async () => {
    const { getByLabelText, queryByTestId, findByTestId, highlightRepository } =
      await seedBookAndRender();

    // Menu starts open: tapping right closes menu without turning the page
    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapRight' });
    });
    expect(queryByTestId('reader-top-bar')).toBeNull();
    expect(mockSendCommand).not.toHaveBeenCalledWith({ type: 'nextPage' });

    // In reading mode: right/left taps turn pages
    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapRight' });
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'nextPage' });

    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapLeft' });
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'prevPage' });

    mockSendCommand.mockClear();

    // Long-press in reading mode opens menu WITHOUT turning the page
    await act(async () => {
      mockLatestOnEvent?.({ type: 'longPress' });
    });
    expect(await findByTestId('reader-top-bar')).toBeTruthy();
    expect(mockSendCommand).not.toHaveBeenCalledWith({ type: 'nextPage' });

    // Tap closes menu without turning
    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapRight' });
    });
    expect(queryByTestId('reader-top-bar')).toBeNull();
    expect(mockSendCommand).not.toHaveBeenCalledWith({ type: 'nextPage' });

    // Select text and highlight while in reading mode -> menu stays open
    await act(async () => {
      mockLatestOnEvent?.({
        type: 'textSelected',
        cfiRange: 'epubcfi(/6/4!/4/2,/1:0,/1:18)',
        text: 'O cheiro de sal',
      });
    });
    await act(async () => {
      fireEvent.press(getByLabelText('Destacar em âmbar'));
    });

    await waitFor(async () => {
      expect(await highlightRepository.findByBookId('book-1')).toHaveLength(1);
    });
    expect(await findByTestId('reader-top-bar')).toBeTruthy();

    // First tap on page after highlighting closes the menu WITHOUT turning the page
    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapRight' });
    });
    expect(queryByTestId('reader-top-bar')).toBeNull();
    expect(mockSendCommand).not.toHaveBeenCalledWith({ type: 'nextPage' });

    // Next tap in reading mode turns to the next page
    await act(async () => {
      mockLatestOnEvent?.({ type: 'tapRight' });
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'nextPage' });
  });

  it('opens in-book search sheet, dispatches searchBook, displays hits, and jumps on tap', async () => {
    const { getByLabelText, findByText } = await seedBookAndRender();

    await act(async () => {
      fireEvent.press(getByLabelText('Buscar no livro'));
    });
    await act(async () => {
      fireEvent.changeText(getByLabelText('Buscar dentro do livro'), 'maré');
    });
    await act(async () => {
      fireEvent.press(getByLabelText('Executar busca no livro'));
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'searchBook', query: 'maré' });

    await act(async () => {
      mockLatestOnEvent?.({
        type: 'searchResults',
        query: 'maré',
        results: [
          {
            id: '0-0',
            cfi: 'epubcfi(/6/4!/4/2)',
            chapterHref: 'chapter-4.xhtml',
            chapterTitle: '4. As águas de março',
            excerpt: 'observou a maré recuar devagar',
          },
        ],
      });
    });

    expect(await findByText('1 ocorrência')).toBeTruthy();
    const hit = await findByText('4. As águas de março');
    await act(async () => {
      fireEvent.press(hit);
    });
    expect(mockSendCommand).toHaveBeenCalledWith({
      type: 'goToCfi',
      cfi: 'epubcfi(/6/4!/4/2)',
    });
  });
});
