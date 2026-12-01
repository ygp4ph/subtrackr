import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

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
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={[styles.back, { color: colors.accent }]}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {parts ? formatDateOnly(date) : 'Jour'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={due}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          totals.size > 0 ? (
            <View style={styles.totals}>
              {[...totals.entries()].map(([currency, minor]) => (
                <Text key={currency} style={[styles.total, { color: colors.secondaryText }]}>
                  {formatAmount(minor, currency)}
                </Text>
              ))}
            </View>
          ) : undefined
        }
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
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    zIndex: 1,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
  },
  back: {
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '400',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 32,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  totals: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  total: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    textAlign: 'center',
    fontSize: 15,
    marginTop: spacing.xl * 2,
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
