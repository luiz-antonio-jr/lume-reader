import { useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatProgressLabel, type Book, type BookFilter } from '@/domain/entities/book';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';
import { BookCoverThumb } from './book-cover-thumb';
import { useLibraryScreen } from './use-library-screen';

export interface LibraryScreenProps {
  readonly refreshSignal?: number;
}

const FILTER_OPTIONS: readonly { readonly value: BookFilter; readonly label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'reading', label: 'Lendo' },
  { value: 'completed', label: 'Concluídos' },
];

function formatRecentCount(count: number): string {
  return count === 1 ? '1 arquivo' : `${count} arquivos`;
}

function formatBookSubtitle(book: Book): string {
  if (book.currentChapterTitle) {
    return `${book.author} · ${book.currentChapterTitle}`;
  }
  if (book.currentCfi === null) {
    return `${book.author} · Pronto para ler`;
  }
  return book.author;
}

export function LibraryScreen({ refreshSignal = 0 }: LibraryScreenProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const {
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
  } = useLibraryScreen();

  useEffect(() => {
    void loadBooks();
  }, [loadBooks, refreshSignal]);

  const hasBooks = books.length > 0;
  const isFilteredEmpty = hasBooks && filteredBooks.length === 0;

  const renderHeader = () => (
    <View style={{ gap: spacing.lg }}>
      {/* Primary File Picker Card */}
      <View
        style={[
          styles.pickerCard,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
            borderRadius: radius.lg,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.iconTile,
            {
              backgroundColor: colors.surfaceVariant,
              borderRadius: radius.default,
            },
          ]}
        >
          <MaterialIcons name="folder-open" size={22} color={colors.primary} />
        </View>

        <View style={{ gap: spacing.xs }}>
          <LumeText variant="headlineLgMobile" color="onSurface">
            Abrir um livro do celular
          </LumeText>
          <LumeText variant="bodyMd" color="onSurfaceVariant">
            Escolha um arquivo .epub salvo no aparelho para começar a ler na hora.
          </LumeText>
        </View>

        <LumeButton
          variant="primary"
          label="Buscar arquivo EPUB"
          accessibilityLabel="Buscar arquivo EPUB"
          loading={importing}
          icon={<MaterialIcons name="upload-file" size={18} color={colors.onPrimary} />}
          onPress={() => void handleImportBook()}
        />

        {feedbackError ? (
          <LumeText variant="labelMd" color="error" accessibilityRole="alert">
            {feedbackError}
          </LumeText>
        ) : null}
      </View>

      {/* V2 Search, Filters, and List/Grid Toggle */}
      {hasBooks ? (
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.searchRow,
              {
                backgroundColor: colors.surfaceContainerLowest,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                paddingHorizontal: spacing.sm,
              },
            ]}
          >
            <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Buscar por título ou autor"
              placeholderTextColor={colors.onSurfaceVariant}
              accessibilityLabel="Buscar por título ou autor"
              returnKeyType="search"
              style={[
                styles.searchInput,
                typography.bodyMd,
                { color: colors.onSurface },
              ]}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpar busca"
                onPress={() => setSearchQuery('')}
              >
                <MaterialIcons name="close" size={16} color={colors.onSurfaceVariant} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.filterBar}>
            <View style={[styles.filterPills, { gap: spacing.xs }]}>
              {FILTER_OPTIONS.map((option) => {
                const selected = option.value === filter;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setFilter(option.value)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: selected
                          ? colors.surfaceVariant
                          : colors.surfaceContainerLow,
                        borderColor: selected ? colors.primary : colors.outlineVariant,
                        borderRadius: radius.full,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      },
                    ]}
                  >
                    <LumeText
                      variant="labelMd"
                      color={selected ? 'primary' : 'onSurfaceVariant'}
                    >
                      {option.label}
                    </LumeText>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.viewToggleGroup,
                {
                  borderColor: colors.outlineVariant,
                  borderRadius: radius.default,
                  backgroundColor: colors.surfaceContainerLow,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Visualização em lista"
                accessibilityState={{ selected: viewMode === 'list' }}
                onPress={() => setViewMode('list')}
                style={[
                  styles.viewToggleBtn,
                  {
                    backgroundColor: viewMode === 'list' ? colors.surfaceVariant : 'transparent',
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <MaterialIcons
                  name="view-list"
                  size={18}
                  color={viewMode === 'list' ? colors.primary : colors.onSurfaceVariant}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Visualização em grade"
                accessibilityState={{ selected: viewMode === 'grid' }}
                onPress={() => setViewMode('grid')}
                style={[
                  styles.viewToggleBtn,
                  {
                    backgroundColor: viewMode === 'grid' ? colors.surfaceVariant : 'transparent',
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <MaterialIcons
                  name="grid-view"
                  size={18}
                  color={viewMode === 'grid' ? colors.primary : colors.onSurfaceVariant}
                />
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <LumeText variant="labelMd" color="onSurfaceVariant">
          Abertos recentemente
        </LumeText>
        <LumeText variant="monoSm" color="onSurfaceVariant">
          {formatRecentCount(filteredBooks.length)}
        </LumeText>
      </View>
    </View>
  );

  const renderBookRow = ({ item, index }: { item: Book; index: number }) => {
    const progressLabel = formatProgressLabel(item);
    const isHighlighted = item.progressPercent > 0 || item.currentCfi === null;

    if (viewMode === 'grid') {
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${item.author}, ${progressLabel}`}
          accessibilityHint="Toque para continuar lendo ou pressione e segure para remover"
          onPress={() => handleOpenBook(item.id)}
          onLongPress={() => handleConfirmRemoveBook(item)}
          style={({ pressed }) => [
            styles.gridCard,
            {
              backgroundColor: pressed ? colors.surfaceContainerLow : colors.surfaceContainerLowest,
              borderColor: colors.outlineVariant,
              borderRadius: radius.default,
              padding: spacing.sm,
              gap: spacing.sm,
            },
          ]}
        >
          <BookCoverThumb title={item.title} coverUri={item.coverUri} size="grid" />
          <View style={{ gap: 2 }}>
            <LumeText variant="titleMd" color="onSurface" numberOfLines={2}>
              {item.title}
            </LumeText>
            <LumeText variant="labelSm" color="onSurfaceVariant" numberOfLines={1}>
              {item.author}
            </LumeText>
            <LumeText
              variant="monoSm"
              color={isHighlighted ? 'primary' : 'onSurfaceVariant'}
            >
              {progressLabel}
            </LumeText>
          </View>
        </Pressable>
      );
    }

    const isFirst = index === 0;
    const isLast = index === filteredBooks.length - 1;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${item.author}, ${progressLabel}`}
        accessibilityHint="Toque para continuar lendo ou pressione e segure para remover"
        onPress={() => handleOpenBook(item.id)}
        onLongPress={() => handleConfirmRemoveBook(item)}
        style={({ pressed }) => [
          styles.bookRow,
          {
            backgroundColor: pressed ? colors.surfaceContainerLow : colors.surfaceContainerLowest,
            borderColor: colors.outlineVariant,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
            borderTopWidth: isFirst ? 1 : 0,
            borderBottomWidth: 1,
            borderLeftWidth: 1,
            borderRightWidth: 1,
            borderTopLeftRadius: isFirst ? radius.default : 0,
            borderTopRightRadius: isFirst ? radius.default : 0,
            borderBottomLeftRadius: isLast ? radius.default : 0,
            borderBottomRightRadius: isLast ? radius.default : 0,
          },
        ]}
      >
        <BookCoverThumb title={item.title} coverUri={item.coverUri} size="row" />
        <View style={[styles.bookTextColumn, { gap: spacing.xs }]}>
          <LumeText variant="titleLgSerif" color="onSurface" numberOfLines={1}>
            {item.title}
          </LumeText>
          <LumeText variant="bodyMd" color="onSurfaceVariant" numberOfLines={1}>
            {formatBookSubtitle(item)}
          </LumeText>
        </View>
        <View style={[styles.bookMetaColumn, { gap: spacing.xs }]}>
          <LumeText
            variant="monoSm"
            color={isHighlighted ? 'primary' : 'onSurfaceVariant'}
          >
            {progressLabel}
          </LumeText>
          <MaterialIcons name="chevron-right" size={18} color={colors.onSurfaceVariant} />
        </View>
      </Pressable>
    );
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={[styles.emptyBox, { paddingVertical: spacing.xl }]}>
          <ActivityIndicator color={colors.primary} size="small" />
        </View>
      );
    }

    if (isFilteredEmpty) {
      return (
        <View
          style={[
            styles.emptyBox,
            {
              borderColor: colors.outlineVariant,
              backgroundColor: colors.surfaceContainerLowest,
              borderRadius: radius.default,
              padding: spacing.lg,
              gap: spacing.xs,
            },
          ]}
        >
          <LumeText variant="titleMd" color="onSurface">
            Nenhum livro encontrado
          </LumeText>
          <LumeText variant="bodyMd" color="onSurfaceVariant" style={styles.centeredText}>
            Tente outro termo de busca ou altere o filtro acima.
          </LumeText>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.emptyBox,
          {
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerLowest,
            borderRadius: radius.default,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View style={{ gap: spacing.xs, alignItems: 'center' }}>
          <LumeText variant="titleMd" color="onSurface">
            Nenhum livro aberto ainda
          </LumeText>
          <LumeText variant="bodyMd" color="onSurfaceVariant" style={styles.centeredText}>
            Importe um arquivo .epub acima ou experimente o livro de demonstração incluído no app.
          </LumeText>
        </View>
        <LumeButton
          variant="secondary"
          label="Abrir livro de exemplo"
          accessibilityLabel="Abrir livro de exemplo"
          loading={openingSample}
          icon={<MaterialIcons name="menu-book" size={16} color={colors.onSurface} />}
          onPress={() => void handleOpenSampleBook()}
        />
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.surface }]}
    >
      {/* Minimal Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.outlineVariant,
            paddingHorizontal: spacing.pageMargin,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <LumeText variant="headlineMd" color="onSurface">
          Lume
        </LumeText>
        <LumeText variant="labelMd" color="onSurfaceVariant">
          Leitor de EPUB
        </LumeText>
      </View>

      <FlatList
        key={viewMode}
        numColumns={viewMode === 'grid' ? 2 : 1}
        columnWrapperStyle={viewMode === 'grid' ? { gap: spacing.sm, marginBottom: spacing.sm } : undefined}
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        renderItem={renderBookRow}
        ListHeaderComponent={renderHeader()}
        ListHeaderComponentStyle={{ marginBottom: spacing.sm }}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{
          paddingHorizontal: spacing.pageMargin,
          paddingTop: spacing.lg,
          paddingBottom: spacing.xl,
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  pickerCard: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  iconTile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    height: 40,
    gap: 8,
    borderCurve: 'continuous',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  filterPills: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterPill: {
    borderWidth: 1,
  },
  viewToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 2,
    borderCurve: 'continuous',
  },
  viewToggleBtn: {
    padding: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bookTextColumn: {
    flex: 1,
    minWidth: 0,
  },
  bookMetaColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  gridCard: {
    flex: 1,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  emptyBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  centeredText: {
    textAlign: 'center',
  },
});
