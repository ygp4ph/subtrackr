import { convertMinor, convertToMain, formatAmount, sumByCurrency, toMajor, toMinor } from '../money';

describe('minor/major conversion', () => {
  test('EUR uses two decimals', () => {
    expect(toMajor(1234, 'EUR')).toBeCloseTo(12.34);
    expect(toMinor(12.34, 'EUR')).toBe(1234);
  });
  test('rounds to the nearest minor unit', () => {
    expect(toMinor(12.345, 'EUR')).toBe(1235);
    expect(toMinor(12.344, 'EUR')).toBe(1234);
  });
  test('JPY has zero decimals', () => {
    expect(toMajor(1234, 'JPY')).toBe(1234);
    expect(toMinor(1234, 'JPY')).toBe(1234);
  });
});

describe('formatAmount', () => {
  test('formats in French', () => {
    const formatted = formatAmount(1234, 'EUR');
    expect(formatted).toContain('12,34');
    expect(formatted).toContain('€');
  });
  test('formats a non-decimal currency without decimals', () => {
    const formatted = formatAmount(1234, 'JPY');
    expect(formatted).toContain('JPY');
    expect(formatted).not.toContain(',');
  });
});

describe('convertMinor', () => {
  test('converts USD to EUR', () => {
    // 10.00 USD at 0.92 -> 9.20 EUR
    expect(convertMinor(1000, 'USD', 'EUR', 0.92)).toBe(920);
  });
});

describe('convertToMain', () => {
  const rates = { USD: 0.92 };

  test('returns the amount unchanged when already in the main currency', () => {
    expect(convertToMain(1000, 'EUR', 'EUR', rates)).toBe(1000);
  });
  test('converts using the manual rate', () => {
    expect(convertToMain(1000, 'USD', 'EUR', rates)).toBe(920);
  });
  test('returns null when the rate is missing', () => {
    expect(convertToMain(1000, 'CHF', 'EUR', rates)).toBeNull();
  });
  test('returns null when there are no rates at all', () => {
    expect(convertToMain(1000, 'USD', 'EUR', {})).toBeNull();
  });
});

describe('sumByCurrency', () => {
  test('groups amounts by currency', () => {
    const totals = sumByCurrency([
      { currency: 'EUR', amountMinor: 1000 },
      { currency: 'EUR', amountMinor: 500 },
      { currency: 'USD', amountMinor: 300 },
    ]);
    expect(totals.get('EUR')).toBe(1500);
    expect(totals.get('USD')).toBe(300);
  });
});
