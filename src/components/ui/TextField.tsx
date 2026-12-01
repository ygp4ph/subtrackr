import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions, TextInputProps } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
}

export function TextField({ label, error, keyboardType, ...inputProps }: TextFieldProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.secondaryText}
        keyboardType={keyboardType}
        {...inputProps}
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            color: colors.text,
            borderColor: error ? colors.danger : colors.separator,
          },
        ]}
      />
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    fontSize: 13,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 17,
  },
  error: {
    fontSize: 13,
  },
});
