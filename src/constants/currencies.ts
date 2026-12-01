import type { CurrencyCode } from '@/types';

export interface CurrencyInfo {
  code: CurrencyCode;
  name: string;
  symbol: string;
  /** Number of decimal digits the currency uses in its minor units. */
  minorUnits: number;
}

// Frequently used currencies first (see AGENTS.md); the rest follow alphabetically
// by code. This is a curated subset of ISO 4217, enough for a single-user app.
const LIST: CurrencyInfo[] = [
  { code: 'EUR', name: 'Euro', symbol: '€', minorUnits: 2 },
  { code: 'USD', name: 'Dollar américain', symbol: '$', minorUnits: 2 },
  { code: 'GBP', name: 'Livre sterling', symbol: '£', minorUnits: 2 },
  { code: 'CHF', name: 'Franc suisse', symbol: 'CHF', minorUnits: 2 },
  { code: 'CAD', name: 'Dollar canadien', symbol: '$', minorUnits: 2 },
  { code: 'AUD', name: 'Dollar australien', symbol: '$', minorUnits: 2 },
  { code: 'JPY', name: 'Yen japonais', symbol: '¥', minorUnits: 0 },
  { code: 'SEK', name: 'Couronne suédoise', symbol: 'kr', minorUnits: 2 },
  { code: 'NOK', name: 'Couronne norvégienne', symbol: 'kr', minorUnits: 2 },
  { code: 'DKK', name: 'Couronne danoise', symbol: 'kr', minorUnits: 2 },
  { code: 'PLN', name: 'Zloty polonais', symbol: 'zł', minorUnits: 2 },
  { code: 'CZK', name: 'Couronne tchèque', symbol: 'Kč', minorUnits: 2 },
  { code: 'HUF', name: 'Forint hongrois', symbol: 'Ft', minorUnits: 2 },
  { code: 'RON', name: 'Leu roumain', symbol: 'lei', minorUnits: 2 },

  { code: 'AED', name: 'Dirham des Émirats', symbol: 'د.إ', minorUnits: 2 },
  { code: 'BGN', name: 'Lev bulgare', symbol: 'лв', minorUnits: 2 },
  { code: 'BHD', name: 'Dinar bahreïni', symbol: 'BD', minorUnits: 3 },
  { code: 'BRL', name: 'Real brésilien', symbol: 'R$', minorUnits: 2 },
  { code: 'CLP', name: 'Peso chilien', symbol: '$', minorUnits: 0 },
  { code: 'CNY', name: 'Yuan chinois', symbol: '¥', minorUnits: 2 },
  { code: 'HKD', name: 'Dollar de Hong Kong', symbol: 'HK$', minorUnits: 2 },
  { code: 'IDR', name: 'Roupie indonésienne', symbol: 'Rp', minorUnits: 2 },
  { code: 'ILS', name: 'Shekel israélien', symbol: '₪', minorUnits: 2 },
  { code: 'INR', name: 'Roupie indienne', symbol: '₹', minorUnits: 2 },
  { code: 'ISK', name: 'Couronne islandaise', symbol: 'kr', minorUnits: 0 },
  { code: 'JOD', name: 'Dinar jordanien', symbol: 'JD', minorUnits: 3 },
  { code: 'KRW', name: 'Won sud-coréen', symbol: '₩', minorUnits: 0 },
  { code: 'KWD', name: 'Dinar koweïtien', symbol: 'KD', minorUnits: 3 },
  { code: 'MAD', name: 'Dirham marocain', symbol: 'DH', minorUnits: 2 },
  { code: 'MXN', name: 'Peso mexicain', symbol: '$', minorUnits: 2 },
  { code: 'MYR', name: 'Ringgit malaisien', symbol: 'RM', minorUnits: 2 },
  { code: 'NZD', name: 'Dollar néo-zélandais', symbol: '$', minorUnits: 2 },
  { code: 'OMR', name: 'Rial omanais', symbol: '﷼', minorUnits: 3 },
  { code: 'PHP', name: 'Peso philippin', symbol: '₱', minorUnits: 2 },
  { code: 'RUB', name: 'Rouble russe', symbol: '₽', minorUnits: 2 },
  { code: 'SAR', name: 'Riyal saoudien', symbol: '﷼', minorUnits: 2 },
  { code: 'SGD', name: 'Dollar de Singapour', symbol: 'S$', minorUnits: 2 },
  { code: 'THB', name: 'Baht thaïlandais', symbol: '฿', minorUnits: 2 },
  { code: 'TND', name: 'Dinar tunisien', symbol: 'DT', minorUnits: 3 },
  { code: 'TRY', name: 'Livre turque', symbol: '₺', minorUnits: 2 },
  { code: 'VND', name: 'Dong vietnamien', symbol: '₫', minorUnits: 0 },
  { code: 'ZAR', name: 'Rand sud-africain', symbol: 'R', minorUnits: 2 },
];

const BY_CODE = new Map<string, CurrencyInfo>(LIST.map((c) => [c.code, c]));

export const CURRENCIES: readonly CurrencyInfo[] = LIST;

export function getCurrencyInfo(code: CurrencyCode): CurrencyInfo | undefined {
  return BY_CODE.get(code.toUpperCase());
}

/** Number of minor units for a currency, defaulting to 2 for unknown codes. */
export function getMinorUnits(code: CurrencyCode): number {
  return BY_CODE.get(code.toUpperCase())?.minorUnits ?? 2;
}
