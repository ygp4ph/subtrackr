import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SelectField } from '@/components/ui/SelectField';
import { CURRENCIES } from '@/constants/currencies';
import { radius, spacing, useTheme } from '@/constants/theme';
import { deleteExchangeRate, listExchangeRates, setExchangeRate } from '@/db/repositories/exchange-rates';
import { useSettings } from '@/features/subscriptions/hooks/use-subscriptions';
import { useFocusEffect } from 'expo-router';
import type { CurrencyCode } from '@/types';

export default function ExchangeRatesScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const mainCurrency = settings.defaultCurrency;

  const [rates, setRates] = useState<{ fromCurrency: string; rate: number }[]>([]);
  const [open, setOpen] = useState(false);
  const [fromCurrency, setFromCurrency] = useState<string | null>(null);
  const [rateText, setRateText] = useState('');

  const refresh = useCallback(() => {
    listExchangeRates(db).then((rows) =>
      setRates(
        rows
          .filter((row) => row.toCurrency === mainCurrency)
          .map((row) => ({ fromCurrency: row.fromCurrency, rate: row.rate })),
      ),
    );
  }, [db, mainCurrency]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  function openAdd() {
    setFromCurrency(null);
    setRateText('');
    setOpen(true);
  }

  async function save() {
    if (!fromCurrency) return;
    const rate = Number(rateText.replace(',', '.'));
    if (!Number.isFinite(rate) || rate <= 0) return;
    await setExchangeRate(db, fromCurrency, mainCurrency, rate);
    setOpen(false);
    refresh();
  }

  function remove(from: CurrencyCode) {
    void deleteExchangeRate(db, from, mainCurrency).then(refresh);
  }

  const currencyOptions = CURRENCIES.filter((c) => c.code !== mainCurrency).map((c) => ({
    label: c.code,
    value: c.code,
    subtitle: c.name,
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      >
        <Text style={[styles.hint, { color: colors.secondaryText }]}>
          Devise principale : <Text style={{ fontWeight: '700' }}>{mainCurrency}</Text>. Saisissez le
          taux de chaque devise (1 unité = X {mainCurrency}).
        </Text>

        {rates.map((rate) => (
          <View key={rate.fromCurrency} style={[styles.row, { backgroundColor: colors.card }]}>
            <Text style={[styles.currency, { color: colors.text }]}>
              1 {rate.fromCurrency} = {String(rate.rate).replace('.', ',')} {mainCurrency}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => remove(rate.fromCurrency)}
              hitSlop={8}
            >
              <Text style={[styles.remove, { color: colors.danger }]}>Supprimer</Text>
            </Pressable>
          </View>
        ))}

        {rates.length === 0 ? (
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucun taux saisi. Touchez « + » pour en ajouter un.
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={openAdd}
          style={[styles.add, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.addText}>+ Ajouter un taux</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Ajouter un taux</Text>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)}>
              <Text style={[styles.close, { color: colors.accent }]}>Fermer</Text>
            </Pressable>
          </View>

          <View style={styles.sheetBody}>
            <SelectField
              label="Devise"
              value={fromCurrency}
              options={currencyOptions}
              onChange={setFromCurrency}
              placeholder="Choisir une devise"
              searchable
            />
            <View style={styles.rateField}>
              <Text style={[styles.rateLabel, { color: colors.secondaryText }]}>Taux</Text>
              <TextInput
                value={rateText}
                onChangeText={setRateText}
                keyboardType="decimal-pad"
                placeholder="0,92"
                placeholderTextColor={colors.secondaryText}
                style={[
                  styles.rateInput,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
              />
              <Text style={[styles.rateUnit, { color: colors.secondaryText }]}>{mainCurrency}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={save}
              style={[styles.save, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.saveText}>Enregistrer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.sm,
  },
  hint: {
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  currency: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  remove: {
    fontSize: 15,
    fontWeight: '600',
  },
  empty: {
    textAlign: 'center',
    fontSize: 14,
    paddingVertical: spacing.md,
  },
  add: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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
  sheetBody: {
    padding: spacing.md,
    gap: spacing.md,
  },
  rateField: {
    gap: spacing.xs,
  },
  rateLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  rateInput: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 17,
  },
  rateUnit: {
    fontSize: 13,
  },
  save: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
