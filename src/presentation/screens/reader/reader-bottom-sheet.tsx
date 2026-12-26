import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Bookmark } from '@/domain/entities/bookmark';
import type { Chapter } from '@/domain/entities/chapter';
import type { Highlight } from '@/domain/entities/highlight';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export type ReaderSheetTab = 'chapters' | 'bookmarks' | 'highlights';

export interface ReaderBottomSheetProps {
  readonly visible: boolean;
  readonly activeTab: ReaderSheetTab;
  readonly chapters: readonly Chapter[];
  readonly currentChapterHref: string | null;
  readonly bookmarks: readonly Bookmark[];
  readonly highlights: readonly Highlight[];
  readonly onChangeTab: (tab: ReaderSheetTab) => void;
  readonly onSelectChapter: (chapter: Chapter) => void;
  readonly onSelectBookmark: (bookmark: Bookmark) => void;
  readonly onDeleteBookmark: (bookmark: Bookmark) => void;
  readonly onSelectHighlight: (highlight: Highlight) => void;
  readonly onDeleteHighlight: (highlight: Highlight) => void;
  readonly onClose: () => void;
}

const SHEET_TABS: readonly { readonly id: ReaderSheetTab; readonly label: string }[] = [
  { id: 'chapters', label: 'Capítulos' },
  { id: 'bookmarks', label: 'Marcadores' },
  { id: 'highlights', label: 'Destaques' },
];

function isSameChapterHref(a: string | null, b: string): boolean {
  if (!a) {
    return false;
  }
  const normA = a.split('#')[0]?.replace(/^\/+/, '').toLowerCase() ?? '';
  const normB = b.split('#')[0]?.replace(/^\/+/, '').toLowerCase() ?? '';
  return normA.length > 0 && (normA === normB || normA.endsWith(normB) || normB.endsWith(normA));
}

