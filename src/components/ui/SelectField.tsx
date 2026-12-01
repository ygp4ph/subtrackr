import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';

export interface SelectOption {
  label: string;
  value: string;
  color?: string;
  subtitle?: string;
}

interface SelectFieldProps {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  error?: string;
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Sélectionner',
  searchable = false,
  error,
}: SelectFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((option) => option.value === value);
  const displayValue = selected ? selected.label : placeholder;

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(q) || option.subtitle?.toLowerCase().includes(q),
    );
  }, [options, query]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    setQuery('');
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.danger : colors.separator,
          },
        ]}
      >
        {selected?.color ? (
          <View style={[styles.dot, { backgroundColor: selected.color }]} />
        ) : null}
        <Text
          style={[
            styles.value,
            { color: selected ? colors.text : colors.secondaryText },
          ]}
        >
          {displayValue}
        </Text>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
      </Pressable>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{label}</Text>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)}>
              <Text style={[styles.close, { color: colors.accent }]}>Fermer</Text>
            </Pressable>
          </View>

          {searchable ? (
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher"
              placeholderTextColor={colors.secondaryText}
              autoFocus
              style={[
                styles.search,
                { backgroundColor: colors.card, color: colors.text },
              ]}
            />
          ) : null}

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => choose(item.value)}
                  style={[
                    styles.option,
                    { borderBottomColor: colors.separator },
                  ]}
                >
                  {item.color ? (
                    <View style={[styles.dot, { backgroundColor: item.color }]} />
                  ) : null}
                  <View style={styles.optionText}>
                    <Text style={[styles.optionLabel, { color: colors.text }]}>
                      {item.label}
                    </Text>
                    {item.subtitle ? (
                      <Text style={[styles.optionSubtitle, { color: colors.secondaryText }]}>
                        {item.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? (
                    <Text style={[styles.check, { color: colors.accent }]}>✓</Text>
                  ) : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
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
    gap: spacing.sm,
  },
  value: {
    flex: 1,
    fontSize: 17,
  },
  chevron: {
    fontSize: 20,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  error: {
    fontSize: 13,
  },
  sheet: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  close: {
    fontSize: 16,
    fontWeight: '600',
  },
  search: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 40,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionLabel: {
    flex: 1,
    fontSize: 17,
  },
  optionText: {
    flex: 1,
  },
  optionSubtitle: {
    fontSize: 13,
  },
  check: {
    fontSize: 17,
    fontWeight: '700',
  },
});
