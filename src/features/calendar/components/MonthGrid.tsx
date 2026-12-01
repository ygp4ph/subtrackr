import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/constants/theme';
import { compareDateOnly } from '@/lib/dates';
import type { Category, DateOnly } from '@/types';
import type { CalendarDay, OccurrencesByDay } from '../logic/calendar';
import { DayCell } from './DayCell';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface MonthGridProps {
  days: CalendarDay[];
  occurrences: OccurrencesByDay;
  today: DateOnly;
  isCurrentMonth: boolean;
  categoryById: Map<number, Category>;
  onDayPress: (date: DateOnly) => void;
}

export function MonthGrid({
  days,
  occurrences,
  today,
  isCurrentMonth,
  categoryById,
  onDayPress,
}: MonthGridProps) {
  const { colors } = useTheme();

  const rows: CalendarDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    rows.push(days.slice(i, i + 7));
  }

  return (
    <View>
      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((label, index) => (
          <Text key={index} style={[styles.weekday, { color: colors.secondaryText }]}>
            {label}
          </Text>
        ))}
      </View>

      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((day) => {
            const dimmed =
              !day.isCurrentMonth ||
              (isCurrentMonth && compareDateOnly(day.date, today) < 0);
            return (
              <DayCell
                key={day.date}
                day={day}
                subscriptions={occurrences[day.date] ?? []}
                isToday={day.date === today}
                dimmed={dimmed}
                categoryById={categoryById}
                onPress={() => onDayPress(day.date)}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  weekdayRow: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
  },
});
