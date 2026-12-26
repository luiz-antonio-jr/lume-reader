import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { HIGHLIGHT_COLORS, type HighlightColor } from '@/domain/entities/highlight';
import { LumeButton } from '@/presentation/components/lume-button';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export interface SelectionToolbarProps {
  readonly selectedText: string;
  readonly onSaveHighlight: (color: HighlightColor, note: string | null) => void;
  readonly onCancel: () => void;
}

const COLOR_LABELS: Readonly<Record<HighlightColor, string>> = {
  amber: 'Destacar em âmbar',
  terracotta: 'Destacar em terracota',
  olive: 'Destacar em oliva',
  teal: 'Destacar em azul-petróleo',
};

export function SelectionToolbar({
  selectedText,
  onSaveHighlight,
  onCancel,
}: SelectionToolbarProps) {
  const { colors, highlightColors, radius, spacing, typography } = useTheme();
  const [selectedColor, setSelectedColor] = useState<HighlightColor>('amber');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');

  const handleQuickHighlight = (color: HighlightColor) => {
    setSelectedColor(color);
    if (!noteOpen) {
      onSaveHighlight(color, null);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLowest,
          borderColor: colors.outlineVariant,
          borderRadius: radius.md,
          marginHorizontal: spacing.md,
          padding: spacing.sm,
          gap: spacing.sm,
        },
      ]}
    >
      <LumeText variant="labelSm" color="onSurfaceVariant" numberOfLines={1}>
        “{selectedText}”
      </LumeText>

      <View style={styles.topRow}>
        <View style={[styles.swatches, { gap: spacing.sm }]}>
          {HIGHLIGHT_COLORS.map((color) => {
            const pair = highlightColors[color];
            const isSelected = color === selectedColor;
            return (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel={COLOR_LABELS[color]}
                accessibilityState={{ selected: isSelected }}
                onPress={() => handleQuickHighlight(color)}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: pair.fill,
                    borderColor: isSelected ? pair.accent : colors.outlineVariant,
                    borderWidth: isSelected ? 2 : 1,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <View
                  style={[
                    styles.swatchDot,
                    { backgroundColor: pair.accent, borderRadius: radius.full },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.actions, { gap: spacing.xs }]}>
          <LumeButton
            variant="withIcon"
            active={noteOpen}
            label="Nota"
            accessibilityLabel="Adicionar nota ao destaque"
            icon={
              <MaterialIcons
                name="edit-note"
                size={18}
                color={noteOpen ? colors.primary : colors.onSurface}
              />
            }
            onPress={() => setNoteOpen((prev) => !prev)}
          />
          <LumeButton
            variant="icon"
            accessibilityLabel="Cancelar seleção"
            icon={<MaterialIcons name="close" size={18} color={colors.onSurfaceVariant} />}
            onPress={onCancel}
          />
        </View>
      </View>

      {noteOpen ? (
        <View style={{ gap: spacing.xs }}>
          <TextInput
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Escreva uma nota opcional..."
            placeholderTextColor={colors.onSurfaceVariant}
            accessibilityLabel="Nota do destaque"
            multiline
            style={[
              styles.noteInput,
              typography.bodyMd,
              {
                color: colors.onSurface,
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                padding: spacing.sm,
              },
            ]}
          />
          <LumeButton
            variant="primary"
            label="Salvar destaque"
            accessibilityLabel="Salvar destaque"
            onPress={() => onSaveHighlight(selectedColor, noteText)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderCurve: 'continuous',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  swatches: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatch: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 10,
    height: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteInput: {
    borderWidth: 1,
    minHeight: 60,
    textAlignVertical: 'top',
  },
});
