import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/constants/theme';
import { updateSubscription } from '@/db/repositories/subscriptions';
import { rebuildNotificationsFromDb } from '@/features/notifications/notifications';
import { SubscriptionForm } from '@/features/subscriptions/components/SubscriptionForm';
import { useSubscription } from '@/features/subscriptions/hooks/use-subscriptions';
import { iconSource, saveIconToDocuments } from '@/features/subscriptions/icons';
import { draftToNewSubscription } from '@/features/subscriptions/logic/validate';
import type { SubscriptionDraft } from '@/features/subscriptions/logic/validate';
import type { Subscription } from '@/types';

function toInitial(subscription: Subscription): Partial<SubscriptionDraft> {
  return {
    name: subscription.name,
    amountMinor: subscription.amountMinor,
    currency: subscription.currency,
    categoryId: subscription.categoryId,
    frequency: subscription.frequency,
    firstDueDate: subscription.firstDueDate,
    lastDueDate: subscription.lastDueDate,
    iconUri: iconSource(subscription.iconPath),
    paymentMethod: subscription.paymentMethod,
    notes: subscription.notes ?? '',
    url: subscription.url ?? '',
    reminder: subscription.reminder,
    freeTrial: subscription.freeTrial,
  };
}

export default function EditSubscriptionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subscriptionId = Number(id);
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscription } = useSubscription(Number.isFinite(subscriptionId) ? subscriptionId : null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(draft: SubscriptionDraft) {
    if (!subscription) return;
    setSubmitting(true);
    try {
      const sub = draftToNewSubscription(draft);
      const previousIconUri = iconSource(subscription.iconPath);
      let iconPath = subscription.iconPath;
      if (draft.iconUri && draft.iconUri !== previousIconUri) {
        iconPath = await saveIconToDocuments(draft.iconUri, subscription.id);
      }
      await updateSubscription(db, subscription.id, { ...sub, iconPath });
      await rebuildNotificationsFromDb(db);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.back()}>
          <Text style={[styles.cancel, { color: colors.accent }]}>Annuler</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Modifier</Text>
        <View style={styles.headerRight} />
      </View>

      {subscription ? (
        <SubscriptionForm
          initial={toInitial(subscription)}
          submitLabel="Enregistrer"
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  cancel: {
    fontSize: 17,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
  },
  headerRight: {
    width: 64,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
