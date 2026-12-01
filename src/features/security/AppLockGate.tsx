import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';
import { useSettingsManager } from '@/features/settings/hooks';

export function AppLockGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { settings, loaded } = useSettingsManager();
  const [unlocked, setUnlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const lockEnabled = loaded && settings.appLockEnabled;

  // Re-lock whenever the app leaves the foreground.
  useEffect(() => {
    if (!lockEnabled) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setUnlocked(false);
    });
    return () => subscription.remove();
  }, [lockEnabled]);

  // Authenticate while locked.
  useEffect(() => {
    if (!lockEnabled || unlocked) return;
    let cancelled = false;
    LocalAuthentication.authenticateAsync({
      promptMessage: 'Déverrouiller Subtrackr',
      fallbackLabel: 'Utiliser le code',
    })
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setUnlocked(true);
        } else if (result.error === 'user_cancel') {
          // Keep locked; the user can retry via the button.
        } else {
          // No biometrics available (or not supported, e.g. Expo Go): do not
          // lock the user out of their own data.
          setUnlocked(true);
        }
      })
      .catch(() => {
        if (!cancelled) setUnlocked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [lockEnabled, unlocked, attempt]);

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  if (!lockEnabled || unlocked) {
    return <>{children}</>;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Subtrackr</Text>
      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>Application verrouillée</Text>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={[styles.button, { backgroundColor: colors.accent }]}
      >
        <Text style={styles.buttonText}>Déverrouiller avec Face ID</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
  },
  error: {
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.lg,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
