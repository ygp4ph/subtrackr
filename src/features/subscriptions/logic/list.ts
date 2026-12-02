// Pure filtering and sorting of the subscriptions list.

import { compareDateOnly } from '@/lib/dates';
import { nextOccurrence } from '@/lib/recurrence';
import type { DateOnly, PaymentMethod, Subscription } from '@/types';

export type SortOption = 'next_due' | 'name' | 'amount';
export type StatusFilter = 'all' | 'active' | 'paused';

export interface ListFilters {
  search: string;
  categoryId: number | null;
  paymentMethod: PaymentMethod | null;
  status: StatusFilter;
}

export function nextDueDate(subscription: Subscription, today: DateOnly): DateOnly | null {
  if (subscription.paused) return null;
  return nextOccurrence(
    subscription.frequency,
    subscription.firstDueDate,
    subscription.lastDueDate,
    today,
  );
}

export function filterSubscriptions(
  subscriptions: Subscription[],
  filters: ListFilters,
): Subscription[] {
  const query = filters.search.trim().toLowerCase();
  return subscriptions.filter((subscription) => {
    if (query && !subscription.name.toLowerCase().includes(query)) return false;
    if (filters.categoryId != null && subscription.categoryId !== filters.categoryId) return false;
    if (filters.paymentMethod != null && subscription.paymentMethod !== filters.paymentMethod) {
      return false;
    }
    if (filters.status === 'active' && subscription.paused) return false;
    if (filters.status === 'paused' && !subscription.paused) return false;
    return true;
  });
}

export function sortSubscriptions(
  subscriptions: Subscription[],
  sortBy: SortOption,
  today: DateOnly,
): Subscription[] {
  const sorted = [...subscriptions];

  if (sortBy === 'name') {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === 'amount') {
    sorted.sort((a, b) => b.amountMinor - a.amountMinor);
  } else {
    sorted.sort((a, b) => {
      const aNext = nextDueDate(a, today);
      const bNext = nextDueDate(b, today);
      if (aNext == null && bNext == null) return a.name.localeCompare(b.name);
      if (aNext == null) return 1;
      if (bNext == null) return -1;
      return compareDateOnly(aNext, bNext);
    });
  }

  return sorted;
}
