// Money helpers. Amounts are always integers in minor units; conversion is a
// display concern only. Exchange rates are entered manually by the user.

import { getMinorUnits } from '@/constants/currencies';
import type { CurrencyCode } from '@/types';

/** Converts minor units to the major unit (for example cents to euros). */
export function toMajor(minor: number, currency: CurrencyCode): number {
  return minor / 10 ** getMinorUnits(currency);
}

/** Converts a major-unit value to rounded minor units. */
export function toMinor(major: number, currency: CurrencyCode): number {
  return Math.round(major * 10 ** getMinorUnits(currency));
}

/** Formats an amount in its own currency, in the given locale (default French). */
export function formatAmount(
  minor: number,
  currency: CurrencyCode,
  locale = 'fr-FR',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(toMajor(minor, currency));
}

/**
 * Converts an amount from one currency to another given the exchange rate
 * (`1` unit of `from` equals `rate` units of `to`). Returns minor units of `to`.
 */
export function convertMinor(
  amountMinor: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rate: number,
): number {
  return toMinor(toMajor(amountMinor, from) * rate, to);
}

/**
 * Manual exchange rates keyed by source currency: `rates['USD']` is how many
 * units of the main currency one USD is worth.
 */
export type ExchangeRates = Partial<Record<CurrencyCode, number>>;

/**
 * Converts an amount to the main currency using manual rates. Returns null when
 * the rate is missing (callers must not silently produce a wrong sum).
 */
export function convertToMain(
  amountMinor: number,
  from: CurrencyCode,
  main: CurrencyCode,
  rates: ExchangeRates,
): number | null {
  if (from === main) return amountMinor;
  const rate = rates[from.toUpperCase()] ?? rates[from];
  if (rate == null) return null;
  return convertMinor(amountMinor, from, main, rate);
}

/**
 * Groups amounts by currency and returns each total in minor units. Useful for
 * the per-currency breakdown of a month's total.
 */
export function sumByCurrency(
  entries: readonly { currency: CurrencyCode; amountMinor: number }[],
): Map<CurrencyCode, number> {
  const totals = new Map<CurrencyCode, number>();
  for (const entry of entries) {
    totals.set(entry.currency, (totals.get(entry.currency) ?? 0) + entry.amountMinor);
  }
  return totals;
}
