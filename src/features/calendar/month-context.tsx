import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

import { parseDateOnly, todayLocal } from '@/lib/dates';

interface CalendarMonthValue {
  year: number;
  month: number;
  setMonth: (year: number, month: number) => void;
}

const CalendarMonthContext = createContext<CalendarMonthValue | null>(null);

/** Shares the currently displayed calendar month between the Calendar and Stats tabs. */
export function CalendarMonthProvider({ children }: { children: ReactNode }) {
  const { year, month } = parseDateOnly(todayLocal())!;
  const [state, setState] = useState({ year, month });

  return (
    <CalendarMonthContext.Provider
      value={{ year: state.year, month: state.month, setMonth: (y, m) => setState({ year: y, month: m }) }}
    >
      {children}
    </CalendarMonthContext.Provider>
  );
}

export function useCalendarMonth(): CalendarMonthValue {
  const value = useContext(CalendarMonthContext);
  if (!value) throw new Error('useCalendarMonth must be used within CalendarMonthProvider');
  return value;
}
