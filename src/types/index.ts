// Domain types shared across the app.
//
// Conventions (see AGENTS.md):
// - Money amounts are integers in minor units, never floats.
// - Due dates are date-only strings `YYYY-MM-DD` interpreted in local time.
// - Technical timestamps (`created_at`, export date) are ISO 8601 UTC strings.

/** A calendar date without a time, formatted `YYYY-MM-DD`, in local time. */
export type DateOnly = string;

/** ISO 4217 currency code (for example `EUR`, `USD`). */
export type CurrencyCode = string;

export type PaymentMethod =
  | 'bank_transfer'
  | 'direct_debit'
  | 'apple_pay'
  | 'credit_card'
  | 'paypal'
  | 'cash'
  | 'other';

/** Number of days before the due date a reminder fires. `0` means same day. */
export type ReminderDays = 0 | 1 | 3 | 7;

export type FrequencyKind =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'twice_monthly';

/**
 * A recurrence rule. `every` is the interval multiplier:
 * `{ kind: 'weekly', every: 2 }` is every two weeks, `{ kind: 'monthly', every: 3 }`
 * is quarterly, `{ kind: 'yearly', every: 1 }` is annual. `every` is ignored for
 * `twice_monthly` (always `1`).
 */
export interface Frequency {
  kind: FrequencyKind;
  every: number;
}

export interface Subscription {
  id: number;
  name: string;
  /** Amount in the subscription's own currency, in minor units. */
  amountMinor: number;
  currency: CurrencyCode;
  categoryId: number | null;
  frequency: Frequency;
  firstDueDate: DateOnly;
  lastDueDate: DateOnly | null;
  /** Relative path within the app document directory, for example `icons/1.png`. */
  iconPath: string | null;
  paymentMethod: PaymentMethod;
  notes: string | null;
  url: string | null;
  reminder: ReminderDays | null;
  freeTrial: boolean;
  paused: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A new subscription, before it has an id or timestamps. */
export type NewSubscription = Omit<
  Subscription,
  'id' | 'createdAt' | 'updatedAt'
>;

export interface Category {
  id: number;
  name: string;
  /** Hex color, for example `#FF9500`. */
  color: string;
  /** SF Symbol name, or null when the category has no icon. */
  symbol: string | null;
  isCustom: boolean;
  sortOrder: number;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  /** Primary display currency; totals are converted into it. */
  defaultCurrency: CurrencyCode;
  theme: ThemePreference;
  defaultReminder: ReminderDays | null;
  notificationsEnabled: boolean;
  appLockEnabled: boolean;
}

/**
 * A manual exchange rate: `1` unit of `fromCurrency` equals `rate` units of
 * `toCurrency` (the main currency). Entered by the user, never fetched.
 */
export interface ExchangeRate {
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  rate: number;
}
