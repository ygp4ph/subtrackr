import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';

export interface PickerOption {
  label: string;
  value: string;
}

interface PickerFieldProps {
  label: string;
  value: string | null;
  options: PickerOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * A native iOS wheel picker that unfolds inline, like the date field. Used for
 * short-to-medium option lists (currency, reminder).
 */
export function PickerField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Sélectionner',
}: PickerFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const selected = options.find((option) => option.value === value);
  const display = selected ? selected.label : placeholder;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((current) => !current)}
        style={[styles.field, { backgroundColor: colors.card, borderColor: colors.separator }]}
      >
        <Text style={[styles.value, { color: selected ? colors.text : colors.secondaryText }]}>
          {display}
        </Text>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>{open ? '⌄' : '›'}</Text>
      </Pressable>

      {open ? (
        <Picker
          selectedValue={value ?? ''}
          onValueChange={(itemValue) => onChange(String(itemValue))}
          style={styles.picker}
          itemStyle={{ color: colors.text, fontSize: 18 }}
        >
          {options.map((option) => (
            <Picker.Item
              key={option.value}
              label={option.label}
              value={option.value}
              color={colors.text}
            />
          ))}
        </Picker>
      ) : null}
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
  field: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  value: {
    fontSize: 17,
  },
  chevron: {
    fontSize: 18,
  },
  picker: {
    height: 180,
  },
});
