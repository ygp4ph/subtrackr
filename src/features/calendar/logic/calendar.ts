// Pure calendar logic: month grid, per-day occurrences, month totals
// (with currency conversion), past/upcoming split and next payment.

import {
  addDays,
  compareDateOnly,
  daysInMonth,
  parseDateOnly,
  toDateOnly,
  weekdayIndex,
} from '@/lib/dates';
import { convertToMain } from '@/lib/money';
import type { ExchangeRates } from '@/lib/money';
import { generateOccurrences, nextOccurrence } from '@/lib/recurrence';
import type { CurrencyCode, DateOnly, Subscription } from '@/types';

export interface MonthRange {
  from: DateOnly;
  to: DateOnly;
}

export function monthRange(year: number, month: number): MonthRange {
  return {
    from: toDateOnly(year, month, 1),
    to: toDateOnly(year, month, daysInMonth(year, month)),
  };
}

export interface CalendarDay {
  date: DateOnly;
  day: number;
  isCurrentMonth: boolean;
}

/**
 * A Monday-first grid covering exactly the weeks that intersect the month:
 * from the Monday on/before the 1st to the Sunday on/after the last day.
 */
export function monthGrid(year: number, month: number): CalendarDay[] {
  const first = toDateOnly(year, month, 1);
  const last = toDateOnly(year, month, daysInMonth(year, month));
  const start = addDays(first, -weekdayIndex(first));
  const end = addDays(last, 6 - weekdayIndex(last));

  const days: CalendarDay[] = [];
  for (let i = 0; ; i++) {
    const date = addDays(start, i);
    if (compareDateOnly(date, end) > 0) break;
    const parts = parseDateOnly(date)!;
    days.push({
      date,
      day: parts.day,
      isCurrentMonth: parts.year === year && parts.month === month,
    });
  }
  return days;
}

export type OccurrencesByDay = Record<DateOnly, Subscription[]>;

/** Active subscriptions due on each day of the month. */
export function occurrencesByDay(
  subscriptions: Subscription[],
  year: number,
  month: number,
): OccurrencesByDay {
  const { from, to } = monthRange(year, month);
  const result: OccurrencesByDay = {};
  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    const dates = generateOccurrences({
      frequency: subscription.frequency,
      firstDueDate: subscription.firstDueDate,
      lastDueDate: subscription.lastDueDate,
      from,
      to,
    });
    for (const date of dates) {
      (result[date] ??= []).push(subscription);
    }
  }
  return result;
}

export interface MonthTotals {
  byCurrency: Map<CurrencyCode, number>;
  /** Sum in the main currency of everything convertible (missing rates excluded). */
  converted: number;
  /** Currencies (other than the main one) whose rate is missing. */
  missingCurrencies: CurrencyCode[];
}

export function monthTotals(
  subscriptions: Subscription[],
  year: number,
  month: number,
  mainCurrency: CurrencyCode,
  rates: ExchangeRates,
): MonthTotals {
  const { from, to } = monthRange(year, month);
  const byCurrency = new Map<CurrencyCode, number>();
  const missing = new Set<CurrencyCode>();
  let converted = 0;

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    const count = generateOccurrences({
      frequency: subscription.frequency,
      firstDueDate: subscription.firstDueDate,
      lastDueDate: subscription.lastDueDate,
      from,
      to,
    }).length;
    if (count === 0) continue;

    const totalMinor = subscription.amountMinor * count;
    byCurrency.set(subscription.currency, (byCurrency.get(subscription.currency) ?? 0) + totalMinor);

    if (subscription.currency === mainCurrency) {
      converted += totalMinor;
    } else {
      const value = convertToMain(totalMinor, subscription.currency, mainCurrency, rates);
      if (value == null) missing.add(subscription.currency);
      else converted += value;
    }
  }

  return { byCurrency, converted, missingCurrencies: [...missing] };
}

export interface PastUpcoming {
  past: number;
  upcoming: number;
}

/** Amounts already due (before `today`) vs still to come, converted to the main currency. */
export function pastUpcomingSplit(
  subscriptions: Subscription[],
  year: number,
  month: number,
  today: DateOnly,
  mainCurrency: CurrencyCode,
  rates: ExchangeRates,
): PastUpcoming {
  const { from, to } = monthRange(year, month);
  let past = 0;
  let upcoming = 0;

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    for (const date of generateOccurrences({
      frequency: subscription.frequency,
      firstDueDate: subscription.firstDueDate,
      lastDueDate: subscription.lastDueDate,
      from,
      to,
    })) {
      const value = convertToMain(
        subscription.amountMinor,
        subscription.currency,
        mainCurrency,
        rates,
      );
      if (value == null) continue;
      if (compareDateOnly(date, today) < 0) past += value;
      else upcoming += value;
    }
  }

  return { past, upcoming };
}

export interface NextPayment {
  date: DateOnly;
  /** Subscriptions due that day, sorted by amount descending then name. */
  subscriptions: Subscription[];
}

/** The earliest upcoming occurrence across all active subscriptions, or null. */
export function nextPayments(
  subscriptions: Subscription[],
  today: DateOnly,
): NextPayment | null {
  let date: DateOnly | null = null;
  let due: Subscription[] = [];

  for (const subscription of subscriptions) {
    if (subscription.paused) continue;
    const next = nextOccurrence(
      subscription.frequency,
      subscription.firstDueDate,
      subscription.lastDueDate,
      today,
    );
    if (!next) continue;
    if (date == null || compareDateOnly(next, date) < 0) {
      date = next;
      due = [subscription];
    } else if (compareDateOnly(next, date) === 0) {
      due.push(subscription);
    }
  }

  if (!date) return null;
  due.sort((a, b) => b.amountMinor - a.amountMinor || a.name.localeCompare(b.name));
  return { date, subscriptions: due };
}
