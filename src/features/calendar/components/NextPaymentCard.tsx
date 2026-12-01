import { Pressable, StyleSheet, Text, View } from 'react-native';

import { paymentMethodLabel } from '@/constants/payment-methods';
import { radius, spacing, useTheme } from '@/constants/theme';
import { relativeDueDateLabel } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { SubscriptionIcon } from '@/features/subscriptions/components/SubscriptionIcon';
import type { Category, DateOnly, Subscription } from '@/types';
import type { NextPayment } from '../logic/calendar';

interface NextPaymentCardProps {
  next: NextPayment | null;
  today: DateOnly;
  categoryById: Map<number, Category>;
  onPressSubscription: (subscription: Subscription) => void;
  onPressOthers: (date: DateOnly) => void;
}

export function NextPaymentCard({
  next,
  today,
  categoryById,
  onPressSubscription,
  onPressOthers,
}: NextPaymentCardProps) {
  const { colors } = useTheme();

  if (!next) {
    return (
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>Prochain prélèvement</Text>
        <Text style={[styles.empty, { color: colors.secondaryText }]}>
          Aucun prélèvement à venir. Ajoutez un abonnement pour commencer.
        </Text>
      </View>
    );
  }

  const [first, ...rest] = next.subscriptions;

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>Prochain prélèvement</Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => onPressSubscription(first)}
        style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
      >
        <SubscriptionIcon
          subscription={first}
          category={first.categoryId != null ? categoryById.get(first.categoryId) : undefined}
          size={44}
        />
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {first.name}
          </Text>
          <Text style={[styles.meta, { color: colors.secondaryText }]} numberOfLines={1}>
            {formatAmount(first.amountMinor, first.currency)} · {paymentMethodLabel(first.paymentMethod)}
          </Text>
        </View>
        <Text style={[styles.date, { color: colors.text }]}>{relativeDueDateLabel(today, next.date)}</Text>
      </Pressable>

      {rest.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onPressOthers(next.date)}
          hitSlop={8}
          style={styles.others}
        >
          <Text style={[styles.othersText, { color: colors.accent }]}>
            +{rest.length} autre{rest.length > 1 ? 's' : ''}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  empty: {
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  info: {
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
  date: {
    fontSize: 13,
    textAlign: 'right',
    flexShrink: 1,
  },
  others: {
    alignSelf: 'flex-start',
  },
  othersText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
