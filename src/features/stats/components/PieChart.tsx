import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/constants/theme';
import type { PieSlice } from '@/lib/chart';
import { formatAmount } from '@/lib/money';
import type { CurrencyCode } from '@/types';

const SIZE = 220;
const CENTER = SIZE / 2;
const OUTER_RADIUS = 100;
const HOLE_RADIUS = 62;
const TWO_PI = 2 * Math.PI;

function wedgePath(slice: PieSlice, visibleEnd: number, radius: number): string {
  const { startAngle } = slice;
  const x1 = CENTER + radius * Math.sin(startAngle);
  const y1 = CENTER - radius * Math.cos(startAngle);
  const x2 = CENTER + radius * Math.sin(visibleEnd);
  const y2 = CENTER - radius * Math.cos(visibleEnd);
  const largeArc = visibleEnd - startAngle > Math.PI ? 1 : 0;
  return `M ${CENTER} ${CENTER} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

interface PieChartProps {
  slices: PieSlice[];
  total: number;
  mainCurrency: CurrencyCode;
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
}

export function PieChart({ slices, total, mainCurrency, selectedKey, onSelect }: PieChartProps) {
  const { colors } = useTheme();
  const [progress] = useState(() => new Animated.Value(0));
  const [sweep, setSweep] = useState(0);

  const dataKey = slices.map((slice) => `${slice.key}:${slice.value}`).join('|');

  useEffect(() => {
    const id = progress.addListener(({ value }) => setSweep(value));
    return () => progress.removeListener(id);
  }, [progress]);

  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [dataKey, progress]);

  const sweepEnd = sweep * TWO_PI;
  const selected = slices.find((slice) => slice.key === selectedKey) ?? null;
  const centerValue = selected ? selected.value : total;
  const centerLabel = selected ? selected.label : 'Total';

  function handlePress(key: string) {
    void Haptics.selectionAsync();
    onSelect(selectedKey === key ? null : key);
  }

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE}>
        {slices.map((slice) => {
          const isSelected = slice.key === selectedKey;
          const isDimmed = selectedKey != null && !isSelected;
          const radius = isSelected ? OUTER_RADIUS + 6 : OUTER_RADIUS;
          const accessibilityLabel = `${slice.label}, ${formatAmount(slice.value, mainCurrency)}, ${Math.round(slice.percentage * 100)} %`;
          const common = {
            opacity: isDimmed ? 0.4 : 1,
            onPress: () => handlePress(slice.key),
            accessible: true,
            accessibilityLabel,
          };

          let visibleEnd = Math.min(slice.endAngle, sweepEnd);
          if (visibleEnd - slice.startAngle <= 0) return null;

          if (slice.percentage >= 0.999 && visibleEnd >= TWO_PI - 0.001) {
            return (
              <Circle
                key={slice.key}
                cx={CENTER}
                cy={CENTER}
                r={radius}
                fill={slice.color}
                {...common}
              />
            );
          }
          if (slice.percentage >= 0.999) {
            visibleEnd = Math.min(visibleEnd, TWO_PI - 0.001);
          }
          return (
            <Path
              key={slice.key}
              d={wedgePath(slice, visibleEnd, radius)}
              fill={slice.color}
              {...common}
            />
          );
        })}
        <Circle cx={CENTER} cy={CENTER} r={HOLE_RADIUS} fill={colors.background} />
      </Svg>

      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.centerValue, { color: colors.text }]}>
          {formatAmount(centerValue, mainCurrency)}
        </Text>
        <Text style={[styles.centerLabel, { color: colors.secondaryText }]}>{centerLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  centerLabel: {
    fontSize: 12,
  },
});
