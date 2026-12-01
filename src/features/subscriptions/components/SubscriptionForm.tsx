import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { PickerField } from '@/components/ui/PickerField';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { CURRENCIES } from '@/constants/currencies';
import { PAYMENT_METHODS } from '@/constants/payment-methods';
import { spacing, useTheme } from '@/constants/theme';
import { todayLocal } from '@/lib/dates';
import type { DateOnly, Frequency, PaymentMethod, ReminderDays } from '@/types';

import { useCategories, useSettings } from '../hooks/use-subscriptions';
import { parseAmountToMinor, minorToAmountText } from '../logic/amount';
import { validateDraft } from '../logic/validate';
import type { DraftErrors, SubscriptionDraft } from '../logic/validate';
import { DateField } from './DateField';
import { FrequencyPicker } from './FrequencyPicker';
import { IconPicker } from './IconPicker';

const REMINDER_OPTIONS = [
  { label: 'Aucun', value: '' },
  { label: 'Le jour même', value: '0' },
  { label: '1 jour avant', value: '1' },
  { label: '3 jours avant', value: '3' },
  { label: '7 jours avant', value: '7' },
];

type FormValues = Omit<SubscriptionDraft, 'amountMinor'> & { amountText: string };

export interface SubscriptionFormProps {
  initial?: Partial<SubscriptionDraft>;
  submitLabel: string;
  submitting?: boolean;
  onSubmit: (draft: SubscriptionDraft) => void | Promise<void>;
}

function buildInitial(
  initial: Partial<SubscriptionDraft> | undefined,
  defaultCurrency: string,
): FormValues {
  const currency = initial?.currency ?? defaultCurrency;
  return {
    name: initial?.name ?? '',
    currency,
    categoryId: initial?.categoryId ?? null,
    frequency: initial?.frequency ?? { kind: 'monthly', every: 1 },
    firstDueDate: initial?.firstDueDate ?? todayLocal(),
    lastDueDate: initial?.lastDueDate ?? null,
    iconUri: initial?.iconUri ?? null,
    paymentMethod: initial?.paymentMethod ?? 'bank_transfer',
    notes: initial?.notes ?? '',
    url: initial?.url ?? '',
    reminder: initial?.reminder ?? null,
    freeTrial: initial?.freeTrial ?? false,
    amountText:
      initial?.amountMinor != null
        ? minorToAmountText(initial.amountMinor, currency)
        : '',
  };
}

export function SubscriptionForm({
  initial,
  submitLabel,
  submitting = false,
  onSubmit,
}: SubscriptionFormProps) {
  const { categories, loaded: categoriesLoaded } = useCategories();
  const { settings, loaded: settingsLoaded } = useSettings();

  if (!categoriesLoaded || !settingsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SubscriptionFormInner
      initial={initial}
      submitLabel={submitLabel}
      submitting={submitting}
      onSubmit={onSubmit}
      categories={categories}
      defaultCurrency={settings.defaultCurrency}
    />
  );
}

interface InnerProps extends SubscriptionFormProps {
  categories: { id: number; name: string; color: string }[];
  defaultCurrency: string;
}

function SubscriptionFormInner({
  initial,
  submitLabel,
  submitting,
  onSubmit,
  categories,
  defaultCurrency,
}: InnerProps) {
  const { colors } = useTheme();
  const [values, setValues] = useState<FormValues>(() => buildInitial(initial, defaultCurrency));
  const [errors, setErrors] = useState<DraftErrors>({});

  function update(patch: Partial<FormValues>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  function handleSubmit() {
    const { amountText, ...rest } = values;
    const draft: SubscriptionDraft = {
      ...rest,
      amountMinor: parseAmountToMinor(amountText, values.currency),
    };
    const nextErrors = validateDraft(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    void onSubmit(draft);
  }

  const categoryOptions = categories.map((category) => ({
    label: category.name,
    value: String(category.id),
    color: category.color,
  }));
  const currencyOptions = CURRENCIES.map((currency) => ({
    label: `${currency.code} · ${currency.name}`,
    value: currency.code,
  }));
  const paymentOptions = PAYMENT_METHODS.map((method) => ({
    label: method.label,
    value: method.value,
  }));

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
      >
        <IconPicker uri={values.iconUri} onChange={(uri) => update({ iconUri: uri })} />

        <TextField
          label="Nom"
          value={values.name}
          onChangeText={(name) => update({ name })}
          placeholder="Netflix"
          error={errors.name}
        />

        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              label="Montant"
              value={values.amountText}
              onChangeText={(amountText) => update({ amountText })}
              placeholder="9,99"
              keyboardType="decimal-pad"
              error={errors.amount}
            />
          </View>
          <View style={styles.currencyColumn}>
            <PickerField
              label="Devise"
              value={values.currency}
              options={currencyOptions}
              onChange={(currency) => update({ currency })}
            />
          </View>
        </View>

        <SelectField
          label="Catégorie"
          value={values.categoryId == null ? null : String(values.categoryId)}
          options={categoryOptions}
          onChange={(value) => update({ categoryId: Number(value) })}
          placeholder="Choisir une catégorie"
          error={errors.category}
        />

        <FrequencyPicker
          value={values.frequency}
          startDate={values.firstDueDate}
          onChange={(frequency: Frequency) => update({ frequency })}
        />

        <DateField
          label="Premier paiement"
          value={values.firstDueDate}
          onChange={(firstDueDate: DateOnly) => update({ firstDueDate })}
        />

        <DateField
          label="Dernier paiement"
          value={values.lastDueDate}
          onChange={(lastDueDate: DateOnly) => update({ lastDueDate })}
          onClear={() => update({ lastDueDate: null })}
        />

        <SelectField
          label="Moyen de paiement"
          value={values.paymentMethod}
          options={paymentOptions}
          onChange={(paymentMethod) => update({ paymentMethod: paymentMethod as PaymentMethod })}
        />

        <PickerField
          label="Rappel"
          value={values.reminder == null ? '' : String(values.reminder)}
          options={REMINDER_OPTIONS}
          onChange={(value) =>
            update({ reminder: value === '' ? null : (Number(value) as ReminderDays) })
          }
        />

        <TextField
          label="Site web"
          value={values.url}
          onChangeText={(url) => update({ url })}
          placeholder="https://"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TextField
          label="Notes"
          value={values.notes}
          onChangeText={(notes) => update({ notes })}
          placeholder="Notes personnelles"
          multiline
        />

        <View style={styles.switchRow}>
          <Text style={[styles.switchLabel, { color: colors.text }]}>Essai gratuit</Text>
          <Switch
            value={values.freeTrial}
            onValueChange={(freeTrial) => update({ freeTrial })}
          />
        </View>

        <Button
          title={submitLabel}
          onPress={handleSubmit}
          disabled={submitting}
          style={styles.submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  currencyColumn: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  switchLabel: {
    fontSize: 17,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
