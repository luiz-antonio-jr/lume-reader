import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BookSearchResult } from '@/domain/entities/search-result';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export interface BookSearchSheetProps {
  readonly visible: boolean;
  readonly query: string;
  readonly searching: boolean;
  readonly results: readonly BookSearchResult[];
  readonly onChangeQuery: (query: string) => void;
  readonly onSubmitSearch: () => void;
  readonly onSelectResult: (result: BookSearchResult) => void;
  readonly onClose: () => void;
}

function renderHighlightedExcerpt(
  excerpt: string,
  query: string,
  baseColor: string,
  highlightBg: string,
  highlightInk: string,
) {
  const cleanQuery = query.trim();
  if (cleanQuery.length === 0) {
    return excerpt;
  }
  const lowerExcerpt = excerpt.toLowerCase();
  const lowerQuery = cleanQuery.toLowerCase();
  const index = lowerExcerpt.indexOf(lowerQuery);
  if (index < 0) {
    return excerpt;
  }
  const before = excerpt.slice(0, index);
  const match = excerpt.slice(index, index + cleanQuery.length);
  const after = excerpt.slice(index + cleanQuery.length);
  return (
    <Text style={{ color: baseColor }}>
      {before}
      <Text style={{ backgroundColor: highlightBg, color: highlightInk }}>{match}</Text>
      {after}
    </Text>
  );
}

export function BookSearchSheet({
  visible,
  query,
  searching,
  results,
  onChangeQuery,
  onSubmitSearch,
  onSelectResult,
  onClose,
}: BookSearchSheetProps) {
  const { colors, highlightColors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const countLabel =
    results.length === 1 ? '1 ocorrência' : `${results.length} ocorrências`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceContainerLowest,
              borderTopColor: colors.outlineVariant,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: spacing.md,
              paddingBottom: Math.max(spacing.md, insets.bottom),
              gap: spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.header,
              { borderBottomColor: colors.outlineVariant, paddingBottom: spacing.sm },
            ]}
          >
            <LumeText variant="titleLg" color="onSurface">
              Busca no livro
            </LumeText>
            <LumeButton
              variant="icon"
              accessibilityLabel="Fechar busca"
              icon={<MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />}
              onPress={onClose}
            />
          </View>

          <View style={[styles.searchRow, { gap: spacing.sm }]}>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.outlineVariant,
                  borderRadius: radius.default,
                  paddingHorizontal: spacing.sm,
                },
              ]}
            >
              <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
              <TextInput
                value={query}
                onChangeText={onChangeQuery}
                onSubmitEditing={onSubmitSearch}
                placeholder="Digite uma palavra ou trecho"
                placeholderTextColor={colors.onSurfaceVariant}
                accessibilityLabel="Buscar dentro do livro"
                returnKeyType="search"
                autoFocus
                style={[styles.input, typography.bodyMd, { color: colors.onSurface }]}
              />
            </View>
            <LumeButton
              variant="primary"
              label="Buscar"
              accessibilityLabel="Executar busca no livro"
              onPress={onSubmitSearch}
            />
          </View>

          {searching ? (
            <View style={styles.centerBox}>
              <ActivityIndicator color={colors.primary} size="small" />
            </View>
          ) : (
            <>
              <View style={styles.countRow}>
                <LumeText variant="monoSm" color="onSurfaceVariant">
                  {query.trim().length >= 2 ? countLabel : 'Digite ao menos 2 letras'}
                </LumeText>
              </View>
              <FlatList
                data={results as BookSearchResult[]}
                keyExtractor={(item, idx) => `${item.id}-${idx}`}
                style={styles.list}
                renderItem={({ item, index }) => {
                  const isFirst = index === 0;
                  const isLast = index === results.length - 1;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onSelectResult(item)}
                      style={({ pressed }) => [
                        styles.resultRow,
                        {
                          backgroundColor: pressed
                            ? colors.surfaceContainerLow
                            : colors.surfaceContainerLowest,
                          borderColor: colors.outlineVariant,
                          padding: spacing.md,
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
                      <LumeText variant="labelMd" color="primary" numberOfLines={1}>
                        {item.chapterTitle}
                      </LumeText>
                      <LumeText variant="bodyMd" color="onSurface" numberOfLines={3}>
                        {renderHighlightedExcerpt(
                          item.excerpt,
                          query,
                          colors.onSurface,
                          highlightColors.amber.fill,
                          colors.onSurface,
                        )}
                      </LumeText>
                    </Pressable>
                  );
                }}
                ListEmptyComponent={
                  query.trim().length >= 2 ? (
                    <LumeText
                      variant="bodyMd"
                      color="onSurfaceVariant"
                      style={{ textAlign: 'center', paddingVertical: spacing.lg }}
                    >
                      Nenhuma ocorrência encontrada para “{query.trim()}”.
                    </LumeText>
                  ) : undefined
                }
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(49, 48, 45, 0.4)',
  },
  scrim: {
    flex: 1,
  },
  sheet: {
    maxHeight: '72%',
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderWidth: 1,
    gap: 8,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  centerBox: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  list: {
    maxHeight: 320,
  },
  resultRow: {
    gap: 4,
  },
});
