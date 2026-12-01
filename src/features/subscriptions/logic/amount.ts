// Parsing and formatting of the amount field (major units <-> minor units).

import { getMinorUnits } from '@/constants/currencies';
import type { CurrencyCode } from '@/types';

/**
 * Parses a user-entered amount string (accepts "." or "," as the decimal
 * separator) into minor units. Returns null when the input is not a valid,
 * non-negative number.
 */
export function parseAmountToMinor(text: string, currency: CurrencyCode): number | null {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '' || normalized === '.') return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 10 ** getMinorUnits(currency));
}

/** Formats minor units as a plain decimal string (dot separator) for the input. */
export function minorToAmountText(minor: number, currency: CurrencyCode): string {
  return (minor / 10 ** getMinorUnits(currency)).toString();
}
