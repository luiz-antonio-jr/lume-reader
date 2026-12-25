import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Commissioner_400Regular } from '@expo-google-fonts/commissioner/400Regular';
import { Commissioner_500Medium } from '@expo-google-fonts/commissioner/500Medium';
import { Commissioner_600SemiBold } from '@expo-google-fonts/commissioner/600SemiBold';
import { CrimsonPro_400Regular } from '@expo-google-fonts/crimson-pro/400Regular';
import { CrimsonPro_600SemiBold } from '@expo-google-fonts/crimson-pro/600SemiBold';
import { SplineSansMono_500Medium } from '@expo-google-fonts/spline-sans-mono/500Medium';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { ThemeMode } from '@/domain/entities/reader-preferences';
import { openAppDatabase } from '@/infrastructure/database/sqlite-client';
import {
  AppDependenciesProvider,
  createAppDependencies,
  type AppDependencies,
} from '@/infrastructure/di/container';
import { ThemeProvider, useTheme } from '@/presentation/theme/theme-context';

const FONT_TIMEOUT_MS = 4000;

function ThemedNavigation() {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.surface },
        }}
      />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    CrimsonPro_400Regular,
    CrimsonPro_600SemiBold,
    Commissioner_400Regular,
    Commissioner_500Medium,
    Commissioner_600SemiBold,
    SplineSansMono_500Medium,
  });

  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [dependencies, setDependencies] = useState<AppDependencies | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [initialThemeMode, setInitialThemeMode] = useState<ThemeMode>('system');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFontTimedOut(true);
    }, FONT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const db = await openAppDatabase();
        const deps = createAppDependencies(db);
        const prefs = await deps.getReaderPreferences.execute();
        if (!active) {
          return;
        }
        setInitialThemeMode(prefs.themeMode);
        setDependencies(deps);
      } catch (error) {
        if (!active) {
          return;
        }
        const message =
          error instanceof Error ? error.message : 'Erro desconhecido ao inicializar o banco local.';
        setBootstrapError(message);
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [retryCount]);

  const fontsReady = fontsLoaded || fontError !== null || fontTimedOut;
  const appReady = fontsReady && (dependencies !== null || bootstrapError !== null);

  useEffect(() => {
    if (appReady) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [appReady]);

  const handleThemeModeChange = useCallback(
    (mode: ThemeMode) => {
      if (dependencies) {
        void dependencies.updateReaderPreferences.execute({ themeMode: mode });
      }
    },
    [dependencies],
  );

  const handleRetry = useCallback(() => {
    setBootstrapError(null);
    setDependencies(null);
    setRetryCount((prev) => prev + 1);
  }, []);

  if (bootstrapError !== null) {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.errorTitle}>Não foi possível iniciar o Lume</Text>
        <Text style={styles.errorBody}>{bootstrapError}</Text>
        <Pressable accessibilityRole="button" onPress={handleRetry} style={styles.retryButton}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  if (!fontsReady || dependencies === null) {
    return (
      <View style={styles.stateScreen}>
        <ActivityIndicator size="small" color="#953414" />
        <Text style={styles.loadingText}>Iniciando Lume…</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppDependenciesProvider dependencies={dependencies}>
        <ThemeProvider
          initialThemeMode={initialThemeMode}
          onThemeModeChange={handleThemeModeChange}
        >
          <ThemedNavigation />
        </ThemeProvider>
      </AppDependenciesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stateScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDF9F3',
    paddingHorizontal: 24,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#57423C',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C18',
    textAlign: 'center',
  },
  errorBody: {
    fontSize: 14,
    color: '#57423C',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#953414',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
