import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { paymentMethodLabel } from '@/constants/payment-methods';
import { spacing, useTheme } from '@/constants/theme';
import { occurrencesByDay } from '@/features/calendar/logic/calendar';
import { SubscriptionIcon } from '@/features/subscriptions/components/SubscriptionIcon';
import { useCategories, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import { formatDateOnly, parseDateOnly } from '@/lib/dates';
import { formatAmount, sumByCurrency } from '@/lib/money';
import type { Category } from '@/types';

export default function DaySheet() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscriptions } = useSubscriptions();
  const { categories } = useCategories();

  const categoryById = useMemo(
    () => new Map<number, Category>(categories.map((category) => [category.id, category])),
    [categories],
  );

  const parts = date ? parseDateOnly(date) : null;
  const due = useMemo(() => {
    if (!parts) return [];
    return occurrencesByDay(subscriptions, parts.year, parts.month)[date] ?? [];
  }, [subscriptions, date, parts]);

  const totals = sumByCurrency(
    due.map((subscription) => ({
      currency: subscription.currency,
      amountMinor: subscription.amountMinor,
    })),
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={[styles.title, { color: colors.text }]}>
          {parts ? formatDateOnly(date) : 'Jour'}
        </Text>
      </View>

      <View style={styles.totals}>
        {[...totals.entries()].map(([currency, minor]) => (
          <Text key={currency} style={[styles.total, { color: colors.secondaryText }]}>
            {formatAmount(minor, currency)}
          </Text>
        ))}
      </View>

      <FlatList
        data={due}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucun prélèvement ce jour-là.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/subscription/${item.id}`)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <SubscriptionIcon
              subscription={item}
              category={item.categoryId != null ? categoryById.get(item.categoryId) : undefined}
              size={44}
            />
            <View style={styles.rowInfo}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.meta, { color: colors.secondaryText }]} numberOfLines={1}>
                {item.categoryId != null ? (categoryById.get(item.categoryId)?.name ?? '') : ''}
                {item.categoryId != null ? ' · ' : ''}
                {paymentMethodLabel(item.paymentMethod)}
              </Text>
            </View>
            <Text style={[styles.amount, { color: colors.text }]}>
              {formatAmount(item.amountMinor, item.currency)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  totals: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  total: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  list: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  empty: {
    textAlign: 'center',
    fontSize: 15,
    paddingVertical: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '600',
  },
  meta: {
    fontSize: 13,
  },
  amount: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
});
