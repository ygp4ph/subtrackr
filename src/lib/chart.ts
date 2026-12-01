// Pure pie-chart slice computation. Values are amounts in minor units; angles
// are in radians measured clockwise from 12 o'clock.

export interface PieEntry {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface PieSlice {
  key: string;
  label: string;
  value: number;
  color: string;
  /** Fraction of the total, in [0, 1]. */
  percentage: number;
  /** Radians clockwise from 12 o'clock. */
  startAngle: number;
  endAngle: number;
}

export const OTHER_SLICE_COLOR = '#8E8E93';

/**
 * Sorts entries by value descending and groups every slice under
 * `minPercentage` into a single "Other" slice. Returns an empty array when the
 * total is zero (empty state). Angles always tile the full circle.
 */
export function computePieSlices(
  entries: PieEntry[],
  minPercentage = 0.03,
): PieSlice[] {
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  if (total <= 0) return [];

  const sorted = [...entries].sort((a, b) => b.value - a.value);

  const kept: PieEntry[] = [];
  let otherValue = 0;
  for (const entry of sorted) {
    if (entry.value / total < minPercentage) otherValue += entry.value;
    else kept.push(entry);
  }

  const slices: PieSlice[] = [];
  let angle = 0;

  const push = (entry: PieEntry) => {
    const percentage = entry.value / total;
    const startAngle = angle;
    const endAngle = angle + percentage * 2 * Math.PI;
    slices.push({
      key: entry.key,
      label: entry.label,
      value: entry.value,
      color: entry.color,
      percentage,
      startAngle,
      endAngle,
    });
    angle = endAngle;
  };

  for (const entry of kept) push(entry);
  if (otherValue > 0) {
    push({ key: 'other', label: 'Autre', value: otherValue, color: OTHER_SLICE_COLOR });
  }

  return slices;
}
