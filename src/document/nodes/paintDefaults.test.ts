// Checks fill and effect conversions used by the properties panel.
import { solidPaint } from './createNode';
import { convertEffect, convertPaint, mainColor, newEffect } from './paintDefaults';

describe('paint defaults', () => {
  it('turns a solid fill into a gradient that fades its color', () => {
    const gradient = convertPaint(solidPaint('#ff0000', 0.5), 'linear');
    expect(gradient).toMatchObject({
      type: 'linear',
      opacity: 0.5,
      stops: [
        { position: 0, color: '#ff0000', opacity: 1 },
        { position: 1, color: '#ff0000', opacity: 0 },
      ],
    });
    expect(mainColor(gradient)).toBe('#ff0000');
  });

  it('keeps the stops when switching between gradient types', () => {
    const linear = convertPaint(solidPaint('#00ff00'), 'linear');
    const radial = convertPaint(linear, 'radial');
    expect(radial.type).toBe('radial');
    expect('stops' in radial && 'stops' in linear && radial.stops).toEqual(
      'stops' in linear && linear.stops,
    );
  });

  it('turns a gradient back into a solid fill of its first color', () => {
    const solid = convertPaint(convertPaint(solidPaint('#0000ff'), 'radial'), 'solid');
    expect(solid).toEqual(solidPaint('#0000ff'));
  });

  it('keeps shadow values when switching shadow types, and resets for blurs', () => {
    const shadow = { ...newEffect('drop-shadow'), x: 10 };
    expect(convertEffect(shadow, 'inner-shadow')).toMatchObject({ type: 'inner-shadow', x: 10 });
    expect(convertEffect(shadow, 'layer-blur')).toEqual({
      type: 'layer-blur',
      radius: 4,
      visible: true,
    });
  });
});
