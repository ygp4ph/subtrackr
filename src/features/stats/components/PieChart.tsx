import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/constants/theme';
import type { PieSlice } from '@/lib/chart';
import { formatAmount } from '@/lib/money';
import type { CurrencyCode } from '@/types';

const SIZE = 220;
const CENTER = SIZE / 2;
const OUTER_RADIUS = 100;
const HOLE_RADIUS = 62;

function wedgePath(slice: PieSlice, radius: number): string {
  const x1 = CENTER + radius * Math.sin(slice.startAngle);
  const y1 = CENTER - radius * Math.cos(slice.startAngle);
  const x2 = CENTER + radius * Math.sin(slice.endAngle);
  const y2 = CENTER - radius * Math.cos(slice.endAngle);
  const largeArc = slice.endAngle - slice.startAngle > Math.PI ? 1 : 0;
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

          if (slice.percentage >= 0.999) {
            return (
              <Circle key={slice.key} cx={CENTER} cy={CENTER} r={radius} fill={slice.color} {...common} />
            );
          }
          return <Path key={slice.key} d={wedgePath(slice, radius)} fill={slice.color} {...common} />;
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
