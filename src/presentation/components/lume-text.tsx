import { Text, type TextProps } from 'react-native';
import { useTheme } from '@/presentation/theme/theme-context';
import type { LumeColors, TypographyVariant } from '@/presentation/theme/tokens';

export interface LumeTextProps extends TextProps {
  readonly variant?: TypographyVariant;
  readonly color?: keyof LumeColors;
}

export function LumeText({
  variant = 'bodyMd',
  color = 'onSurface',
  style,
  ...props
}: LumeTextProps) {
  const { typography, colors } = useTheme();
  return <Text style={[typography[variant], { color: colors[color] }, style]} {...props} />;
}
