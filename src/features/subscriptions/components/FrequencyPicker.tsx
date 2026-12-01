import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CUSTOM_FREQUENCY_UNITS, FREQUENCY_PRESETS } from '@/constants/frequencies';
import { radius, spacing, useTheme } from '@/constants/theme';
import type { DateOnly, Frequency, FrequencyKind } from '@/types';
import { describeFrequency } from '../logic/frequency';

interface FrequencyPickerProps {
  value: Frequency;
  startDate: DateOnly;
  onChange: (frequency: Frequency) => void;
}

export function FrequencyPicker({ value, startDate, onChange }: FrequencyPickerProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customEvery, setCustomEvery] = useState('1');
  const [customUnit, setCustomUnit] = useState<FrequencyKind>('monthly');

  function select(frequency: Frequency) {
    onChange(frequency);
    setOpen(false);
    setShowCustom(false);
  }

  function confirmCustom() {
    const every = Math.max(1, Number.parseInt(customEvery, 10) || 1);
    select({ kind: customUnit, every });
  }

  const isPresetSelected = (preset: Frequency) =>
    preset.kind === value.kind &&
    (preset.kind === 'twice_monthly' || preset.every === value.every);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>Fréquence</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[styles.field, { backgroundColor: colors.card, borderColor: colors.separator }]}
      >
        <Text style={[styles.value, { color: colors.text }]}>
          {describeFrequency(value, startDate)}
        </Text>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Fréquence</Text>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)}>
              <Text style={[styles.close, { color: colors.accent }]}>Fermer</Text>
            </Pressable>
          </View>

          <View style={styles.list}>
            {FREQUENCY_PRESETS.map((preset) => (
              <Pressable
                key={preset.id}
                accessibilityRole="button"
                onPress={() => select(preset.frequency)}
                style={[styles.option, { borderBottomColor: colors.separator }]}
              >
                <Text style={[styles.optionLabel, { color: colors.text }]}>
                  {preset.label}
                </Text>
                {isPresetSelected(preset.frequency) ? (
                  <Text style={[styles.check, { color: colors.accent }]}>✓</Text>
                ) : null}
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={() => setShowCustom((v) => !v)}
              style={[styles.option, { borderBottomColor: colors.separator }]}
            >
              <Text style={[styles.optionLabel, { color: colors.accent }]}>
                {showCustom ? 'Personnalisé' : 'Personnalisé…'}
              </Text>
              <Text style={[styles.chevron, { color: colors.secondaryText }]}>
                {showCustom ? '⌄' : '›'}
              </Text>
            </Pressable>
          </View>

          {showCustom ? (
            <View style={styles.custom}>
              <TextInput
                value={customEvery}
                onChangeText={setCustomEvery}
                keyboardType="number-pad"
                placeholder="1"
                placeholderTextColor={colors.secondaryText}
                style={[
                  styles.customInput,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
              />
              <View style={styles.units}>
                {CUSTOM_FREQUENCY_UNITS.map((unit) => (
                  <Pressable
                    key={unit.value}
                    accessibilityRole="button"
                    onPress={() => setCustomUnit(unit.value)}
                    style={[
                      styles.unit,
                      {
                        backgroundColor:
                          customUnit === unit.value ? colors.accent : colors.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.unitText,
                        { color: customUnit === unit.value ? '#FFFFFF' : colors.text },
                      ]}
                    >
                      {unit.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={confirmCustom}
                style={[styles.confirm, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.confirmText}>Valider</Text>
              </Pressable>
            </View>
          ) : null}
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
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  value: {
    flex: 1,
    fontSize: 15,
  },
  chevron: {
    fontSize: 18,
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
  list: {
    paddingHorizontal: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionLabel: {
    fontSize: 17,
  },
  check: {
    fontSize: 17,
    fontWeight: '700',
  },
  custom: {
    padding: spacing.md,
    gap: spacing.md,
  },
  customInput: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 17,
    textAlign: 'center',
  },
  units: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  unit: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  unitText: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirm: {
    minHeight: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
