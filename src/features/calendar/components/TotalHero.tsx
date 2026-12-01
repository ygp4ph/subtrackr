import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';
import { formatMonthLabel } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import type { CurrencyCode } from '@/types';
import type { MonthTotals } from '../logic/calendar';

interface TotalHeroProps {
  year: number;
  month: number;
  totals: MonthTotals;
  mainCurrency: CurrencyCode;
}

export function TotalHero({ year, month, totals, mainCurrency }: TotalHeroProps) {
  const { colors } = useTheme();
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const missingLabel = totals.missingCurrencies.length
    ? `+ ${totals.missingCurrencies.join(', ')} non converti${
        totals.missingCurrencies.length > 1 ? 's' : ''
      }`
    : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Total du mois, toucher pour le détail par devise"
      onPress={() => setBreakdownOpen(true)}
      style={[styles.card, { backgroundColor: colors.card }]}
    >
      <Text style={[styles.monthLabel, { color: colors.secondaryText }]}>
        {formatMonthLabel(year, month)}
      </Text>

      <Text style={[styles.total, { color: colors.text }]}>
        {formatAmount(totals.converted, mainCurrency)}
      </Text>

      {missingLabel ? (
        <Text style={[styles.missing, { color: colors.secondaryText }]}>{missingLabel}</Text>
      ) : null}

      <Modal
        visible={breakdownOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setBreakdownOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {formatMonthLabel(year, month)}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => setBreakdownOpen(false)}>
              <Text style={[styles.close, { color: colors.accent }]}>Fermer</Text>
            </Pressable>
          </View>
          <View style={styles.breakdown}>
            {[...totals.byCurrency.entries()].map(([currency, minor]) => (
              <View
                key={currency}
                style={[styles.breakdownRow, { borderBottomColor: colors.separator }]}
              >
                <Text style={[styles.breakdownCurrency, { color: colors.text }]}>{currency}</Text>
                <Text style={[styles.breakdownAmount, { color: colors.text }]}>
                  {formatAmount(minor, currency)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  monthLabel: {
    fontSize: 14,
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  total: {
    fontSize: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  missing: {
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
  breakdown: {
    paddingHorizontal: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  breakdownCurrency: {
    fontSize: 17,
    fontWeight: '600',
  },
  breakdownAmount: {
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
});
