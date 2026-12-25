import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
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

describe('ReaderScreen', () => {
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
      progressPercent: 28,
      currentCfi: 'epubcfi(/6/4)',
      currentChapterTitle: '4. As águas de março',
      currentPage: 68,
      totalPages: 240,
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
        totalPages: 240,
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
          totalPages: 240,
          chapterHref: 'chapter-4.xhtml',
          chapterTitle: '4. As águas de março',
          excerpt: 'O cheiro de sal e madeira úmida...',
        },
      });
    });

    return { ...rendered, ...ctx };
  }

  it('renders header, page controls, toggles bookmark, and toggles chrome on center tap', async () => {
    const { getByText, findByText, getByLabelText, queryByLabelText, bookmarkRepository } =
      await seedBookAndRender();

    expect(await findByText('A Casa das Marés')).toBeTruthy();
    expect(await findByText('p. 68 de 240 · 28%')).toBeTruthy();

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
      const saved = await bookmarkRepository.findByBookId('book-1');
      expect(saved).toHaveLength(1);
    });

    await act(async () => {
      fireEvent.press(getByText('Simular toque central'));
    });
    expect(queryByLabelText('Voltar para biblioteca')).toBeNull();

    await act(async () => {
      fireEvent.press(getByText('Simular toque central'));
    });
    expect(await findByText('A Casa das Marés')).toBeTruthy();
  });

  it('expands font panel, changes font level and theme mode, and persists preferences', async () => {
    const { getByText, getByLabelText, preferencesRepository } = await seedBookAndRender();

    await act(async () => {
      fireEvent.press(getByText('Fonte'));
    });
    expect(getByText('Tamanho do texto')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByLabelText('Aumentar tamanho da fonte'));
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'setFontLevel', fontLevel: 3 });

    await act(async () => {
      fireEvent.press(getByText('Escuro'));
    });
    await waitFor(async () => {
      expect(await preferencesRepository.get()).toEqual({ fontLevel: 3, themeMode: 'dark' });
    });
  });

  it('opens Sumário sheet to jump to a chapter and Marcadores sheet to jump/delete', async () => {
    const { getByText, findByText, getByLabelText, bookmarkRepository } = await seedBookAndRender({
      withBookmark: true,
    });

    await act(async () => {
      fireEvent.press(getByText('Sumário'));
    });
    const ch1 = await findByText('1. O cais antigo');
    await act(async () => {
      fireEvent.press(ch1);
    });
    expect(mockSendCommand).toHaveBeenCalledWith({ type: 'goToHref', href: 'chapter-1.xhtml' });

    await act(async () => {
      fireEvent.press(getByText('Marcadores'));
    });
    expect(await findByText('A vila acordava antes dos barcos.')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByLabelText('Remover marcador da página 12'));
    });
    await waitFor(async () => {
      expect(await bookmarkRepository.findByBookId('book-1')).toHaveLength(0);
    });
  });
});
