// Stats aggregations: monthly equivalent, yearly, upcoming 30 days, and
// grouping by category or payment method. Amounts are converted to the main
// currency; subscriptions with a missing rate are excluded and reported.

import { paymentMethodLabel } from '@/constants/payment-methods';
import { monthRange } from '@/features/calendar/logic/calendar';
import { addDays } from '@/lib/dates';
import { convertToMain } from '@/lib/money';
import type { ExchangeRates } from '@/lib/money';
import { generateOccurrences } from '@/lib/recurrence';
import type { Category, CurrencyCode, DateOnly, PaymentMethod, Subscription } from '@/types';

const DAYS_PER_YEAR = 365.25;
const MONTHS_PER_YEAR = 12;
const WEEKS_PER_YEAR = DAYS_PER_YEAR / 7;

export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  bank_transfer: '#0A84FF',
  direct_debit: '#30D158',
  apple_pay: '#FF2D55',
  credit_card: '#FF9F0A',
  paypal: '#5E5CE6',
  cash: '#34C759',
  other: '#8E8E93',
};

/** Average monthly cost of a subscription, in its own currency (minor units). */
export function monthlyEquivalentMinor(subscription: Subscription): number {
  const { kind, every } = subscription.frequency;
  const n = Math.max(1, every);
  const amount = subscription.amountMinor;
  switch (kind) {
    case 'daily':
      return (amount * DAYS_PER_YEAR) / MONTHS_PER_YEAR / n;
    case 'weekly':
      return (amount * WEEKS_PER_YEAR) / MONTHS_PER_YEAR / n;
    case 'monthly':
      return amount / n;
    case 'yearly':
      return amount / (MONTHS_PER_YEAR * n);
    case 'twice_monthly':
      return amount * 2;
  }
}

export type StatsScope = 'monthly' | 'yearly' | 'month';
export type StatsGrouping = 'category' | 'payment_method';

export interface StatsEntry {
  key: string;
  label: string;
  color: string;
  value: number;
}

export interface StatsResult {
  entries: StatsEntry[];
  total: number;
  missingCurrencies: CurrencyCode[];
}

function scopeAmountMinor(
  subscription: Subscription,
  scope: StatsScope,
  month: { year: number; month: number } | undefined,
): number {
  if (scope === 'monthly') return monthlyEquivalentMinor(subscription);
  if (scope === 'yearly') return monthlyEquivalentMinor(subscription) * MONTHS_PER_YEAR;
  if (!month) return 0;
  const { from, to } = monthRange(month.year, month.month);
  const count = generateOccurrences({
    frequency: subscription.frequency,
    firstDueDate: subscription.firstDueDate,
    lastDueDate: subscription.lastDueDate,
    from,
    to,
  }).length;
  return subscription.amountMinor * count;
}

export function computeStats(
  subscriptions: Subscription[],
  categories: Category[],
  scope: StatsScope,
  grouping: StatsGrouping,
  mainCurrency: CurrencyCode,
  rates: ExchangeRates,
  month?: { year: number; month: number },
): StatsResult {
  const buckets = new Map<string, StatsEntry>();
  const missing = new Set<CurrencyCode>();
  let total = 0;

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;

    const raw = scopeAmountMinor(subscription, scope, month);
    if (raw === 0) continue;

    let value: number | null;
    if (subscription.currency === mainCurrency) {
      value = Math.round(raw);
    } else {
      value = convertToMain(raw, subscription.currency, mainCurrency, rates);
    }
    if (value == null) {
      missing.add(subscription.currency);
      continue;
    }

    total += value;

    const key =
      grouping === 'category'
        ? `c:${subscription.categoryId ?? 'none'}`
        : `p:${subscription.paymentMethod}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      if (grouping === 'category') {
        const category = categories.find((c) => c.id === subscription.categoryId);
        bucket = {
          key,
          label: category?.name ?? 'Sans catégorie',
          color: category?.color ?? '#8E8E93',
          value: 0,
        };
      } else {
        bucket = {
          key,
          label: paymentMethodLabel(subscription.paymentMethod),
          color: PAYMENT_METHOD_COLORS[subscription.paymentMethod],
          value: 0,
        };
      }
      buckets.set(key, bucket);
    }
    bucket.value += value;
  }

  const entries = [...buckets.values()].sort((a, b) => b.value - a.value);
  return { entries, total, missingCurrencies: [...missing] };
}

export interface UpcomingTotal {
  total: number;
  missingCurrencies: CurrencyCode[];
}

/** Total monthly-equivalent cost across all active subscriptions, in the main currency. */
export function monthlyTotal(
  subscriptions: Subscription[],
  mainCurrency: CurrencyCode,
  rates: ExchangeRates,
): UpcomingTotal {
  const missing = new Set<CurrencyCode>();
  let total = 0;

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    const raw = monthlyEquivalentMinor(subscription);
    let value: number | null;
    if (subscription.currency === mainCurrency) value = Math.round(raw);
    else value = convertToMain(raw, subscription.currency, mainCurrency, rates);

    if (value == null) missing.add(subscription.currency);
    else total += value;
  }

  return { total, missingCurrencies: [...missing] };
}

/** Sum of everything due in the next 30 days (today included), in the main currency. */
export function upcoming30DaysTotal(
  subscriptions: Subscription[],
  today: DateOnly,
  mainCurrency: CurrencyCode,
  rates: ExchangeRates,
): UpcomingTotal {
  const to = addDays(today, 29);
  const missing = new Set<CurrencyCode>();
  let total = 0;

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    const count = generateOccurrences({
      frequency: subscription.frequency,
      firstDueDate: subscription.firstDueDate,
      lastDueDate: subscription.lastDueDate,
      from: today,
      to,
    }).length;
    if (count === 0) continue;

    const amount = subscription.amountMinor * count;
    let value: number | null;
    if (subscription.currency === mainCurrency) value = amount;
    else value = convertToMain(amount, subscription.currency, mainCurrency, rates);

    if (value == null) missing.add(subscription.currency);
    else total += value;
  }

  return { total, missingCurrencies: [...missing] };
}
