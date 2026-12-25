import { useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatProgressLabel, type Book } from '@/domain/entities/book';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';
import { useLibraryScreen } from './use-library-screen';

export interface LibraryScreenProps {
  readonly refreshSignal?: number;
}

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
  const { colors, radius, spacing } = useTheme();
  const {
    books,
    loading,
    importing,
    openingSample,
    feedbackError,
    loadBooks,
    handleImportBook,
    handleOpenSampleBook,
    handleOpenBook,
    handleConfirmRemoveBook,
  } = useLibraryScreen();

  useEffect(() => {
    void loadBooks();
  }, [loadBooks, refreshSignal]);

  const renderHeader = () => (
    <View style={{ gap: spacing.xl }}>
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

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <LumeText variant="labelMd" color="onSurfaceVariant">
          Abertos recentemente
        </LumeText>
        <LumeText variant="monoSm" color="onSurfaceVariant">
          {formatRecentCount(books.length)}
        </LumeText>
      </View>
    </View>
  );

  const renderBookRow = ({ item, index }: { item: Book; index: number }) => {
    const isFirst = index === 0;
    const isLast = index === books.length - 1;
    const progressLabel = formatProgressLabel(item);
    const isHighlighted = item.progressPercent > 0 || item.currentCfi === null;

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
        <View style={[styles.bookTextColumn, { gap: spacing.xs }]}>
          <LumeText variant="titleLgSerif" color="onSurface" numberOfLines={1}>
            {item.title}
          </LumeText>
          <LumeText variant="bodyMd" color="onSurfaceVariant" numberOfLines={1}>
            {formatBookSubtitle(item)}
          </LumeText>
        </View>
        <View style={[styles.bookMetaColumn, { gap: spacing.sm }]}>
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
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={renderBookRow}
        ListHeaderComponent={renderHeader}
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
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
