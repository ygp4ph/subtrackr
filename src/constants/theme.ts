import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import type { ThemePreference } from '@/types';

export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  secondaryText: string;
  separator: string;
  accent: string;
  danger: string;
  muted: string;
}

export const lightColors: ThemeColors = {
  background: '#F2F2F7',
  card: '#FFFFFF',
  text: '#000000',
  secondaryText: '#6E6E73',
  separator: '#E5E5EA',
  accent: '#0A84FF',
  danger: '#FF3B30',
  muted: '#F2F2F7',
};

export const darkColors: ThemeColors = {
  background: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondaryText: '#98989D',
  separator: '#38383A',
  accent: '#0A84FF',
  danger: '#FF453A',
  muted: '#1C1C1E',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  preference: 'system',
  setPreference: () => {},
});

export function useThemePreference(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const scheme = useColorScheme();
  const { preference } = useContext(ThemeContext);
  const isDark = preference === 'system' ? scheme === 'dark' : preference === 'dark';
  return { colors: isDark ? darkColors : lightColors, isDark };
}
