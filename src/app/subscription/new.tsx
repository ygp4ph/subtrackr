import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';

import { createSubscription, updateSubscription } from '@/db/repositories/subscriptions';
import { SubscriptionForm } from '@/features/subscriptions/components/SubscriptionForm';
import { saveIconToDocuments } from '@/features/subscriptions/icons';
import { draftToNewSubscription } from '@/features/subscriptions/logic/validate';
import type { SubscriptionDraft } from '@/features/subscriptions/logic/validate';

export default function NewSubscriptionScreen() {
  const db = useSQLiteContext();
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

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } finally {
      setSubmitting(false);
    }
  }

  return <SubscriptionForm submitLabel="Enregistrer" submitting={submitting} onSubmit={handleSubmit} />;
}
