import { Pressable, StyleSheet, Text } from 'react-native';
import type { ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
}

export function Button({ title, onPress, variant = 'primary', disabled, style }: ButtonProps) {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';

  const backgroundColor = disabled
    ? colors.separator
    : isPrimary
      ? colors.accent
      : isDanger
        ? colors.danger
        : 'transparent';

  const textColor = disabled
    ? colors.secondaryText
    : isPrimary || isDanger
      ? '#FFFFFF'
      : colors.accent;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor,
          borderColor: isPrimary || isDanger ? 'transparent' : colors.accent,
          borderWidth: isPrimary || isDanger ? 0 : 1,
          opacity: pressed && !disabled ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  text: {
    fontSize: 17,
    fontWeight: '600',
  },
});
