// Tests for the measurement lines between two layers.
import { describe, expect, it } from 'vitest';
import { formatDistance, measureBetween } from './spacing';

const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });

describe('measureBetween', () => {
  it('measures the gap to a layer on the right, across the middle of the overlap', () => {
    const result = measureBetween(rect(0, 0, 100, 100), rect(140, 50, 100, 100));
    expect(result.lines).toEqual([
      { side: 'right', from: { x: 100, y: 75 }, to: { x: 140, y: 75 }, distance: 40 },
    ]);
    expect(result.extensions).toEqual([]);
  });

  it('measures both gaps and adds a guide when the layers sit diagonally apart', () => {
    const result = measureBetween(rect(0, 0, 100, 100), rect(150, 130, 50, 50));
    expect(result.lines.map((line) => line.distance)).toEqual([50, 30]);
    expect(result.lines.map((line) => line.side)).toEqual(['right', 'bottom']);
    expect(result.extensions).toEqual([
      [
        { x: 150, y: 50 },
        { x: 150, y: 130 },
      ],
      [
        { x: 50, y: 130 },
        { x: 150, y: 130 },
      ],
    ]);
  });

  it('measures the space on each side of a layer inside a frame', () => {
    const result = measureBetween(rect(20, 10, 60, 40), rect(0, 0, 100, 100));
    expect(result.lines.map((line) => line.distance)).toEqual([10, 50, 20, 20]);
    expect(result.lines.map((line) => line.side)).toEqual(['top', 'bottom', 'left', 'right']);
  });

  it('measures the same way when the hovered layer sits inside the selected one', () => {
    const inside = measureBetween(rect(0, 0, 100, 100), rect(20, 10, 60, 40));
    expect(inside.lines.map((line) => line.distance)).toEqual([10, 50, 20, 20]);
  });

  it('leaves out sides with no space', () => {
    const result = measureBetween(rect(0, 0, 50, 100), rect(0, 0, 100, 100));
    expect(result.lines.map((line) => line.distance)).toEqual([50]);
  });

  it('draws nothing for layers that overlap without one containing the other', () => {
    expect(measureBetween(rect(0, 0, 100, 100), rect(50, 50, 100, 100)).lines).toEqual([]);
  });

  it('draws nothing for layers that touch', () => {
    expect(measureBetween(rect(0, 0, 100, 100), rect(100, 0, 100, 100)).lines).toEqual([]);
  });
});

describe('formatDistance', () => {
  it('shows up to two decimals without trailing zeros', () => {
    expect(formatDistance(40)).toBe('40');
    expect(formatDistance(12.5)).toBe('12.5');
    expect(formatDistance(1 / 3)).toBe('0.33');
  });
});
