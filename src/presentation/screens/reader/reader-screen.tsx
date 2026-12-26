import { useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { estimateRemainingMinutes } from '@/domain/entities/book';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeSlider } from '@/presentation/components/lume-slider';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';
import { BookSearchSheet } from './book-search-sheet';
import { EpubWebView, type EpubWebViewHandle } from './epub-web-view';
import { FontControlPanel } from './font-control-panel';
import { ReaderBottomSheet } from './reader-bottom-sheet';
import { SelectionToolbar } from './selection-toolbar';
import { useReaderScreen } from './use-reader-screen';

export interface ReaderScreenProps {
  readonly bookId: string;
}

export function ReaderScreen({ bookId }: ReaderScreenProps) {
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const webViewRef = useRef<EpubWebViewHandle | null>(null);
  const state = useReaderScreen(bookId, webViewRef);

  if (state.loading) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[styles.centered, { backgroundColor: colors.surface, gap: spacing.md }]}
      >
        <ActivityIndicator color={colors.primary} size="small" />
        <LumeText variant="bodyMd" color="onSurfaceVariant">
          Abrindo livro…
        </LumeText>
      </SafeAreaView>
    );
  }

  if (state.error || !state.book || !state.epubBase64) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[
          styles.centered,
          { backgroundColor: colors.surface, padding: spacing.pageMargin, gap: spacing.md },
        ]}
      >
        <MaterialIcons name="error-outline" size={32} color={colors.error} />
        <LumeText variant="headlineMd" color="onSurface" style={styles.centerText}>
          Não foi possível abrir este livro
        </LumeText>
        <LumeText variant="bodyMd" color="onSurfaceVariant" style={styles.centerText}>
          {state.error ?? 'O arquivo EPUB não está disponível no aparelho.'}
        </LumeText>
        <LumeButton
          variant="primary"
          label="Voltar para biblioteca"
          accessibilityLabel="Voltar para biblioteca"
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const currentPage = state.location?.currentPage ?? 1;
  const totalPages = state.location?.totalPages ?? 1;
  const progressPercent = state.location?.progressPercent ?? state.book.progressPercent;
  const remainingMinutes = estimateRemainingMinutes(currentPage, totalPages);
  const subtitle = state.location?.chapterTitle
    ? `${state.location.chapterTitle} · ${state.book.author}`
    : state.book.author;
  const dimOpacity = Math.max(0, Math.min(0.55, 1 - state.preferences.brightness));

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.root, { backgroundColor: colors.surface }]}
    >
      {/* Fixed-size stage inside SafeAreaView so absolute overlays never overlap system bars */}
      <View style={styles.stage}>
        {/* Main Reading Canvas: size stays invariant regardless of chrome or font panel */}
        <View style={styles.canvas}>
          <EpubWebView
            ref={webViewRef}
            epubBase64={state.epubBase64}
            initialCfi={state.book.currentCfi}
            initialColorScheme={state.colorScheme}
            initialFontLevel={state.preferences.fontLevel}
            initialFontFamily={state.preferences.fontFamily}
            initialLineSpacing={state.preferences.lineSpacing}
            initialMarginLevel={state.preferences.marginLevel}
            initialReadingFlow={state.preferences.readingFlow}
            readingFlow={state.preferences.readingFlow}
            onEvent={state.handleWebViewEvent}
          />
        </View>

        {/* Floating Slim Top Bar Overlay */}
        {state.chromeVisible ? (
          <View
            testID="reader-top-bar"
            style={[
              styles.topBar,
              styles.topOverlay,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.outlineVariant,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                gap: spacing.xs,
              },
            ]}
          >
            <LumeButton
              variant="icon"
              accessibilityLabel="Voltar para biblioteca"
              icon={<MaterialIcons name="arrow-back" size={20} color={colors.onSurface} />}
              onPress={() => router.back()}
            />

            <View style={styles.titleBlock}>
              <LumeText variant="labelMd" color="onSurface" numberOfLines={1}>
                {state.book.title}
              </LumeText>
              <LumeText variant="labelSm" color="onSurfaceVariant" numberOfLines={1}>
                {subtitle}
              </LumeText>
            </View>

            <LumeButton
              variant="icon"
              accessibilityLabel="Buscar no livro"
              icon={<MaterialIcons name="search" size={20} color={colors.onSurface} />}
              onPress={() => state.setSearchVisible(true)}
            />

            <LumeButton
              variant="icon"
              active={state.isCurrentPageBookmarked}
              accessibilityLabel={
                state.isCurrentPageBookmarked
                  ? 'Remover marcador desta página'
                  : 'Adicionar marcador nesta página'
              }
              icon={
                <MaterialIcons
                  name={state.isCurrentPageBookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={state.isCurrentPageBookmarked ? colors.primary : colors.onSurface}
                />
              }
              onPress={() => void state.handleToggleBookmark()}
            />
          </View>
        ) : null}

        {/* Floating Selection Toolbar overlaid so WebView never resizes during text selection */}
        {state.pendingSelection ? (
          <View
            pointerEvents="box-none"
            style={[styles.selectionOverlay, { bottom: state.chromeVisible ? 156 : 16 }]}
          >
            <SelectionToolbar
              selectedText={state.pendingSelection.text}
              onSaveHighlight={(color, note) => void state.handleSaveHighlight(color, note)}
              onCancel={state.handleCancelSelection}
            />
          </View>
        ) : null}

        {/* Subtle Page Turn Row + Bottom Bar Overlay */}
        {state.chromeVisible ? (
          <View
            testID="reader-bottom-chrome"
            style={[styles.bottomOverlay, { backgroundColor: colors.surface }]}
          >
            <View
              style={[
                styles.pageRow,
                {
                  backgroundColor: colors.surface,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs,
                },
              ]}
            >
              <LumeButton
                variant="ghost"
                label="Anterior"
                accessibilityLabel="Página anterior"
                icon={<MaterialIcons name="chevron-left" size={16} color={colors.onSurfaceVariant} />}
                onPress={state.handlePrevPage}
              />

              <View style={styles.counterBlock}>
                <LumeText variant="monoSm" color="onSurfaceVariant">
                  {`p. ${currentPage} de ${totalPages} · ${progressPercent}%`}
                </LumeText>
                {remainingMinutes !== null ? (
                  <LumeText variant="monoSm" color="onSurfaceVariant">
                    {`~${remainingMinutes} min restantes`}
                  </LumeText>
                ) : null}
              </View>

              <LumeButton
                variant="ghost"
                label="Próxima"
                accessibilityLabel="Próxima página"
                iconPosition="right"
                icon={
                  <MaterialIcons name="chevron-right" size={16} color={colors.onSurfaceVariant} />
                }
                onPress={state.handleNextPage}
              />
            </View>

            <View
              style={[
                styles.footer,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderTopColor: colors.outlineVariant,
                },
              ]}
            >
              {state.fontPanelOpen ? (
                <FontControlPanel
                  fontLevel={state.preferences.fontLevel}
                  themeMode={state.themeMode}
                  fontFamily={state.preferences.fontFamily}
                  lineSpacing={state.preferences.lineSpacing}
                  marginLevel={state.preferences.marginLevel}
                  readingFlow={state.preferences.readingFlow}
                  brightness={state.preferences.brightness}
                  onFontLevelChange={(level) => void state.handleFontLevelChange(level)}
                  onThemeModeChange={(mode) => void state.handleThemeModeChange(mode)}
                  onFontFamilyChange={(family) => void state.handleFontFamilyChange(family)}
                  onLineSpacingChange={(lineSpacing) =>
                    void state.handleLineSpacingChange(lineSpacing)
                  }
                  onMarginLevelChange={(marginLevel) =>
                    void state.handleMarginLevelChange(marginLevel)
                  }
                  onReadingFlowChange={(flow) => void state.handleReadingFlowChange(flow)}
                  onBrightnessChange={(brightness) => void state.handleBrightnessChange(brightness)}
                />
              ) : null}

              <View
                style={{
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  gap: spacing.xs,
                }}
              >
                <LumeSlider
                  min={0}
                  max={100}
                  step={1}
                  value={state.sliderPercent}
                  accessibilityLabel="Progresso de leitura"
                  onValueChange={state.handleScrubChange}
                  onSlidingComplete={state.handleScrubComplete}
                />

                <View style={styles.navRow}>
                  <LumeButton
                    variant="withIcon"
                    label="Sumário"
                    accessibilityLabel="Abrir sumário"
                    icon={<MaterialIcons name="toc" size={20} color={colors.onSurface} />}
                    onPress={() => void state.handleOpenSheet('chapters')}
                  />

                  <LumeButton
                    variant="withIcon"
                    active={state.fontPanelOpen}
                    label="Fonte"
                    accessibilityLabel="Ajustar fonte e aparência"
                    icon={
                      <MaterialIcons
                        name="text-fields"
                        size={20}
                        color={state.fontPanelOpen ? colors.primary : colors.onSurface}
                      />
                    }
                    onPress={() => state.setFontPanelOpen((prev) => !prev)}
                  />

                  <LumeButton
                    variant="withIcon"
                    label="Marcadores"
                    accessibilityLabel="Abrir marcadores"
                    icon={<MaterialIcons name="bookmarks" size={18} color={colors.onSurface} />}
                    onPress={() => void state.handleOpenSheet('bookmarks')}
                  />
                </View>
              </View>
            </View>
          </View>
        ) : null}
      </View>

      <ReaderBottomSheet
        visible={state.sheetVisible}
        activeTab={state.sheetTab}
        chapters={state.chapters}
        currentChapterHref={state.location?.chapterHref ?? null}
        bookmarks={state.bookmarks}
        highlights={state.highlights}
        onChangeTab={(tab) => {
          void state.handleOpenSheet(tab);
        }}
        onSelectChapter={state.handleSelectChapter}
        onSelectBookmark={state.handleSelectBookmark}
        onDeleteBookmark={(bm) => void state.handleDeleteBookmark(bm)}
        onSelectHighlight={state.handleSelectHighlight}
        onDeleteHighlight={(hl) => void state.handleDeleteHighlight(hl)}
        onClose={() => state.setSheetVisible(false)}
      />

      <BookSearchSheet
        visible={state.searchVisible}
        query={state.searchQuery}
        searching={state.searching}
        results={state.searchResults}
        onChangeQuery={state.setSearchQuery}
        onSubmitSearch={state.handleSubmitSearch}
        onSelectResult={state.handleSelectSearchResult}
        onClose={() => state.setSearchVisible(false)}
      />

      {/* Non-interactive brightness dimmer overlay */}
      {dimOpacity > 0.01 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000000', opacity: dimOpacity },
          ]}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stage: {
    flex: 1,
    position: 'relative',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.08)',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  canvas: {
    flex: 1,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    boxShadow: '0 -2px 12px rgba(0, 0, 0, 0.08)',
  },
  selectionOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 30,
  },
  pageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterBlock: {
    alignItems: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
