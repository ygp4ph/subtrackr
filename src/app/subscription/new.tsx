import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/constants/theme';
import { createSubscription, updateSubscription } from '@/db/repositories/subscriptions';
import { rebuildNotificationsFromDb } from '@/features/notifications/notifications';
import { SubscriptionForm } from '@/features/subscriptions/components/SubscriptionForm';
import { saveIconToDocuments } from '@/features/subscriptions/icons';
import { draftToNewSubscription } from '@/features/subscriptions/logic/validate';
import type { SubscriptionDraft } from '@/features/subscriptions/logic/validate';

export default function NewSubscriptionScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(draft: SubscriptionDraft) {
    setSubmitting(true);
    try {
      const subscription = draftToNewSubscription(draft);
      const created = await createSubscription(db, subscription);

      if (draft.iconUri) {
        const iconPath = await saveIconToDocuments(draft.iconUri, created.id);
        await updateSubscription(db, created.id, { ...subscription, iconPath });
      }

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
        <Text style={[styles.title, { color: colors.text }]}>Nouvel abonnement</Text>
        <View style={styles.headerRight} />
      </View>
      <SubscriptionForm submitLabel="Enregistrer" submitting={submitting} onSubmit={handleSubmit} />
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
});
