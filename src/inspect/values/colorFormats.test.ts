// Tests the color formats Inspect mode offers.
import { describe, expect, it } from 'vitest';
import { formatColor, toHsl } from './colorFormats';

describe('formatColor', () => {
  it('writes hex in capitals, with the opacity when it is not full', () => {
    expect(formatColor('#1a73e8', 1, 'hex')).toBe('#1A73E8');
    expect(formatColor('#1a73e8', 0.5, 'hex')).toBe('#1A73E8 50%');
  });

  it('writes rgb and rgba', () => {
    expect(formatColor('#1a73e8', 1, 'rgb')).toBe('rgb(26, 115, 232)');
    expect(formatColor('#1a73e8', 0.25, 'rgb')).toBe('rgba(26, 115, 232, 0.25)');
  });

  it('writes hsl and hsla', () => {
    expect(formatColor('#ff0000', 1, 'hsl')).toBe('hsl(0, 100%, 50%)');
    expect(formatColor('#ffffff', 0.8, 'hsl')).toBe('hsla(0, 0%, 100%, 0.8)');
  });
});

describe('toHsl', () => {
  it('finds the hue of each primary color', () => {
    expect(toHsl('#00ff00').h).toBe(120);
    expect(toHsl('#0000ff').h).toBe(240);
    expect(toHsl('#ff00ff').h).toBe(300);
  });
});
