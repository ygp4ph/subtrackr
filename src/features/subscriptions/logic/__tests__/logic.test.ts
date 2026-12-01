import { parseAmountToMinor, minorToAmountText } from '../amount';
import { describeFrequency } from '../frequency';
import { validateDraft } from '../validate';
import type { SubscriptionDraft } from '../validate';

function draft(overrides: Partial<SubscriptionDraft> = {}): SubscriptionDraft {
  return {
    name: 'Netflix',
    amountMinor: 1299,
    currency: 'EUR',
    categoryId: 1,
    frequency: { kind: 'monthly', every: 1 },
    firstDueDate: '2027-03-05',
    lastDueDate: null,
    iconUri: null,
    paymentMethod: 'credit_card',
    notes: '',
    url: '',
    reminder: null,
    freeTrial: false,
    ...overrides,
  };
}

describe('parseAmountToMinor', () => {
  test('parses two-decimal currency', () => {
    expect(parseAmountToMinor('9.99', 'EUR')).toBe(999);
    expect(parseAmountToMinor('12,99', 'EUR')).toBe(1299);
    expect(parseAmountToMinor('12', 'EUR')).toBe(1200);
  });
  test('parses zero-decimal currency', () => {
    expect(parseAmountToMinor('1234', 'JPY')).toBe(1234);
  });
  test('rejects invalid input', () => {
    expect(parseAmountToMinor('', 'EUR')).toBeNull();
    expect(parseAmountToMinor('abc', 'EUR')).toBeNull();
    expect(parseAmountToMinor('-5', 'EUR')).toBeNull();
  });
  test('rounds to the nearest minor unit', () => {
    expect(parseAmountToMinor('9.999', 'EUR')).toBe(1000);
  });
});

describe('minorToAmountText', () => {
  test('formats minor units back to a decimal string', () => {
    expect(minorToAmountText(999, 'EUR')).toBe('9.99');
    expect(minorToAmountText(1234, 'JPY')).toBe('1234');
  });
});

describe('describeFrequency', () => {
  const start = '2027-03-05';
  test.each([
    [{ kind: 'daily', every: 1 }, 'Tous les jours, à partir du 5 mars 2027'],
    [{ kind: 'daily', every: 3 }, 'Tous les 3 jours, à partir du 5 mars 2027'],
    [{ kind: 'weekly', every: 1 }, 'Chaque semaine, à partir du 5 mars 2027'],
    [{ kind: 'weekly', every: 2 }, 'Toutes les 2 semaines, à partir du 5 mars 2027'],
    [{ kind: 'monthly', every: 1 }, 'Chaque mois, à partir du 5 mars 2027'],
    [{ kind: 'monthly', every: 2 }, 'Tous les 2 mois, à partir du 5 mars 2027'],
    [{ kind: 'monthly', every: 3 }, 'Tous les 3 mois, à partir du 5 mars 2027'],
    [{ kind: 'yearly', every: 1 }, 'Chaque année, à partir du 5 mars 2027'],
    [{ kind: 'yearly', every: 2 }, 'Tous les 2 ans, à partir du 5 mars 2027'],
    [{ kind: 'twice_monthly', every: 1 }, '2 fois par mois, à partir du 5 mars 2027'],
  ] as const)('%j -> %s', (frequency, expected) => {
    expect(describeFrequency(frequency, start)).toBe(expected);
  });
});

describe('validateDraft', () => {
  test('passes a valid draft', () => {
    expect(validateDraft(draft())).toEqual({});
  });
  test('flags a missing name', () => {
    expect(validateDraft(draft({ name: '   ' }))).toEqual({ name: 'Le nom est requis.' });
  });
  test('flags a missing amount', () => {
    expect(validateDraft(draft({ amountMinor: null }))).toEqual({
      amount: 'Saisissez un montant valide.',
    });
  });
  test('flags a missing category', () => {
    expect(validateDraft(draft({ categoryId: null }))).toEqual({
      category: 'Choisissez une catégorie.',
    });
  });
});
