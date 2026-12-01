import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';

import { useTheme } from '@/constants/theme';
import { ThemePreferenceProvider } from '@/features/settings/theme-provider';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/client';

function ThemedApp() {
  const { isDark } = useTheme();
  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="subscription/new"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen name="subscription/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="subscription/[id]/edit"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="day/[date]"
          options={{ presentation: 'formSheet', headerShown: false }}
        />
        <Stack.Screen name="settings/categories" options={{ title: 'Catégories' }} />
        <Stack.Screen name="settings/exchange-rates" options={{ title: 'Taux de change' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={null}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded} useSuspense>
        <ThemePreferenceProvider>
          <ThemedApp />
        </ThemePreferenceProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
