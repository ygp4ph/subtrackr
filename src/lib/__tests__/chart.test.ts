import { computePieSlices } from '../chart';

describe('computePieSlices', () => {
  test('returns an empty array for no data', () => {
    expect(computePieSlices([])).toEqual([]);
    expect(computePieSlices([{ key: 'a', label: 'A', value: 0, color: '#000' }])).toEqual([]);
  });

  test('sorts descending and tiles the full circle', () => {
    const slices = computePieSlices([
      { key: 'a', label: 'A', value: 40, color: '#111' },
      { key: 'b', label: 'B', value: 60, color: '#222' },
    ]);
    expect(slices).toHaveLength(2);
    expect(slices[0].key).toBe('b');
    expect(slices[0].percentage).toBeCloseTo(0.6);
    expect(slices[0].startAngle).toBeCloseTo(0);
    expect(slices[0].endAngle).toBeCloseTo(0.6 * 2 * Math.PI);
    expect(slices[1].key).toBe('a');
    expect(slices[1].startAngle).toBeCloseTo(0.6 * 2 * Math.PI);
    expect(slices[1].endAngle).toBeCloseTo(2 * Math.PI);
  });

  test('handles a single category as a full circle', () => {
    const slices = computePieSlices([{ key: 'a', label: 'A', value: 100, color: '#111' }]);
    expect(slices).toHaveLength(1);
    expect(slices[0].percentage).toBe(1);
    expect(slices[0].startAngle).toBe(0);
    expect(slices[0].endAngle).toBeCloseTo(2 * Math.PI);
  });

  test('groups slices under the threshold into "Other"', () => {
    const slices = computePieSlices([
      { key: 'a', label: 'A', value: 96, color: '#111' },
      { key: 'b', label: 'B', value: 2, color: '#222' },
      { key: 'c', label: 'C', value: 2, color: '#333' },
    ]);
    expect(slices).toHaveLength(2);
    expect(slices[0].key).toBe('a');
    expect(slices[1].key).toBe('other');
    expect(slices[1].label).toBe('Autre');
    expect(slices[1].value).toBe(4);
    expect(slices[1].percentage).toBeCloseTo(0.04);
  });
});
