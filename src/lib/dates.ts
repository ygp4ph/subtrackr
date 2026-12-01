// Date-only helpers, fully pure where possible.
//
// All computations use exact civil (proleptic Gregorian) calendar arithmetic on
// `YYYY-MM-DD` strings, never millisecond math: a day is a calendar day, not
// 86 400 000 ms, so daylight-saving transitions are handled correctly by
// construction. `Date` is only used to format labels with `Intl` (local time).

import type { DateOnly } from '@/types';

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  // April, June, September, November have 30 days.
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/** Parses `YYYY-MM-DD`, returning null when malformed or not a real date. */
export function parseDateOnly(value: string): DateParts | null {
  const match = DATE_ONLY_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isValidDateOnly(value: string): boolean {
  return parseDateOnly(value) !== null;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDateOnly(year: number, month: number, day: number): DateOnly {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Converts a date to a day ordinal (number of days since 1970-01-01), using
 * Howard Hinnant's `days_from_civil` algorithm. Exact for all dates.
 */
export function dateToOrdinal(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor((y >= 0 ? y : y - 399) / 400);
  const yoe = y - era * 400; // [0, 399]
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Inverse of {@link dateToOrdinal}: converts an ordinal back to a date. */
export function ordinalToDate(ordinal: number): DateParts {
  const z = ordinal + 719468;
  const era = Math.floor((z >= 0 ? z : z - 146096) / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const year = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  return { year: year + (month <= 2 ? 1 : 0), month, day };
}

function ordinalOf(dateOnly: DateOnly): number {
  const parts = parseDateOnly(dateOnly);
  if (!parts) throw new Error(`Invalid date: ${dateOnly}`);
  return dateToOrdinal(parts.year, parts.month, parts.day);
}

/** Adds a number of calendar days (may be negative) to a date-only value. */
export function addDays(dateOnly: DateOnly, days: number): DateOnly {
  const p = ordinalToDate(ordinalOf(dateOnly) + days);
  return toDateOnly(p.year, p.month, p.day);
}

/** Whole days from `from` to `to` (`to - from`). */
export function diffInDays(from: DateOnly, to: DateOnly): number {
  return ordinalOf(to) - ordinalOf(from);
}

/**
 * Adds whole months to a date, clamping the day to the target month's length.
 * `2023-01-31` + 1 month -> `2023-02-28`.
 */
export function addMonthsClamped(dateOnly: DateOnly, months: number): DateOnly {
  const { year, month, day } = parseDateOnly(dateOnly)!;
  const total = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(total / 12);
  const targetMonth = (total % 12) + 1;
  const dim = daysInMonth(targetYear, targetMonth);
  return toDateOnly(targetYear, targetMonth, Math.min(day, dim));
}

/** -1, 0 or 1 comparing two date-only values chronologically. */
export function compareDateOnly(a: DateOnly, b: DateOnly): number {
  return ordinalOf(a) - ordinalOf(b);
}

/** True when `date` is within `[from, to]`, inclusive. */
export function isWithinRange(date: DateOnly, from: DateOnly, to: DateOnly): boolean {
  return compareDateOnly(date, from) >= 0 && compareDateOnly(date, to) <= 0;
}

/** Current local date as `YYYY-MM-DD`. Kept separate so pure code stays testable. */
export function todayLocal(): DateOnly {
  const now = new Date();
  return toDateOnly(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// --- French label formatting -------------------------------------------------

/**
 * Builds a local-time `Date` from a date-only value. Used only for `Intl`
 * formatting; never for arithmetic. Local construction avoids a UTC shift.
 */
export function dateOnlyToDate(dateOnly: DateOnly): Date {
  const { year, month, day } = parseDateOnly(dateOnly)!;
  return new Date(year, month - 1, day);
}

/** Formats a date-only value as "5 mars 2027" in French. */
export function formatDateOnly(dateOnly: DateOnly): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateOnlyToDate(dateOnly));
}

/** Formats a date-only value as "dd/mm" (for example "05/03"). */
export function formatDateOnlyShort(dateOnly: DateOnly): string {
  const { month, day } = parseDateOnly(dateOnly)!;
  return `${pad2(day)}/${pad2(month)}`;
}

/** Day of the week, 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(dateOnly: DateOnly): number {
  const { year, month, day } = parseDateOnly(dateOnly)!;
  const ordinal = dateToOrdinal(year, month, day);
  return (((ordinal + 3) % 7) + 7) % 7;
}

/** Formats a month as "Décembre 2026" in French (capitalized). */
export function formatMonthLabel(year: number, month: number): string {
  const label = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatWith(options: Intl.DateTimeFormatOptions, date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', options).format(date);
}

function weekdayLower(date: Date): string {
  return formatWith({ weekday: 'long' }, date);
}

function dayMonth(date: Date): string {
  return formatWith({ day: 'numeric', month: 'long' }, date);
}

function dayMonthYear(date: Date): string {
  return formatWith({ day: 'numeric', month: 'long', year: 'numeric' }, date);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function sameYear(a: DateOnly, b: DateOnly): boolean {
  return parseDateOnly(a)!.year === parseDateOnly(b)!.year;
}

/**
 * Human French label for a due date relative to today, always including the
 * exact date so the information is never ambiguous. Pure: takes `today` and
 * `dueDate` explicitly (no hidden `new Date()`).
 *
 * - 0 days: "Aujourd'hui, mardi 2 décembre"
 * - 1 day:  "Demain, mardi 2 décembre"
 * - 2 days: "Après-demain, mardi 2 décembre"
 * - 3-6 days: "Dans 4 jours, vendredi 2 décembre"
 * - 7+ days, same year: "Lundi 14 décembre"
 * - 7+ days, other year: "Vendredi 8 janvier 2027"
 *
 * Past dates (negative diff) fall back to the exact date, with the year when
 * it differs from today's year.
 */
export function relativeDueDateLabel(today: DateOnly, dueDate: DateOnly): string {
  const diff = diffInDays(today, dueDate);
  const date = dateOnlyToDate(dueDate);
  const weekday = weekdayLower(date);
  const weekdayAndDayMonth = `${weekday} ${dayMonth(date)}`;

  if (diff === 0) return `Aujourd'hui, ${weekdayAndDayMonth}`;
  if (diff === 1) return `Demain, ${weekdayAndDayMonth}`;
  if (diff === 2) return `Après-demain, ${weekdayAndDayMonth}`;
  if (diff >= 3 && diff <= 6) return `Dans ${diff} jours, ${weekdayAndDayMonth}`;

  if (sameYear(today, dueDate)) {
    return `${capitalize(weekday)} ${dayMonth(date)}`;
  }
  return `${capitalize(weekday)} ${dayMonthYear(date)}`;
}