export function ReaderBottomSheet({
  visible,
  activeTab,
  chapters,
  currentChapterHref,
  bookmarks,
  highlights,
  onChangeTab,
  onSelectChapter,
  onSelectBookmark,
  onDeleteBookmark,
  onSelectHighlight,
  onDeleteHighlight,
  onClose,
}: ReaderBottomSheetProps) {
  const { colors, highlightColors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();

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
          {/* Tabs + Close */}
          <View
            style={[
              styles.header,
              {
                borderBottomColor: colors.outlineVariant,
                paddingBottom: spacing.sm,
              },
            ]}
          >
            <View style={[styles.tabRow, { gap: spacing.xs }]}>
              {SHEET_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => onChangeTab(tab.id)}
                    style={[
                      styles.tabButton,
                      {
                        backgroundColor: selected ? colors.surfaceVariant : 'transparent',
                        borderRadius: radius.default,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 6,
                      },
                    ]}
                  >
                    <LumeText
                      variant="labelLg"
                      color={selected ? 'primary' : 'onSurfaceVariant'}
                    >
                      {tab.label}
                    </LumeText>
                  </Pressable>
                );
              })}
            </View>

            <LumeButton
              variant="icon"
              accessibilityLabel="Fechar painel"
              icon={<MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />}
              onPress={onClose}
            />
          </View>

          {activeTab === 'chapters' ? (
            <FlatList
              data={chapters as Chapter[]}
              keyExtractor={(item, index) => `${item.id}-${index}`}
              style={styles.list}
              renderItem={({ item, index }) => {
                const isCurrent = isSameChapterHref(currentChapterHref, item.href);
                const isFirst = index === 0;
                const isLast = index === chapters.length - 1;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isCurrent }}
                    onPress={() => onSelectChapter(item)}
                    style={({ pressed }) => [
                      styles.chapterItem,
                      {
                        backgroundColor: isCurrent
                          ? colors.surfaceVariant
                          : pressed
                            ? colors.surfaceContainerLow
                            : colors.surfaceContainerLowest,
                        borderColor: colors.outlineVariant,
                        paddingLeft: spacing.md + item.level * 12,
                        paddingRight: spacing.md,
                        paddingVertical: 12,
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
                    <LumeText
                      variant="labelLg"
                      color={isCurrent ? 'primary' : 'onSurface'}
                      numberOfLines={1}
                    >
                      {item.label}
                    </LumeText>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <LumeText
                  variant="bodyMd"
                  color="onSurfaceVariant"
                  style={{ textAlign: 'center', paddingVertical: spacing.lg }}
                >
                  Sumário ainda não disponível para este livro.
                </LumeText>
              }
            />
          ) : null}

          {activeTab === 'bookmarks' ? (
            <FlatList
              data={bookmarks as Bookmark[]}
              keyExtractor={(item) => item.id}
              style={styles.list}
              renderItem={({ item, index }) => {
                const isFirst = index === 0;
                const isLast = index === bookmarks.length - 1;
                return (
                  <View
                    style={[
                      styles.bookmarkRow,
                      {
                        backgroundColor: colors.surfaceContainerLowest,
                        borderColor: colors.outlineVariant,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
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
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onSelectBookmark(item)}
                      style={styles.bookmarkText}
                    >
                      <LumeText variant="titleMd" color="onSurface" numberOfLines={1}>
                        Página {item.pageNumber} · {item.chapterTitle}
                      </LumeText>
                      <LumeText variant="bodyMd" color="onSurfaceVariant" numberOfLines={1}>
                        {item.excerpt}
                      </LumeText>
                    </Pressable>
                    <LumeButton
                      variant="icon"
                      accessibilityLabel={`Remover marcador da página ${item.pageNumber}`}
                      icon={
                        <MaterialIcons
                          name="delete-outline"
                          size={20}
                          color={colors.onSurfaceVariant}
                        />
                      }
                      onPress={() => onDeleteBookmark(item)}
                    />
                  </View>
                );
              }}
              ListEmptyComponent={
                <LumeText
                  variant="bodyMd"
                  color="onSurfaceVariant"
                  style={{ textAlign: 'center', paddingVertical: spacing.lg }}
                >
                  Nenhum marcador salvo ainda. Toque no ícone de marcador no topo para salvar esta
                  página.
                </LumeText>
              }
            />
          ) : null}

          {activeTab === 'highlights' ? (
            <FlatList
              data={highlights as Highlight[]}
              keyExtractor={(item) => item.id}
              style={styles.list}
              ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
              renderItem={({ item }) => {
                const pair = highlightColors[item.color];
                return (
                  <View
                    style={[
                      styles.highlightCard,
                      {
                        backgroundColor: colors.surfaceContainerLow,
                        borderColor: colors.outlineVariant,
                        borderLeftColor: pair.accent,
                        borderRadius: radius.default,
                        padding: spacing.md,
                      },
                    ]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onSelectHighlight(item)}
                      style={{ flex: 1, gap: spacing.xs }}
                    >
                      <View
                        style={[
                          styles.highlightQuoteBox,
                          {
                            backgroundColor: pair.fill,
                            borderRadius: radius.sm,
                            paddingHorizontal: spacing.sm,
                            paddingVertical: 6,
                          },
                        ]}
                      >
                        <LumeText variant="bodyMd" color="onSurface" numberOfLines={3}>
                          {item.text}
                        </LumeText>
                      </View>
                      {item.note ? (
                        <LumeText variant="bodyMd" color="onSurfaceVariant">
                          {item.note}
                        </LumeText>
                      ) : null}
                      <LumeText variant="monoSm" color="onSurfaceVariant">
                        {`${item.chapterTitle} · p. ${item.pageNumber}`}
                      </LumeText>
                    </Pressable>
                    <LumeButton
                      variant="icon"
                      accessibilityLabel={`Remover destaque da página ${item.pageNumber}`}
                      icon={
                        <MaterialIcons
                          name="delete-outline"
                          size={20}
                          color={colors.onSurfaceVariant}
                        />
                      }
                      onPress={() => onDeleteHighlight(item)}
                    />
                  </View>
                );
              }}
              ListEmptyComponent={
                <LumeText
                  variant="bodyMd"
                  color="onSurfaceVariant"
                  style={{ textAlign: 'center', paddingVertical: spacing.lg }}
                >
                  Nenhum destaque ainda. Selecione um trecho do texto para destacar ou adicionar uma
                  nota.
                </LumeText>
              }
            />
          ) : null}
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
    maxHeight: '68%',
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  tabButton: {
    borderCurve: 'continuous',
  },
  list: {
    maxHeight: 340,
  },
  chapterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bookmarkText: {
    flex: 1,
    gap: 2,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderLeftWidth: 4,
    gap: 8,
    borderCurve: 'continuous',
  },
  highlightQuoteBox: {
    alignSelf: 'stretch',
  },
});
