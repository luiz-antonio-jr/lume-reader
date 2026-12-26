import { Image, StyleSheet, View } from 'react-native';
import { LumeText } from '@/presentation/components/lume-text';
import { useTheme } from '@/presentation/theme/theme-context';

export interface BookCoverThumbProps {
  readonly title: string;
  readonly coverUri: string | null;
  readonly size: 'row' | 'grid';
}

const EDITORIAL_TINTS = [
  { bg: '#FBDCD3', border: '#DEC0B8', ink: '#6E2610' },
  { bg: '#E8EED6', border: '#C9D3B0', ink: '#3F4C1E' },
  { bg: '#D8EEF2', border: '#B2D4DA', ink: '#004352' },
  { bg: '#FCECC9', border: '#E4CE9C', ink: '#6B4207' },
] as const;

function pickTint(title: string) {
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) {
    hash = (hash + title.charCodeAt(i)) % EDITORIAL_TINTS.length;
  }
  return EDITORIAL_TINTS[hash] ?? EDITORIAL_TINTS[0];
}

export function BookCoverThumb({ title, coverUri, size }: BookCoverThumbProps) {
  const { radius, colors } = useTheme();
  const dimensions = size === 'row' ? styles.rowSize : styles.gridSize;
  const tint = pickTint(title);

  if (coverUri) {
    return (
      <Image
        source={{ uri: coverUri }}
        resizeMode="cover"
        accessibilityLabel={`Capa de ${title}`}
        style={[
          dimensions,
          {
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        dimensions,
        styles.placeholder,
        {
          backgroundColor: tint.bg,
          borderColor: tint.border,
          borderRadius: radius.sm,
          padding: size === 'row' ? 6 : 12,
        },
      ]}
    >
      <View style={[styles.spineRule, { backgroundColor: tint.ink }]} />
      <LumeText
        variant={size === 'row' ? 'labelSm' : 'titleLgSerif'}
        numberOfLines={size === 'row' ? 3 : 4}
        style={{ color: tint.ink, textAlign: 'center' }}
      >
        {title}
      </LumeText>
    </View>
  );
}

const styles = StyleSheet.create({
  rowSize: {
    width: 44,
    height: 62,
    flexShrink: 0,
  },
  gridSize: {
    width: '100%',
    aspectRatio: 0.72,
  },
  placeholder: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    borderCurve: 'continuous',
  },
  spineRule: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    opacity: 0.35,
  },
});
