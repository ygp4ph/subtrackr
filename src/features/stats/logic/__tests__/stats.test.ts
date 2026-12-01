import { computeStats, monthlyEquivalentMinor, upcoming30DaysTotal } from '../stats';
import type { Category, Subscription } from '@/types';

function makeSub(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: 1,
    name: 'Netflix',
    amountMinor: 1000,
    currency: 'EUR',
    categoryId: 1,
    frequency: { kind: 'monthly', every: 1 },
    firstDueDate: '2026-12-05',
    lastDueDate: null,
    iconPath: null,
    paymentMethod: 'credit_card',
    notes: null,
    url: null,
    reminder: null,
    freeTrial: false,
    paused: false,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

const categories: Category[] = [
  { id: 1, name: 'Streaming', color: '#FF0000', symbol: null, isCustom: false, sortOrder: 0 },
];

describe('monthlyEquivalentMinor', () => {
  test('monthly', () => {
    expect(monthlyEquivalentMinor(makeSub({ amountMinor: 1000 }))).toBe(1000);
  });
  test('quarterly', () => {
    expect(
      monthlyEquivalentMinor(
        makeSub({ amountMinor: 3000, frequency: { kind: 'monthly', every: 3 } }),
      ),
    ).toBeCloseTo(1000);
  });
  test('yearly', () => {
    expect(
      monthlyEquivalentMinor(
        makeSub({ amountMinor: 12000, frequency: { kind: 'yearly', every: 1 } }),
      ),
    ).toBeCloseTo(1000);
  });
  test('weekly', () => {
    expect(
      monthlyEquivalentMinor(
        makeSub({ amountMinor: 100, frequency: { kind: 'weekly', every: 1 } }),
      ),
    ).toBeCloseTo(434.8, 1);
  });
  test('twice a month', () => {
    expect(
      monthlyEquivalentMinor(
        makeSub({ amountMinor: 1000, frequency: { kind: 'twice_monthly', every: 1 } }),
      ),
    ).toBe(2000);
  });
});

describe('computeStats', () => {
  test('groups by category and converts to the main currency', () => {
    const result = computeStats(
      [
        makeSub({ id: 1, amountMinor: 1000 }),
        makeSub({ id: 2, amountMinor: 1000, currency: 'USD' }),
      ],
      categories,
      'monthly',
      'category',
      'EUR',
      { USD: 0.92 },
    );
    expect(result.total).toBe(1920);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].label).toBe('Streaming');
    expect(result.entries[0].value).toBe(1920);
    expect(result.missingCurrencies).toEqual([]);
  });

  test('reports missing rates and excludes the subscription', () => {
    const result = computeStats(
      [makeSub({ id: 1, amountMinor: 1000 }), makeSub({ id: 2, amountMinor: 1000, currency: 'CHF' })],
      categories,
      'monthly',
      'category',
      'EUR',
      {},
    );
    expect(result.total).toBe(1000);
    expect(result.missingCurrencies).toEqual(['CHF']);
  });

  test('month scope counts occurrences within the given month', () => {
    const result = computeStats(
      [makeSub({ id: 1, amountMinor: 1000, firstDueDate: '2026-12-05' })],
      categories,
      'month',
      'category',
      'EUR',
      {},
      { year: 2026, month: 12 },
    );
    expect(result.total).toBe(1000);
  });

  test('skips paused subscriptions', () => {
    const result = computeStats(
      [makeSub({ id: 1, paused: true })],
      categories,
      'monthly',
      'category',
      'EUR',
      {},
    );
    expect(result.total).toBe(0);
    expect(result.entries).toEqual([]);
  });
});

describe('upcoming30DaysTotal', () => {
  test('sums occurrences in the next 30 days', () => {
    const { total } = upcoming30DaysTotal(
      [makeSub({ id: 1, firstDueDate: '2026-12-05' })],
      '2026-12-01',
      'EUR',
      {},
    );
    expect(total).toBe(1000);
  });

  test('reports missing rates', () => {
    const { total, missingCurrencies } = upcoming30DaysTotal(
      [makeSub({ id: 1, currency: 'USD', firstDueDate: '2026-12-05' })],
      '2026-12-01',
      'EUR',
      {},
    );
    expect(total).toBe(0);
    expect(missingCurrencies).toEqual(['USD']);
  });
});
