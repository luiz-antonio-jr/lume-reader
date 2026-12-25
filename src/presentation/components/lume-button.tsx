import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/presentation/theme/theme-context';
import { LumeText } from './lume-text';

export type LumeButtonVariant = 'primary' | 'secondary' | 'icon' | 'withIcon' | 'ghost';

export interface LumeButtonProps {
  readonly variant?: LumeButtonVariant;
  readonly label?: string;
  readonly accessibilityLabel: string;
  readonly icon?: ReactNode;
  readonly iconPosition?: 'left' | 'right';
  readonly active?: boolean;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  readonly testID?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly onPress?: () => void;
}

export function LumeButton({
  variant = 'primary',
  label,
  accessibilityLabel,
  icon,
  iconPosition = 'left',
  active = false,
  loading = false,
  disabled = false,
  testID,
  style,
  onPress,
}: LumeButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const isDisabled = disabled || loading;

  const getContainerBackground = (pressed: boolean): string => {
    switch (variant) {
      case 'primary':
        return pressed ? colors.primaryContainer : colors.primary;
      case 'secondary':
        return pressed ? colors.surfaceContainerHigh : colors.surfaceContainerLow;
      case 'icon':
        if (active) {
          return colors.surfaceVariant;
        }
        return pressed ? colors.surfaceContainer : 'transparent';
      case 'withIcon':
      case 'ghost':
        if (active) {
          return colors.surfaceVariant;
        }
        return pressed ? colors.surfaceContainer : 'transparent';
    }
  };

  const getTextColor = (): 'onPrimary' | 'primary' | 'onSurface' | 'onSurfaceVariant' => {
    if (variant === 'primary') {
      return 'onPrimary';
    }
    if (active) {
      return 'primary';
    }
    if (variant === 'ghost') {
      return 'onSurfaceVariant';
    }
    return 'onSurface';
  };

  const textColorKey = getTextColor();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading, selected: active }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: radius.default,
          backgroundColor: getContainerBackground(pressed),
          opacity: disabled ? 0.45 : 1,
        },
        variant === 'primary' && {
          paddingHorizontal: spacing.md,
          paddingVertical: 12,
          gap: spacing.sm,
        },
        variant === 'secondary' && {
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          gap: spacing.sm,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        variant === 'icon' && styles.iconButton,
        (variant === 'withIcon' || variant === 'ghost') && {
          paddingHorizontal: spacing.sm,
          paddingVertical: 6,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[textColorKey]} size="small" />
      ) : (
        <>
          {iconPosition === 'left' ? icon : null}
          {label ? (
            <LumeText
              variant={variant === 'primary' ? 'labelLg' : 'labelMd'}
              color={textColorKey}
            >
              {label}
            </LumeText>
          ) : null}
          {iconPosition === 'right' ? icon : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  iconButton: {
    width: 40,
    height: 40,
  },
});
