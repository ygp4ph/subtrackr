import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/constants/theme';
import { useCategories, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import { formatAmount } from '@/lib/money';
import type { Subscription } from '@/types';

function SubscriptionRow({
  subscription,
  color,
}: {
  subscription: Subscription;
  color?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.card }]}>
      <View style={[styles.dot, { backgroundColor: color ?? colors.separator }]} />
      <Text style={[styles.name, { color: colors.text }]}>{subscription.name}</Text>
      <Text style={[styles.amount, { color: colors.secondaryText }]}>
        {formatAmount(subscription.amountMinor, subscription.currency)}
      </Text>
    </View>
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

  const colorById = new Map(categories.map((category) => [category.id, category.color]));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={subscriptions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          subscriptions.length === 0 && styles.listEmpty,
        ]}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucun abonnement. Touchez « + » pour en ajouter un.
          </Text>
        }
        renderItem={({ item }) => (
          <SubscriptionRow
            subscription={item}
            color={item.categoryId != null ? colorById.get(item.categoryId) : undefined}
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
  listContent: {
    padding: spacing.md,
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
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  name: {
    flex: 1,
    fontSize: 17,
  },
  amount: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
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
