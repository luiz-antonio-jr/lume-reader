import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme } from 'react-native';
import {
  resolveColorScheme,
  type ResolvedColorScheme,
  type ThemeMode,
} from '@/domain/entities/reader-preferences';
import {
  colorPalettes,
  highlightPalettes,
  motion,
  radius,
  spacing,
  typography,
  type HighlightPalette,
  type LumeColors,
} from './tokens';

export interface ThemeContextValue {
  readonly colors: LumeColors;
  readonly highlightColors: HighlightPalette;
  readonly isDark: boolean;
  readonly colorScheme: ResolvedColorScheme;
  readonly themeMode: ThemeMode;
  readonly setThemeMode: (mode: ThemeMode) => void;
  readonly spacing: typeof spacing;
  readonly radius: typeof radius;
  readonly typography: typeof typography;
  readonly motion: typeof motion;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps extends PropsWithChildren {
  readonly initialThemeMode?: ThemeMode;
  readonly onThemeModeChange?: (mode: ThemeMode) => void;
}

export function ThemeProvider({
  initialThemeMode = 'system',
  onThemeModeChange,
  children,
}: ThemeProviderProps) {
  const deviceScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialThemeMode);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      setThemeModeState(mode);
      onThemeModeChange?.(mode);
    },
    [onThemeModeChange],
  );

  const value = useMemo<ThemeContextValue>(() => {
    const colorScheme = resolveColorScheme(themeMode, deviceScheme);
    return {
      colors: colorPalettes[colorScheme],
      highlightColors: highlightPalettes[colorScheme],
      isDark: colorScheme === 'dark',
      colorScheme,
      themeMode,
      setThemeMode,
      spacing,
      radius,
      typography,
      motion,
    };
  }, [deviceScheme, themeMode, setThemeMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}
