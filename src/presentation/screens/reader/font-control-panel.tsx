import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  FONT_PRESETS,
  type FontFamilyPreference,
  type FontLevel,
  type LineSpacingLevel,
  type MarginLevel,
  type ReadingFlow,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import { LumeSlider } from '@/presentation/components/lume-slider';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export interface FontControlPanelProps {
  readonly fontLevel: FontLevel;
  readonly themeMode: ThemeMode;
  readonly fontFamily: FontFamilyPreference;
  readonly lineSpacing: LineSpacingLevel;
  readonly marginLevel: MarginLevel;
  readonly readingFlow: ReadingFlow;
  readonly brightness: number;
  readonly onFontLevelChange: (level: FontLevel) => void;
  readonly onThemeModeChange: (mode: ThemeMode) => void;
  readonly onFontFamilyChange: (family: FontFamilyPreference) => void;
  readonly onLineSpacingChange: (spacing: LineSpacingLevel) => void;
  readonly onMarginLevelChange: (margin: MarginLevel) => void;
  readonly onReadingFlowChange: (flow: ReadingFlow) => void;
  readonly onBrightnessChange: (value: number) => void;
}

const THEME_OPTIONS: readonly { readonly mode: ThemeMode; readonly label: string }[] = [
  { mode: 'system', label: 'Sistema' },
  { mode: 'light', label: 'Claro' },
  { mode: 'sepia', label: 'Sépia' },
  { mode: 'dark', label: 'Escuro' },
];

const FONT_FAMILY_OPTIONS: readonly { readonly value: FontFamilyPreference; readonly label: string }[] = [
  { value: 'serif', label: 'Serifada' },
  { value: 'sans', label: 'Sem serifa' },
  { value: 'dyslexic', label: 'Leitura fácil' },
];

const LINE_SPACING_OPTIONS: readonly { readonly value: LineSpacingLevel; readonly label: string }[] = [
  { value: 'compact', label: 'Compacta' },
  { value: 'normal', label: 'Padrão' },
  { value: 'relaxed', label: 'Ampla' },
];

const MARGIN_OPTIONS: readonly { readonly value: MarginLevel; readonly label: string }[] = [
  { value: 'narrow', label: 'Estreita' },
  { value: 'normal', label: 'Padrão' },
  { value: 'wide', label: 'Ampla' },
];

const FLOW_OPTIONS: readonly { readonly value: ReadingFlow; readonly label: string }[] = [
  { value: 'paginated', label: 'Paginado' },
  { value: 'scrolled', label: 'Rolagem' },
];

function SegmentedChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <LumeText variant="labelMd" color="onSurfaceVariant">
        {label}
      </LumeText>
      <View style={[styles.chipRow, { gap: spacing.xs }]}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.chip,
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
              <LumeText variant="labelMd" color={selected ? 'primary' : 'onSurfaceVariant'}>
                {option.label}
              </LumeText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function FontControlPanel({
  fontLevel,
  themeMode,
  fontFamily,
  lineSpacing,
  marginLevel,
  readingFlow,
  brightness,
  onFontLevelChange,
  onThemeModeChange,
  onFontFamilyChange,
  onLineSpacingChange,
  onMarginLevelChange,
  onReadingFlowChange,
  onBrightnessChange,
}: FontControlPanelProps) {
  const { colors, radius, spacing } = useTheme();
  const preset = FONT_PRESETS[fontLevel];
  const brightnessPercent = Math.round(brightness * 100);

  return (
    <ScrollView
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLowest,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
      contentContainerStyle={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        gap: spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Theme selector (including Sepia) */}
      <SegmentedChips
        label="Aparência"
        options={THEME_OPTIONS.map((o) => ({ value: o.mode, label: o.label }))}
        value={themeMode}
        onChange={onThemeModeChange}
      />

      {/* Font size row */}
      <View style={{ gap: spacing.xs }}>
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

      {/* Font family */}
      <SegmentedChips
        label="Família da fonte"
        options={FONT_FAMILY_OPTIONS}
        value={fontFamily}
        onChange={onFontFamilyChange}
      />

      {/* Line spacing */}
      <SegmentedChips
        label="Entrelinha"
        options={LINE_SPACING_OPTIONS}
        value={lineSpacing}
        onChange={onLineSpacingChange}
      />

      {/* Margins */}
      <SegmentedChips
        label="Margens"
        options={MARGIN_OPTIONS}
        value={marginLevel}
        onChange={onMarginLevelChange}
      />

      {/* Reading flow */}
      <SegmentedChips
        label="Modo de leitura"
        options={FLOW_OPTIONS}
        value={readingFlow}
        onChange={onReadingFlowChange}
      />

      {/* Brightness slider */}
      <View style={{ gap: spacing.xs }}>
        <View style={styles.rowHeader}>
          <LumeText variant="labelMd" color="onSurfaceVariant">
            Brilho
          </LumeText>
          <LumeText variant="monoSm" color="onSurfaceVariant">
            {`${brightnessPercent}%`}
          </LumeText>
        </View>
        <LumeSlider
          min={40}
          max={100}
          step={5}
          value={brightnessPercent}
          accessibilityLabel="Brilho da leitura"
          onValueChange={(pct) => onBrightnessChange(pct / 100)}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    maxHeight: 340,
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
  chipRow: {
    flexDirection: 'row',
  },
  chip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
