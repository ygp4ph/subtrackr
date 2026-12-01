// Form validation (French error messages).

import type {
  CurrencyCode,
  DateOnly,
  Frequency,
  NewSubscription,
  PaymentMethod,
  ReminderDays,
} from '@/types';

export interface SubscriptionDraft {
  name: string;
  amountMinor: number | null;
  currency: CurrencyCode;
  categoryId: number | null;
  frequency: Frequency;
  firstDueDate: DateOnly;
  lastDueDate: DateOnly | null;
  iconUri: string | null;
  paymentMethod: PaymentMethod;
  notes: string;
  url: string;
  reminder: ReminderDays | null;
  freeTrial: boolean;
}

export interface DraftErrors {
  name?: string;
  amount?: string;
  category?: string;
}

export function validateDraft(draft: SubscriptionDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.name.trim()) errors.name = 'Le nom est requis.';
  if (draft.amountMinor == null || draft.amountMinor <= 0) {
    errors.amount = 'Saisissez un montant valide.';
  }
  if (draft.categoryId == null) errors.category = 'Choisissez une catégorie.';
  return errors;
}

/**
 * Maps a validated draft to a `NewSubscription`. `iconUri` is the not-yet
 * persisted local image; it is not part of `NewSubscription` (icons are stored
 * under `iconPath` after being copied to the document directory).
 */
export function draftToNewSubscription(draft: SubscriptionDraft): NewSubscription {
  return {
    name: draft.name.trim(),
    amountMinor: draft.amountMinor ?? 0,
    currency: draft.currency,
    categoryId: draft.categoryId,
    frequency: draft.frequency,
    firstDueDate: draft.firstDueDate,
    lastDueDate: draft.lastDueDate,
    iconPath: null,
    paymentMethod: draft.paymentMethod,
    notes: draft.notes.trim() || null,
    url: draft.url.trim() || null,
    reminder: draft.reminder,
    freeTrial: draft.freeTrial,
    paused: false,
  };
}
