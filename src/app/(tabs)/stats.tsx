import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/constants/theme';
import { useExchangeRates } from '@/features/calendar/hooks';
import { useCalendarMonth } from '@/features/calendar/month-context';
import { PieChart } from '@/features/stats/components/PieChart';
import {
  computeStats,
  monthlyTotal,
  upcoming30DaysTotal,
} from '@/features/stats/logic/stats';
import type { StatsGrouping, StatsScope } from '@/features/stats/logic/stats';
import { useCategories, useSettings, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import { computePieSlices } from '@/lib/chart';
import { formatMonthLabel, todayLocal } from '@/lib/dates';
import { formatAmount } from '@/lib/money';

const SCOPE_OPTIONS: { value: StatsScope; label: string }[] = [
  { value: 'monthly', label: 'Mensuel' },
  { value: 'yearly', label: 'Annuel' },
  { value: 'month', label: 'Mois' },
];

const GROUPING_OPTIONS: { value: StatsGrouping; label: string }[] = [
  { value: 'category', label: 'Catégorie' },
  { value: 'payment_method', label: 'Paiement' },
];

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.muted }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && { backgroundColor: colors.card }]}
          >
            <Text
              style={[styles.segmentText, { color: active ? colors.text : colors.secondaryText }]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscriptions } = useSubscriptions();
  const { categories } = useCategories();
  const { settings } = useSettings();
  const rates = useExchangeRates(settings.defaultCurrency);
  const { year, month } = useCalendarMonth();

  const [scope, setScope] = useState<StatsScope>('monthly');
  const [grouping, setGrouping] = useState<StatsGrouping>('category');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const today = todayLocal();
  const monthArg = { year, month };

  const result = computeStats(
    subscriptions,
    categories,
    scope,
    grouping,
    settings.defaultCurrency,
    rates,
    monthArg,
  );
  const monthly = monthlyTotal(subscriptions, settings.defaultCurrency, rates);
  const upcoming = upcoming30DaysTotal(subscriptions, today, settings.defaultCurrency, rates);

  const slices = computePieSlices(
    result.entries.map((entry) => ({
      key: entry.key,
      label: entry.label,
      value: entry.value,
      color: entry.color,
    })),
  );

  const missing = [
    ...new Set([
      ...result.missingCurrencies,
      ...monthly.missingCurrencies,
      ...upcoming.missingCurrencies,
    ]),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl * 2 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Stats</Text>

        <Segmented options={SCOPE_OPTIONS} value={scope} onChange={setScope} />
        <Segmented options={GROUPING_OPTIONS} value={grouping} onChange={setGrouping} />

        {scope === 'month' ? (
          <Text style={[styles.monthLabel, { color: colors.secondaryText }]}>
            {formatMonthLabel(year, month)}
          </Text>
        ) : null}

        <View style={[styles.summary, { backgroundColor: colors.card }]}>
          <SummaryItem
            label="30 prochains jours"
            value={formatAmount(upcoming.total, settings.defaultCurrency)}
          />
          <SummaryItem
            label="Équivalent mensuel"
            value={formatAmount(monthly.total, settings.defaultCurrency)}
          />
          <SummaryItem
            label="Équivalent annuel"
            value={formatAmount(monthly.total * 12, settings.defaultCurrency)}
          />
        </View>

        {missing.length > 0 ? (
          <Text style={[styles.missing, { color: colors.secondaryText }]}>
            Taux de change manquant pour {missing.join(', ')} : abonnements exclus.
          </Text>
        ) : null}

        {slices.length > 0 ? (
          <>
            <PieChart
              slices={slices}
              total={result.total}
              mainCurrency={settings.defaultCurrency}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
            <View style={[styles.legend, { backgroundColor: colors.card }]}>
              {slices.map((slice, index) => (
                <Pressable
                  key={slice.key}
                  accessibilityRole="button"
                  onPress={() => setSelectedKey(selectedKey === slice.key ? null : slice.key)}
                  style={[
                    styles.legendRow,
                    index < slices.length - 1 && { borderBottomColor: colors.separator },
                  ]}
                >
                  <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
                  <Text style={[styles.legendLabel, { color: colors.text }]}>{slice.label}</Text>
                  <Text style={[styles.legendValue, { color: colors.secondaryText }]}>
                    {formatAmount(slice.value, settings.defaultCurrency)} ·{' '}
                    {Math.round(slice.percentage * 100)} %
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucune donnée à afficher. Ajoutez des abonnements.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: 2,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  monthLabel: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
  },
  summary: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    fontSize: 12,
  },
  missing: {
    fontSize: 13,
    textAlign: 'center',
  },
  legend: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    flex: 1,
    fontSize: 15,
  },
  legendValue: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    textAlign: 'center',
    fontSize: 15,
    marginTop: spacing.xl,
  },
});
