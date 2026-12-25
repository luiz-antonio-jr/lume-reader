import { Pressable, StyleSheet, View } from 'react-native';
import {
  FONT_PRESETS,
  type FontLevel,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import { LumeSlider } from '@/presentation/components/lume-slider';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export interface FontControlPanelProps {
  readonly fontLevel: FontLevel;
  readonly themeMode: ThemeMode;
  readonly onFontLevelChange: (level: FontLevel) => void;
  readonly onThemeModeChange: (mode: ThemeMode) => void;
}

const THEME_OPTIONS: readonly { readonly mode: ThemeMode; readonly label: string }[] = [
  { mode: 'system', label: 'Sistema' },
  { mode: 'light', label: 'Claro' },
  { mode: 'dark', label: 'Escuro' },
];

export function FontControlPanel({
  fontLevel,
  themeMode,
  onFontLevelChange,
  onThemeModeChange,
}: FontControlPanelProps) {
  const { colors, radius, spacing } = useTheme();
  const preset = FONT_PRESETS[fontLevel];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLowest,
          borderBottomColor: colors.outlineVariant,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      {/* Font size row */}
      <View style={{ gap: spacing.sm }}>
        <View style={styles.rowHeader}>
          <LumeText variant="labelMd" color="onSurface">
            Tamanho do texto
          </LumeText>
          <LumeText variant="monoSm" color="primary">
            {preset.label}
          </LumeText>
        </View>

        <View style={[styles.sliderRow, { gap: spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Diminuir tamanho da fonte"
            disabled={fontLevel <= 1}
            onPress={() => {
              if (fontLevel > 1) {
                onFontLevelChange((fontLevel - 1) as FontLevel);
              }
            }}
            style={({ pressed }) => [
              styles.stepButton,
              {
                backgroundColor: pressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                opacity: fontLevel <= 1 ? 0.4 : 1,
              },
            ]}
          >
            <LumeText variant="bodyMd" color="onSurface">
              A-
            </LumeText>
          </Pressable>

          <View style={styles.sliderFlex}>
            <LumeSlider
              min={1}
              max={3}
              step={1}
              value={fontLevel}
              accessibilityLabel="Nível do tamanho da fonte"
              onValueChange={(value) => onFontLevelChange(value as FontLevel)}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Aumentar tamanho da fonte"
            disabled={fontLevel >= 3}
            onPress={() => {
              if (fontLevel < 3) {
                onFontLevelChange((fontLevel + 1) as FontLevel);
              }
            }}
            style={({ pressed }) => [
              styles.stepButton,
              {
                backgroundColor: pressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
                borderRadius: radius.default,
                opacity: fontLevel >= 3 ? 0.4 : 1,
              },
            ]}
          >
            <LumeText variant="titleLgSerif" color="onSurface">
              A+
            </LumeText>
          </Pressable>
        </View>
      </View>

      {/* Theme selector */}
      <View style={{ gap: spacing.xs }}>
        <LumeText variant="labelMd" color="onSurfaceVariant">
          Aparência
        </LumeText>
        <View style={[styles.themeRow, { gap: spacing.xs }]}>
          {THEME_OPTIONS.map((option) => {
            const selected = option.mode === themeMode;
            return (
              <Pressable
                key={option.mode}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onThemeModeChange(option.mode)}
                style={({ pressed }) => [
                  styles.themeChip,
                  {
                    backgroundColor: selected
                      ? colors.surfaceVariant
                      : pressed
                        ? colors.surfaceContainer
                        : colors.surfaceContainerLow,
                    borderColor: selected ? colors.primary : colors.outlineVariant,
                    borderRadius: radius.default,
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sliderFlex: {
    flex: 1,
  },
  stepButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  themeRow: {
    flexDirection: 'row',
  },
  themeChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
