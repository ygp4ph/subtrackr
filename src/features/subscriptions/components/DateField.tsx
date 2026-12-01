import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { dateOnlyToDate, isValidDateOnly, toDateOnly } from '@/lib/dates';
import type { DateOnly } from '@/types';
import { radius, spacing, useTheme } from '@/constants/theme';

interface DateFieldProps {
  label: string;
  value: DateOnly | null;
  onChange: (value: DateOnly) => void;
  onClear?: () => void;
}

function formatDate(dateOnly: DateOnly): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateOnlyToDate(dateOnly));
}

export function DateField({ label, value, onChange, onClear }: DateFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const pickerDate = value && isValidDateOnly(value) ? dateOnlyToDate(value) : new Date();

  function handleChange(date: Date) {
    onChange(toDateOnly(date.getFullYear(), date.getMonth() + 1, date.getDate()));
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((v) => !v)}
        style={[styles.field, { backgroundColor: colors.card, borderColor: colors.separator }]}
      >
        <Text style={[styles.value, { color: value ? colors.text : colors.secondaryText }]}>
          {value ? formatDate(value) : 'Aucune'}
        </Text>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>
          {open ? '⌄' : '›'}
        </Text>
      </Pressable>

      {open ? (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="spinner"
            locale="fr-FR"
            onValueChange={(_event, date) => handleChange(date)}
          />
          {onClear && value ? (
            <Pressable accessibilityRole="button" onPress={onClear} style={styles.clear}>
              <Text style={[styles.clearText, { color: colors.danger }]}>Effacer la date</Text>
            </Pressable>
          ) : null}
        </View>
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
  pickerContainer: {
    alignItems: 'center',
  },
  clear: {
    paddingVertical: spacing.xs,
  },
  clearText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
