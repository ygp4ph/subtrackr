import {
  addDays,
  addMonthsClamped,
  compareDateOnly,
  dateToOrdinal,
  diffInDays,
  isLeapYear,
  isValidDateOnly,
  ordinalToDate,
  parseDateOnly,
  relativeDueDateLabel,
  toDateOnly,
  daysInMonth,
} from '../dates';

describe('isLeapYear', () => {
  test.each([
    [2000, true],
    [1900, false],
    [2024, true],
    [2023, false],
    [2100, false],
    [2400, true],
  ])('%i -> %s', (year, expected) => {
    expect(isLeapYear(year)).toBe(expected);
  });
});

describe('daysInMonth', () => {
  test('handles leap and non-leap February', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
  });
  test('handles 30- and 31-day months', () => {
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 6)).toBe(30);
    expect(daysInMonth(2026, 9)).toBe(30);
    expect(daysInMonth(2026, 11)).toBe(30);
    expect(daysInMonth(2026, 1)).toBe(31);
    expect(daysInMonth(2026, 3)).toBe(31);
  });
});

describe('parseDateOnly / isValidDateOnly', () => {
  test('parses valid dates', () => {
    expect(parseDateOnly('2026-12-01')).toEqual({ year: 2026, month: 12, day: 1 });
  });
  test.each(['2023-02-29', '2023-13-01', '2023-00-10', '2023-01-00', '2023-1-1', 'abc', '20230101'])(
    'rejects invalid date %s',
    (value) => {
      expect(isValidDateOnly(value)).toBe(false);
    },
  );
  test('accepts a real leap day', () => {
    expect(isValidDateOnly('2024-02-29')).toBe(true);
  });
});

describe('toDateOnly', () => {
  test('zero-pads month and day', () => {
    expect(toDateOnly(2026, 1, 5)).toBe('2026-01-05');
    expect(toDateOnly(2026, 12, 31)).toBe('2026-12-31');
  });
});

describe('addDays', () => {
  test('adds within a month', () => {
    expect(addDays('2026-01-10', 5)).toBe('2026-01-15');
  });
  test('crosses month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  test('crosses a leap day', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
  });
  test('subtracts days', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('diffInDays', () => {
  test('counts calendar days, not 24-hour periods', () => {
    expect(diffInDays('2026-01-01', '2026-01-02')).toBe(1);
    expect(diffInDays('2026-01-02', '2026-01-01')).toBe(-1);
  });
  test('is correct across the spring-forward DST change', () => {
    // Europe: 2026-03-29 is 23 hours long, but still one calendar day.
    expect(diffInDays('2026-03-29', '2026-03-30')).toBe(1);
    expect(diffInDays('2026-03-28', '2026-03-30')).toBe(2);
  });
  test('is correct across the fall-back DST change', () => {
    // Europe: 2026-10-25 is 25 hours long, but still one calendar day.
    expect(diffInDays('2026-10-25', '2026-10-26')).toBe(1);
    expect(diffInDays('2026-10-24', '2026-10-26')).toBe(2);
  });
});

describe('addMonthsClamped', () => {
  test('clamps the 31st to the end of shorter months', () => {
    expect(addMonthsClamped('2023-01-31', 1)).toBe('2023-02-28');
  });
  test('restores the anchor day when it exists again', () => {
    expect(addMonthsClamped('2023-01-31', 2)).toBe('2023-03-31');
  });
  test('handles leap February', () => {
    expect(addMonthsClamped('2024-01-31', 1)).toBe('2024-02-29');
  });
  test('handles negative offsets', () => {
    expect(addMonthsClamped('2023-03-31', -1)).toBe('2023-02-28');
  });
});

describe('compareDateOnly', () => {
  test('orders dates chronologically', () => {
    expect(compareDateOnly('2026-01-01', '2026-01-02')).toBeLessThan(0);
    expect(compareDateOnly('2026-01-02', '2026-01-01')).toBeGreaterThan(0);
    expect(compareDateOnly('2026-01-01', '2026-01-01')).toBe(0);
  });
});

describe('dateToOrdinal / ordinalToDate', () => {
  test.each(['1970-01-01', '1969-12-31', '2000-02-29', '2026-12-01', '1900-03-01', '2100-03-01'])(
    'round-trips %s',
    (date) => {
      const { year, month, day } = parseDateOnly(date)!;
      expect(ordinalToDate(dateToOrdinal(year, month, day))).toEqual({
        year,
        month,
        day,
      });
    },
  );
  test('1970-01-01 is ordinal 0', () => {
    expect(dateToOrdinal(1970, 1, 1)).toBe(0);
  });
});

describe('relativeDueDateLabel', () => {
  const today = '2026-03-01'; // a Sunday

  test('today', () => {
    expect(relativeDueDateLabel(today, '2026-03-01')).toBe("Aujourd'hui, dimanche 1 mars");
  });
  test('tomorrow', () => {
    expect(relativeDueDateLabel(today, '2026-03-02')).toBe('Demain, lundi 2 mars');
  });
  test('day after tomorrow', () => {
    expect(relativeDueDateLabel(today, '2026-03-03')).toBe('Après-demain, mardi 3 mars');
  });
  test('3 days out', () => {
    expect(relativeDueDateLabel(today, '2026-03-04')).toBe('Dans 3 jours, mercredi 4 mars');
  });
  test('5 and 6 days out', () => {
    expect(relativeDueDateLabel(today, '2026-03-06')).toBe('Dans 5 jours, vendredi 6 mars');
    expect(relativeDueDateLabel(today, '2026-03-07')).toBe('Dans 6 jours, samedi 7 mars');
  });
  test('7 days out, same year', () => {
    expect(relativeDueDateLabel(today, '2026-03-08')).toBe('Dimanche 8 mars');
  });
  test('far future, different year', () => {
    expect(relativeDueDateLabel(today, '2027-01-08')).toBe('Vendredi 8 janvier 2027');
  });
  test('month boundary', () => {
    expect(relativeDueDateLabel('2026-01-31', '2026-02-01')).toBe(
      'Demain, dimanche 1 février',
    );
  });
  test('year boundary', () => {
    expect(relativeDueDateLabel('2026-12-31', '2027-01-01')).toBe(
      'Demain, vendredi 1 janvier',
    );
  });
  test('leap day', () => {
    expect(relativeDueDateLabel('2024-02-28', '2024-02-29')).toBe(
      'Demain, jeudi 29 février',
    );
  });
  test('across the spring DST change', () => {
    expect(relativeDueDateLabel('2026-03-28', '2026-03-30')).toBe(
      'Après-demain, lundi 30 mars',
    );
  });
  test('across the fall DST change', () => {
    expect(relativeDueDateLabel('2026-10-24', '2026-10-26')).toBe(
      'Après-demain, lundi 26 octobre',
    );
  });
  test('past date falls back to the exact date', () => {
    expect(relativeDueDateLabel('2026-03-05', '2026-03-01')).toBe('Dimanche 1 mars');
  });
  test('past date in another year includes the year', () => {
    expect(relativeDueDateLabel('2026-03-05', '2025-12-25')).toBe('Jeudi 25 décembre 2025');
  });
});
