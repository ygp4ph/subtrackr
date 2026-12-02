import type { SQLiteDatabase } from 'expo-sqlite';

import type { CurrencyCode, ExchangeRate } from '@/types';
import type { ExchangeRates } from '@/lib/money';

interface ExchangeRateRow {
  from_currency: string;
  to_currency: string;
  rate: number;
}

function mapRow(row: ExchangeRateRow): ExchangeRate {
  return {
    fromCurrency: row.from_currency,
    toCurrency: row.to_currency,
    rate: row.rate,
  };
}

export async function listExchangeRates(db: SQLiteDatabase): Promise<ExchangeRate[]> {
  const rows = await db.getAllAsync<ExchangeRateRow>('SELECT * FROM exchange_rates');
  return rows.map(mapRow);
}

/**
 * Returns rates keyed by source currency, ready for `lib/money` conversion.
 * Only rates into the given main currency are returned.
 */
export async function getExchangeRatesMap(
  db: SQLiteDatabase,
  mainCurrency: CurrencyCode,
): Promise<ExchangeRates> {
  const rows = await db.getAllAsync<ExchangeRateRow>(
    'SELECT * FROM exchange_rates WHERE to_currency = ?',
    mainCurrency,
  );
  const map: ExchangeRates = {};
  for (const row of rows) map[row.from_currency] = row.rate;
  return map;
}

export async function setExchangeRate(
  db: SQLiteDatabase,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  rate: number,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO exchange_rates (from_currency, to_currency, rate) VALUES (?, ?, ?) ON CONFLICT(from_currency, to_currency) DO UPDATE SET rate = excluded.rate',
    fromCurrency,
    toCurrency,
    rate,
  );
}

export async function deleteExchangeRate(
  db: SQLiteDatabase,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
): Promise<void> {
  await db.runAsync(
    'DELETE FROM exchange_rates WHERE from_currency = ? AND to_currency = ?',
    fromCurrency,
    toCurrency,
  );
}

export async function deleteAllExchangeRates(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM exchange_rates');
}
