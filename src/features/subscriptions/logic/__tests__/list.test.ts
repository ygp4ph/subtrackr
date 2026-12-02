import { filterSubscriptions, nextDueDate, sortSubscriptions } from '../list';
import type { Subscription } from '@/types';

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

const TODAY = '2026-12-01';

describe('nextDueDate', () => {
  test('returns the next occurrence', () => {
    expect(nextDueDate(makeSub({ firstDueDate: '2026-12-05' }), TODAY)).toBe('2026-12-05');
  });
  test('returns null for paused subscriptions', () => {
    expect(nextDueDate(makeSub({ paused: true }), TODAY)).toBeNull();
  });
});

describe('filterSubscriptions', () => {
  const subs = [
    makeSub({ id: 1, name: 'Netflix', categoryId: 1, paymentMethod: 'credit_card' }),
    makeSub({ id: 2, name: 'Spotify', categoryId: 2, paymentMethod: 'paypal' }),
    makeSub({ id: 3, name: 'Gym', categoryId: 1, paymentMethod: 'cash', paused: true }),
  ];

  test('filters by search', () => {
    expect(
      filterSubscriptions(subs, { search: 'net', categoryId: null, paymentMethod: null, status: 'all' }).map((s) => s.id),
    ).toEqual([1]);
  });
  test('filters by category', () => {
    expect(
      filterSubscriptions(subs, { search: '', categoryId: 1, paymentMethod: null, status: 'all' }).map((s) => s.id),
    ).toEqual([1, 3]);
  });
  test('filters by status', () => {
    expect(
      filterSubscriptions(subs, { search: '', categoryId: null, paymentMethod: null, status: 'paused' }).map((s) => s.id),
    ).toEqual([3]);
  });
});

describe('sortSubscriptions', () => {
  const subs = [
    makeSub({ id: 1, name: 'Zeta', amountMinor: 100, firstDueDate: '2026-12-20' }),
    makeSub({ id: 2, name: 'Alpha', amountMinor: 500, firstDueDate: '2026-12-05' }),
    makeSub({ id: 3, name: 'Mega', amountMinor: 300, firstDueDate: '2026-12-12' }),
  ];

  test('sorts by name', () => {
    expect(sortSubscriptions(subs, 'name', TODAY).map((s) => s.id)).toEqual([2, 3, 1]);
  });
  test('sorts by amount descending', () => {
    expect(sortSubscriptions(subs, 'amount', TODAY).map((s) => s.id)).toEqual([2, 3, 1]);
  });
  test('sorts by next due date', () => {
    expect(sortSubscriptions(subs, 'next_due', TODAY).map((s) => s.id)).toEqual([2, 3, 1]);
  });
});
