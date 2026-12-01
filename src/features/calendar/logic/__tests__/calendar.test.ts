import {
  monthGrid,
  monthRange,
  monthTotals,
  nextPayments,
  occurrencesByDay,
  pastUpcomingSplit,
} from '../calendar';
import type { Subscription } from '@/types';

function makeSub(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: 1,
    name: 'Netflix',
    amountMinor: 1000,
    currency: 'EUR',
    categoryId: null,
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

describe('monthRange', () => {
  test('returns the first and last day of the month', () => {
    expect(monthRange(2026, 12)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(monthRange(2024, 2)).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });
});

describe('monthGrid', () => {
  test('stops at the Sunday after the last day of the month', () => {
    const grid = monthGrid(2026, 12);
    expect(grid).toHaveLength(35);
    expect(grid[0]).toEqual({ date: '2026-11-30', day: 30, isCurrentMonth: false });
    expect(grid[1]).toEqual({ date: '2026-12-01', day: 1, isCurrentMonth: true });
    expect(grid[34].date).toBe('2027-01-03');
  });

  test('expands to six weeks when the month straddles them', () => {
    const grid = monthGrid(2026, 8);
    expect(grid).toHaveLength(42);
    expect(grid[0].date).toBe('2026-07-27');
    expect(grid[41].date).toBe('2026-09-06');
  });
});

describe('occurrencesByDay', () => {
  test('maps subscriptions to their due days', () => {
    const sub = makeSub();
    const byDay = occurrencesByDay([sub], 2026, 12);
    expect(byDay['2026-12-05']).toEqual([sub]);
  });
  test('skips paused subscriptions', () => {
    const byDay = occurrencesByDay([makeSub({ paused: true })], 2026, 12);
    expect(byDay['2026-12-05']).toBeUndefined();
  });
});

describe('monthTotals', () => {
  test('sums and converts to the main currency', () => {
    const totals = monthTotals(
      [makeSub(), makeSub({ id: 2, currency: 'USD' })],
      2026,
      12,
      'EUR',
      { USD: 0.92 },
    );
    expect(totals.byCurrency.get('EUR')).toBe(1000);
    expect(totals.byCurrency.get('USD')).toBe(1000);
    expect(totals.converted).toBe(1920);
    expect(totals.missingCurrencies).toEqual([]);
  });

  test('reports missing rates without producing a wrong sum', () => {
    const totals = monthTotals(
      [makeSub(), makeSub({ id: 2, currency: 'CHF' })],
      2026,
      12,
      'EUR',
      {},
    );
    expect(totals.converted).toBe(1000);
    expect(totals.missingCurrencies).toEqual(['CHF']);
  });

  test('counts multiple occurrences in a month', () => {
    const weekly = makeSub({ frequency: { kind: 'weekly', every: 1 } });
    const totals = monthTotals([weekly], 2026, 12, 'EUR', {});
    // Four Saturdays in December 2026 (5, 12, 19, 26).
    expect(totals.byCurrency.get('EUR')).toBe(4000);
  });
});

describe('pastUpcomingSplit', () => {
  test('splits occurrences around today', () => {
    const subs = [
      makeSub({ id: 1, firstDueDate: '2026-12-05' }),
      makeSub({ id: 2, firstDueDate: '2026-12-20' }),
    ];
    const { past, upcoming } = pastUpcomingSplit(subs, 2026, 12, '2026-12-10', 'EUR', {});
    expect(past).toBe(1000);
    expect(upcoming).toBe(1000);
  });
});

describe('nextPayments', () => {
  test('finds the earliest upcoming occurrence', () => {
    const next = nextPayments(
      [
        makeSub({ id: 1, firstDueDate: '2026-12-05' }),
        makeSub({ id: 2, firstDueDate: '2026-12-01' }),
      ],
      '2026-12-01',
    );
    expect(next?.date).toBe('2026-12-01');
    expect(next?.subscriptions.map((s) => s.id)).toEqual([2]);
  });

  test('sorts same-day subscriptions by amount then name', () => {
    const next = nextPayments(
      [
        makeSub({ id: 1, name: 'A', amountMinor: 500 }),
        makeSub({ id: 2, name: 'B', amountMinor: 2000 }),
        makeSub({ id: 3, name: 'C', amountMinor: 1000 }),
      ],
      '2026-12-05',
    );
    expect(next?.date).toBe('2026-12-05');
    expect(next?.subscriptions.map((s) => s.id)).toEqual([2, 3, 1]);
  });

  test('returns null when there is nothing upcoming', () => {
    expect(nextPayments([makeSub({ paused: true })], '2026-12-01')).toBeNull();
  });
});
