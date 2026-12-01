// Occurrence generation. Occurrences are computed on the fly from the first due
// date as the anchor (never chained from the previous occurrence). When the
// anchor day does not exist in a month (for example the 31st), the last day of
// that month is used, and the anchor day is restored once it exists again.

import type { DateOnly, Frequency } from '@/types';
import {
  addDays,
  addMonthsClamped,
  compareDateOnly,
  daysInMonth,
  diffInDays,
  parseDateOnly,
  toDateOnly,
} from './dates';

export interface OccurrenceOptions {
  frequency: Frequency;
  firstDueDate: DateOnly;
  /** Occurrences after this date (inclusive bound) are not generated. */
  lastDueDate?: DateOnly | null;
  /** Start of the window to return, inclusive. */
  from: DateOnly;
  /** End of the window to return, inclusive. */
  to: DateOnly;
}

function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

/**
 * All occurrences in `[from, to]`, ascending and de-duplicated, respecting the
 * optional last due date. `frequency.every` is clamped to at least 1.
 */
export function generateOccurrences(options: OccurrenceOptions): DateOnly[] {
  const { frequency, firstDueDate, from, to } = options;
  const every = Math.max(1, frequency.every);
  const end =
    options.lastDueDate && compareDateOnly(options.lastDueDate, to) < 0
      ? options.lastDueDate
      : to;

  if (compareDateOnly(firstDueDate, end) > 0) return [];
  if (compareDateOnly(from, end) > 0) return [];

  const result: DateOnly[] = [];

  if (frequency.kind === 'daily' || frequency.kind === 'weekly') {
    const step = frequency.kind === 'daily' ? every : every * 7;
    let k =
      compareDateOnly(firstDueDate, from) <= 0
        ? Math.ceil(diffInDays(firstDueDate, from) / step)
        : 0;
    if (k < 0) k = 0;
    for (;; k++) {
      const date = addDays(firstDueDate, k * step);
      if (compareDateOnly(date, end) > 0) break;
      result.push(date);
    }
    return result;
  }

  if (frequency.kind === 'monthly' || frequency.kind === 'yearly') {
    const monthsPer = frequency.kind === 'monthly' ? every : every * 12;
    const anchor = parseDateOnly(firstDueDate)!;
    const target = parseDateOnly(from)!;
    const monthDiff = (target.year - anchor.year) * 12 + (target.month - anchor.month);
    let k = Math.max(0, Math.floor(monthDiff / monthsPer) - 1);
    for (;; k++) {
      const date = addMonthsClamped(firstDueDate, k * monthsPer);
      if (compareDateOnly(date, end) > 0) break;
      if (compareDateOnly(date, from) >= 0) result.push(date);
    }
    return result;
  }

  // twice_monthly: two day-of-month anchors per month, the anchor day and the
  // anchor day + 15, both clamped to the month's length.
  const anchor = parseDateOnly(firstDueDate)!;
  const target = parseDateOnly(from)!;
  const monthDiff = (target.year - anchor.year) * 12 + (target.month - anchor.month);
  let m = Math.max(0, monthDiff - 1);
  for (;; m++) {
    const ym = shiftMonth(anchor.year, anchor.month, m);
    const dim = daysInMonth(ym.year, ym.month);
    const d1 = Math.min(anchor.day, dim);
    const d2 = Math.min(anchor.day + 15, dim);
    const dates = [toDateOnly(ym.year, ym.month, d1)];
    if (d2 !== d1) dates.push(toDateOnly(ym.year, ym.month, d2));
    for (const date of dates) {
      if (compareDateOnly(date, end) > 0) return result;
      if (compareDateOnly(date, from) >= 0) result.push(date);
    }
  }
}

/**
 * First occurrence on or after `from`, or null when there is none (past the
 * optional last due date). Computed without generating a bounded window.
 */
export function nextOccurrence(
  frequency: Frequency,
  firstDueDate: DateOnly,
  lastDueDate: DateOnly | null,
  from: DateOnly,
): DateOnly | null {
  const every = Math.max(1, frequency.every);
  let candidate: DateOnly | null = null;

  if (frequency.kind === 'daily' || frequency.kind === 'weekly') {
    const step = frequency.kind === 'daily' ? every : every * 7;
    let k =
      compareDateOnly(firstDueDate, from) <= 0
        ? Math.ceil(diffInDays(firstDueDate, from) / step)
        : 0;
    if (k < 0) k = 0;
    candidate = addDays(firstDueDate, k * step);
  } else if (frequency.kind === 'monthly' || frequency.kind === 'yearly') {
    const monthsPer = frequency.kind === 'monthly' ? every : every * 12;
    const anchor = parseDateOnly(firstDueDate)!;
    const target = parseDateOnly(from)!;
    const monthDiff = (target.year - anchor.year) * 12 + (target.month - anchor.month);
    let k = Math.max(0, Math.floor(monthDiff / monthsPer) - 1);
    for (;; k++) {
      const date = addMonthsClamped(firstDueDate, k * monthsPer);
      if (compareDateOnly(date, from) >= 0) {
        candidate = date;
        break;
      }
    }
  } else {
    const anchor = parseDateOnly(firstDueDate)!;
    const target = parseDateOnly(from)!;
    const monthDiff = (target.year - anchor.year) * 12 + (target.month - anchor.month);
    let m = Math.max(0, monthDiff - 1);
    for (;; m++) {
      const ym = shiftMonth(anchor.year, anchor.month, m);
      const dim = daysInMonth(ym.year, ym.month);
      const d1 = Math.min(anchor.day, dim);
      const d2 = Math.min(anchor.day + 15, dim);
      for (const date of [toDateOnly(ym.year, ym.month, d1), toDateOnly(ym.year, ym.month, d2)]) {
        if (compareDateOnly(date, from) >= 0) {
          candidate = date;
          break;
        }
      }
      if (candidate) break;
    }
  }

  if (candidate && lastDueDate && compareDateOnly(candidate, lastDueDate) > 0) {
    return null;
  }
  return candidate;
}
