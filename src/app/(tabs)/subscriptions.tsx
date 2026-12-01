import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/constants/theme';
import { SubscriptionIcon } from '@/features/subscriptions/components/SubscriptionIcon';
import { useCategories, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import { formatDateOnlyShort, todayLocal } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { nextOccurrence } from '@/lib/recurrence';
import type { Category, Subscription } from '@/types';

function SubscriptionRow({
  subscription,
  category,
}: {
  subscription: Subscription;
  category?: Category;
}) {
  const { colors } = useTheme();
  const next = subscription.paused
    ? null
    : nextOccurrence(
        subscription.frequency,
        subscription.firstDueDate,
        subscription.lastDueDate,
        todayLocal(),
      );
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/subscription/${subscription.id}`)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <SubscriptionIcon subscription={subscription} category={category} size={44} />
      <View style={styles.rowText}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {subscription.name}
        </Text>
        <Text style={[styles.category, { color: colors.secondaryText }]} numberOfLines={1}>
          {category?.name ?? 'Sans catégorie'}
        </Text>
      </View>
      <View style={styles.rowAmount}>
        <Text style={[styles.amount, { color: colors.text }]}>
          {formatAmount(subscription.amountMinor, subscription.currency)}
        </Text>
        {next ? (
          <Text style={[styles.nextDue, { color: colors.secondaryText }]}>
            {formatDateOnlyShort(next)}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
    </Pressable>
  );
}

export default function SubscriptionsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscriptions, refresh } = useSubscriptions();
  const { categories } = useCategories();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const categoryById = new Map(categories.map((category) => [category.id, category]));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={subscriptions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + spacing.lg },
          subscriptions.length === 0 && styles.listEmpty,
        ]}
        ListHeaderComponent={
          <Text style={[styles.screenTitle, { color: colors.text }]}>Abonnements</Text>
        }
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucun abonnement. Touchez « + » pour en ajouter un.
          </Text>
        }
        renderItem={({ item }) => (
          <SubscriptionRow
            subscription={item}
            category={item.categoryId != null ? categoryById.get(item.categoryId) : undefined}
          />
        )}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ajouter un abonnement"
        onPress={() => router.push('/subscription/new')}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.accent,
            opacity: pressed ? 0.8 : 1,
            bottom: insets.bottom + 64,
          },
        ]}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 34,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl * 3,
    gap: spacing.sm,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  empty: {
    textAlign: 'center',
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '500',
  },
  category: {
    fontSize: 13,
  },
  amount: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  rowAmount: {
    alignItems: 'flex-end',
    gap: 2,
  },
  nextDue: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  chevron: {
    fontSize: 20,
  },
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -30,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '400',
  },
});
