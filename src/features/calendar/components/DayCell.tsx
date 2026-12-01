import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/constants/theme';
import { iconSource } from '@/features/subscriptions/icons';
import type { Category, Subscription } from '@/types';
import type { CalendarDay } from '../logic/calendar';

const TOKEN_SIZE = 15;

function Token({ subscription, category }: { subscription: Subscription; category?: Category }) {
  const { colors } = useTheme();
  const source = iconSource(subscription.iconPath);
  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={styles.token}
        contentFit="cover"
        accessibilityLabel={subscription.name}
      />
    );
  }
  return (
    <View
      style={[
        styles.token,
        { backgroundColor: category?.color ?? colors.accent, borderColor: colors.card },
      ]}
    />
  );
}

interface DayCellProps {
  day: CalendarDay;
  subscriptions: Subscription[];
  isToday: boolean;
  dimmed: boolean;
  categoryById: Map<number, Category>;
  onPress: () => void;
}

export function DayCell({
  day,
  subscriptions,
  isToday,
  dimmed,
  categoryById,
  onPress,
}: DayCellProps) {
  const { colors } = useTheme();
  const textColor = dimmed ? colors.secondaryText : colors.text;

  const shown = subscriptions.slice(0, subscriptions.length > 3 ? 2 : 3);
  const overflow = subscriptions.length > 3 ? subscriptions.length - shown.length : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${subscriptions.length} abonnement(s) le ${day.date}`}
      onPress={onPress}
      style={styles.cell}
    >
      <View style={[styles.dayNumber, isToday && { backgroundColor: colors.accent }]}>
        <Text
          style={[
            styles.dayText,
            { color: isToday ? '#FFFFFF' : textColor },
            isToday && styles.todayText,
          ]}
        >
          {day.day}
        </Text>
      </View>

      <View style={styles.tokens}>
        {shown.map((subscription) => (
          <Token
            key={subscription.id}
            subscription={subscription}
            category={
              subscription.categoryId != null ? categoryById.get(subscription.categoryId) : undefined
            }
          />
        ))}
        {overflow > 0 ? (
          <View style={[styles.overflowChip, { backgroundColor: colors.separator }]}>
            <Text style={[styles.overflowText, { color: colors.secondaryText }]}>+{overflow}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    aspectRatio: 0.82,
    alignItems: 'center',
    paddingTop: 4,
    gap: 2,
  },
  dayNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 15,
  },
  todayText: {
    fontWeight: '700',
  },
  tokens: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: TOKEN_SIZE,
  },
  token: {
    width: TOKEN_SIZE,
    height: TOKEN_SIZE,
    borderRadius: TOKEN_SIZE / 2,
    marginHorizontal: -2,
    borderWidth: 1,
  },
  overflowChip: {
    height: TOKEN_SIZE,
    minWidth: TOKEN_SIZE + 6,
    borderRadius: TOKEN_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    marginLeft: 1,
  },
  overflowText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
