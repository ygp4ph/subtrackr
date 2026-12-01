import { generateOccurrences, nextOccurrence } from '../recurrence';
import type { Frequency } from '@/types';

describe('generateOccurrences', () => {
  test('monthly clamps the 31st and restores the anchor day', () => {
    const result = generateOccurrences({
      frequency: { kind: 'monthly', every: 1 },
      firstDueDate: '2023-01-31',
      from: '2023-01-01',
      to: '2023-04-30',
    });
    expect(result).toEqual(['2023-01-31', '2023-02-28', '2023-03-31', '2023-04-30']);
  });

  test('yearly with a Feb 29 anchor clamps to Feb 28 in non-leap years', () => {
    const result = generateOccurrences({
      frequency: { kind: 'yearly', every: 1 },
      firstDueDate: '2020-02-29',
      from: '2020-01-01',
      to: '2024-12-31',
    });
    expect(result).toEqual([
      '2020-02-29',
      '2021-02-28',
      '2022-02-28',
      '2023-02-28',
      '2024-02-29',
    ]);
  });

  test('weekly every 2 weeks', () => {
    const result = generateOccurrences({
      frequency: { kind: 'weekly', every: 2 },
      firstDueDate: '2026-01-01',
      from: '2026-01-01',
      to: '2026-02-01',
    });
    expect(result).toEqual(['2026-01-01', '2026-01-15', '2026-01-29']);
  });

  test('daily every 3 days', () => {
    const result = generateOccurrences({
      frequency: { kind: 'daily', every: 3 },
      firstDueDate: '2026-01-01',
      from: '2026-01-01',
      to: '2026-01-10',
    });
    expect(result).toEqual(['2026-01-01', '2026-01-04', '2026-01-07', '2026-01-10']);
  });

  test('twice a month generates two anchors per month', () => {
    const result = generateOccurrences({
      frequency: { kind: 'twice_monthly', every: 1 },
      firstDueDate: '2026-01-01',
      from: '2026-01-01',
      to: '2026-02-28',
    });
    expect(result).toEqual([
      '2026-01-01',
      '2026-01-16',
      '2026-02-01',
      '2026-02-16',
    ]);
  });

  test('twice a month clamps and de-duplicates a late anchor day', () => {
    const result = generateOccurrences({
      frequency: { kind: 'twice_monthly', every: 1 },
      firstDueDate: '2026-01-31',
      from: '2026-01-01',
      to: '2026-04-30',
    });
    expect(result).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });

  test('respects the last due date (inclusive)', () => {
    const result = generateOccurrences({
      frequency: { kind: 'monthly', every: 1 },
      firstDueDate: '2023-01-31',
      lastDueDate: '2023-03-01',
      from: '2023-01-01',
      to: '2023-12-31',
    });
    expect(result).toEqual(['2023-01-31', '2023-02-28']);
  });

  test('respects the from window', () => {
    const result = generateOccurrences({
      frequency: { kind: 'monthly', every: 1 },
      firstDueDate: '2023-01-31',
      from: '2023-02-01',
      to: '2023-02-28',
    });
    expect(result).toEqual(['2023-02-28']);
  });

  test('every 4 months (custom interval)', () => {
    const result = generateOccurrences({
      frequency: { kind: 'monthly', every: 4 },
      firstDueDate: '2026-01-15',
      from: '2026-01-01',
      to: '2026-12-31',
    });
    expect(result).toEqual(['2026-01-15', '2026-05-15', '2026-09-15']);
  });

  test('every 2 years from a leap day', () => {
    const result = generateOccurrences({
      frequency: { kind: 'yearly', every: 2 },
      firstDueDate: '2024-02-29',
      from: '2024-01-01',
      to: '2030-12-31',
    });
    expect(result).toEqual(['2024-02-29', '2026-02-28', '2028-02-29', '2030-02-28']);
  });

  test('daily across the DST change stays one calendar day apart', () => {
    const result = generateOccurrences({
      frequency: { kind: 'daily', every: 1 },
      firstDueDate: '2026-03-28',
      from: '2026-03-28',
      to: '2026-03-31',
    });
    expect(result).toEqual(['2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31']);
  });

  test('returns an empty array when the first date is after the window', () => {
    expect(
      generateOccurrences({
        frequency: { kind: 'monthly', every: 1 },
        firstDueDate: '2026-06-01',
        from: '2026-01-01',
        to: '2026-02-28',
      }),
    ).toEqual([]);
  });

  test('returns an empty array when from is after to', () => {
    expect(
      generateOccurrences({
        frequency: { kind: 'monthly', every: 1 },
        firstDueDate: '2026-01-01',
        from: '2026-03-01',
        to: '2026-02-28',
      }),
    ).toEqual([]);
  });
});

describe('nextOccurrence', () => {
  const monthly: Frequency = { kind: 'monthly', every: 1 };

  test('finds the next clamped occurrence', () => {
    expect(nextOccurrence(monthly, '2023-01-31', null, '2023-02-10')).toBe('2023-02-28');
  });

  test('returns the anchor itself when it is in the future', () => {
    expect(nextOccurrence(monthly, '2026-06-15', null, '2026-01-01')).toBe('2026-06-15');
  });

  test('returns the anchor when it is today', () => {
    expect(nextOccurrence(monthly, '2026-06-15', null, '2026-06-15')).toBe('2026-06-15');
  });

  test('returns null when the candidate is past the last due date', () => {
    expect(nextOccurrence(monthly, '2023-01-31', '2023-02-01', '2023-02-10')).toBeNull();
  });

  test('bi-weekly next occurrence', () => {
    const biweekly: Frequency = { kind: 'weekly', every: 2 };
    expect(nextOccurrence(biweekly, '2026-01-01', null, '2026-01-10')).toBe('2026-01-15');
  });

  test('twice-monthly next occurrence', () => {
    const twice: Frequency = { kind: 'twice_monthly', every: 1 };
    expect(nextOccurrence(twice, '2026-01-01', null, '2026-01-10')).toBe('2026-01-16');
  });
});
