import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/constants/theme';
import { useExchangeRates } from '@/features/calendar/hooks';
import { useCalendarMonth } from '@/features/calendar/month-context';
import {
  monthGrid,
  monthTotals,
  nextPayments,
  occurrencesByDay,
} from '@/features/calendar/logic/calendar';
import { MonthGrid } from '@/features/calendar/components/MonthGrid';
import { NextPaymentCard } from '@/features/calendar/components/NextPaymentCard';
import { TotalHero } from '@/features/calendar/components/TotalHero';
import { useCategories, useSettings, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import { formatMonthLabel, parseDateOnly, todayLocal } from '@/lib/dates';

export default function CalendarScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { subscriptions, refresh } = useSubscriptions();
  const { categories } = useCategories();
  const { settings } = useSettings();
  const rates = useExchangeRates(settings.defaultCurrency);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const today = todayLocal();
  const { year: todayYear, month: todayMonth } = parseDateOnly(today)!;
  const { year, month, setMonth } = useCalendarMonth();

  const isCurrentMonth = year === todayYear && month === todayMonth;

  const grid = useMemo(() => monthGrid(year, month), [year, month]);
  const occurrences = useMemo(
    () => occurrencesByDay(subscriptions, year, month),
    [subscriptions, year, month],
  );
  const totals = useMemo(
    () => monthTotals(subscriptions, year, month, settings.defaultCurrency, rates),
    [subscriptions, year, month, settings.defaultCurrency, rates],
  );
  const next = useMemo(() => nextPayments(subscriptions, today), [subscriptions, today]);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  function prevMonth() {
    setMonth(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1);
  }
  function nextMonth() {
    setMonth(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1);
  }
  function goToday() {
    setMonth(todayYear, todayMonth);
  }

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_evt, gesture) =>
      Math.abs(gesture.dx) > 24 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dx < -60) nextMonth();
      else if (gesture.dx > 60) prevMonth();
    },
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xl * 2 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <TotalHero
          year={year}
          month={month}
          totals={totals}
          mainCurrency={settings.defaultCurrency}
        />

        <NextPaymentCard
          next={next}
          today={today}
          categoryById={categoryById}
          onPressSubscription={(subscription) => router.push(`/subscription/${subscription.id}`)}
          onPressOthers={(date) => router.push(`/day/${date}`)}
        />

        <View style={styles.monthHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mois précédent"
            onPress={prevMonth}
            hitSlop={12}
            style={[styles.navButton, { borderColor: colors.separator }]}
          >
            <Text style={[styles.navIcon, { color: colors.accent }]}>‹</Text>
          </Pressable>

          <Text style={[styles.monthTitle, { color: colors.text }]}>
            {formatMonthLabel(year, month)}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mois suivant"
            onPress={nextMonth}
            hitSlop={12}
            style={[styles.navButton, { borderColor: colors.separator }]}
          >
            <Text style={[styles.navIcon, { color: colors.accent }]}>›</Text>
          </Pressable>
        </View>

        {!isCurrentMonth ? (
          <Pressable accessibilityRole="button" onPress={goToday} style={styles.todayButton}>
            <Text style={[styles.todayText, { color: colors.accent }]}>{"Aujourd'hui"}</Text>
          </Pressable>
        ) : null}

        <View {...panResponder.panHandlers} style={[styles.gridCard, { backgroundColor: colors.card }]}>
          <MonthGrid
            days={grid}
            occurrences={occurrences}
            today={today}
            isCurrentMonth={isCurrentMonth}
            categoryById={categoryById}
            onDayPress={(date) => router.push(`/day/${date}`)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: {
    fontSize: 22,
    lineHeight: 24,
  },
  todayButton: {
    alignSelf: 'center',
  },
  todayText: {
    fontSize: 15,
    fontWeight: '600',
  },
  gridCard: {
    borderRadius: 16,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
});
