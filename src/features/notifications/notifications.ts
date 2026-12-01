// Local notification scheduling for subscription reminders.
//
// Occurrences are computed on the fly and we schedule only the nearest few per
// subscription (iOS caps pending notifications at 64). The queue is rebuilt on
// every create/edit/pause/delete and on app start.

import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSettings } from '@/db/repositories/settings';
import { listSubscriptions } from '@/db/repositories/subscriptions';
import { addDays, parseDateOnly, todayLocal } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { generateOccurrences } from '@/lib/recurrence';
import type { Subscription } from '@/types';

const REMINDER_HOUR = 9;
const OCCURRENCES_PER_SUBSCRIPTION = 4;
const MAX_PENDING = 60;

export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function isGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  return status.granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (isGranted(current)) return true;
  const result = await Notifications.requestPermissionsAsync();
  return isGranted(result);
}

function reminderDate(occurrence: string, reminderDays: number): Date | null {
  const date = addDays(occurrence, -reminderDays);
  const { year, month, day } = parseDateOnly(date)!;
  const trigger = new Date(year, month - 1, day, REMINDER_HOUR, 0, 0);
  return trigger.getTime() > Date.now() ? trigger : null;
}

async function scheduleSubscription(
  subscription: Subscription,
  today: string,
): Promise<number> {
  if (subscription.paused || subscription.reminder == null) return 0;

  const occurrences = generateOccurrences({
    frequency: subscription.frequency,
    firstDueDate: subscription.firstDueDate,
    lastDueDate: subscription.lastDueDate,
    from: today,
    to: addDays(today, 365),
  }).slice(0, OCCURRENCES_PER_SUBSCRIPTION);

  let count = 0;
  for (const occurrence of occurrences) {
    const date = reminderDate(occurrence, subscription.reminder);
    if (!date) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: subscription.name,
        body: `Prélèvement de ${formatAmount(subscription.amountMinor, subscription.currency)}`,
        data: { subscriptionId: subscription.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
    count += 1;
  }
  return count;
}

export async function rebuildNotifications(
  subscriptions: Subscription[],
  notificationsEnabled: boolean,
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!notificationsEnabled) return;

  const today = todayLocal();
  let scheduled = 0;
  for (const subscription of subscriptions) {
    scheduled += await scheduleSubscription(subscription, today);
    if (scheduled >= MAX_PENDING) break;
  }
}

/** Convenience wrapper that reads subscriptions + settings from the DB. */
export async function rebuildNotificationsFromDb(db: SQLiteDatabase): Promise<void> {
  const [subscriptions, settings] = await Promise.all([
    listSubscriptions(db),
    getSettings(db),
  ]);
  await rebuildNotifications(subscriptions, settings.notificationsEnabled);
}
