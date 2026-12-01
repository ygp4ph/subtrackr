import { useCallback } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/constants/theme';
import { paymentMethodLabel } from '@/constants/payment-methods';
import {
  deleteSubscription,
  duplicateSubscription,
  setSubscriptionPaused,
} from '@/db/repositories/subscriptions';
import { rebuildNotificationsFromDb } from '@/features/notifications/notifications';
import { SubscriptionIcon } from '@/features/subscriptions/components/SubscriptionIcon';
import { useCategories, useSubscription } from '@/features/subscriptions/hooks/use-subscriptions';
import { deleteIcon } from '@/features/subscriptions/icons';
import { describeFrequency } from '@/features/subscriptions/logic/frequency';
import { formatDateOnly, relativeDueDateLabel, todayLocal } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { nextOccurrence } from '@/lib/recurrence';
import type { ReminderDays } from '@/types';

const REMINDER_LABELS: Record<number, string> = {
  0: 'Le jour même',
  1: '1 jour avant',
  3: '3 jours avant',
  7: '7 jours avant',
};

function reminderLabel(reminder: ReminderDays | null): string {
  return reminder == null ? 'Aucun' : (REMINDER_LABELS[reminder] ?? '—');
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
      <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

export default function SubscriptionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subscriptionId = Number(id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscription, refresh } = useSubscription(Number.isFinite(subscriptionId) ? subscriptionId : null);
  const { categories } = useCategories();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const category = subscription?.categoryId != null
    ? categories.find((c) => c.id === subscription.categoryId)
    : undefined;

  if (!subscription) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.secondaryText }}>Chargement…</Text>
      </View>
    );
  }

  const next = subscription.paused
    ? null
    : nextOccurrence(
        subscription.frequency,
        subscription.firstDueDate,
        subscription.lastDueDate,
        todayLocal(),
      );
  const nextLabel = subscription.paused
    ? 'En pause'
    : next
      ? relativeDueDateLabel(todayLocal(), next)
      : subscription.lastDueDate
        ? 'Terminé'
        : 'Aucun';

  async function togglePause() {
    await setSubscriptionPaused(db, subscription!.id, !subscription!.paused);
    await rebuildNotificationsFromDb(db);
    await Haptics.selectionAsync();
    refresh();
  }

  async function duplicate() {
    const copy = await duplicateSubscription(db, subscription!.id);
    await rebuildNotificationsFromDb(db);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace(`/subscription/${copy.id}`);
  }

  function confirmDelete() {
    Alert.alert(
      'Supprimer cet abonnement ?',
      'Cette action est définitive et supprime également son icône.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            deleteIcon(subscription!.iconPath);
            await deleteSubscription(db, subscription!.id);
            await rebuildNotificationsFromDb(db);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
          <Text style={[styles.back, { color: colors.accent }]}>‹ Retour</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => router.push(`/subscription/${subscription.id}/edit`)}
        >
          <Text style={[styles.edit, { color: colors.accent }]}>Modifier</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <SubscriptionIcon subscription={subscription} category={category} size={72} />
          <Text style={[styles.name, { color: colors.text }]}>{subscription.name}</Text>
          {subscription.paused ? (
            <View style={[styles.pausedBadge, { backgroundColor: colors.separator }]}>
              <Text style={[styles.pausedText, { color: colors.secondaryText }]}>En pause</Text>
            </View>
          ) : null}
          <Text style={[styles.amount, { color: colors.text }]}>
            {formatAmount(subscription.amountMinor, subscription.currency)}
          </Text>
          <Text style={[styles.frequency, { color: colors.secondaryText }]}>
            {describeFrequency(subscription.frequency, subscription.firstDueDate)}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <InfoRow label="Prochain prélèvement" value={nextLabel} />
          <InfoRow label="Premier paiement" value={formatDateOnly(subscription.firstDueDate)} />
          <InfoRow
            label="Dernier paiement"
            value={subscription.lastDueDate ? formatDateOnly(subscription.lastDueDate) : 'Aucun'}
          />
          <InfoRow label="Catégorie" value={category?.name ?? 'Sans catégorie'} />
          <InfoRow label="Moyen de paiement" value={paymentMethodLabel(subscription.paymentMethod)} />
          <InfoRow label="Rappel" value={reminderLabel(subscription.reminder)} />
          {subscription.freeTrial ? <InfoRow label="Essai gratuit" value="Oui" /> : null}
          {subscription.url ? <InfoRow label="Site web" value={subscription.url} /> : null}
        </View>

        {subscription.notes ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.notesLabel, { color: colors.secondaryText }]}>Notes</Text>
            <Text style={[styles.notes, { color: colors.text }]}>{subscription.notes}</Text>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Pressable
            accessibilityRole="button"
            onPress={togglePause}
            style={({ pressed }) => [
              styles.actionRow,
              { borderBottomColor: colors.separator },
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={[styles.actionText, { color: colors.accent }]}>
              {subscription.paused ? 'Reprendre' : 'Mettre en pause'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={duplicate}
            style={({ pressed }) => [
              styles.actionRow,
              { borderBottomColor: colors.separator },
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={[styles.actionText, { color: colors.accent }]}>Dupliquer</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={({ pressed }) => [styles.actionRow, pressed && styles.actionPressed]}
          >
            <Text style={[styles.actionText, { color: colors.danger }]}>Supprimer</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  back: {
    fontSize: 17,
  },
  edit: {
    fontSize: 17,
    fontWeight: '600',
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
  },
  pausedBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  pausedText: {
    fontSize: 13,
    fontWeight: '600',
  },
  amount: {
    fontSize: 28,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  frequency: {
    fontSize: 14,
  },
  card: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  infoLabel: {
    fontSize: 15,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  notesLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  notes: {
    fontSize: 15,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  actionRow: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionText: {
    fontSize: 17,
    fontWeight: '500',
  },
  actionPressed: {
    opacity: 0.5,
  },
});
