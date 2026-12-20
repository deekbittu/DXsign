// Checks the math behind resizing and rotating layers.
import { mapIntoEdges, normalizeEdges, resizeEdges } from './resizeGeometry';
import { normalizeDegrees } from './rotateSession';

const free = { keepRatio: false, fromCenter: false };

describe('resizeEdges', () => {
  it('moves only the edges a handle controls', () => {
    expect(resizeEdges(100, 50, 'se', { x: 120, y: 80 }, free)).toEqual({
      left: 0,
      top: 0,
      right: 120,
      bottom: 80,
    });
    expect(resizeEdges(100, 50, 'w', { x: 10, y: 999 }, free)).toEqual({
      left: 10,
      top: 0,
      right: 100,
      bottom: 50,
    });
  });

  it('keeps the ratio with Shift', () => {
    const edges = resizeEdges(100, 50, 'se', { x: 200, y: 60 }, { ...free, keepRatio: true });
    expect(edges.right - edges.left).toBe(200);
    expect(edges.bottom - edges.top).toBe(100);
  });

  it('resizes around the center with Alt', () => {
    expect(resizeEdges(100, 50, 'e', { x: 110, y: 0 }, { ...free, fromCenter: true })).toEqual({
      left: -10,
      top: 0,
      right: 110,
      bottom: 50,
    });
  });

  it('flips the box when dragged past the opposite edge', () => {
    const edges = normalizeEdges(resizeEdges(100, 50, 'e', { x: -20, y: 0 }, free));
    expect(edges).toEqual({ left: -20, top: 0, right: 0, bottom: 50 });
  });

  it('maps points of the old box into the new one', () => {
    const edges = { left: 10, top: 0, right: 210, bottom: 100 };
    expect(mapIntoEdges({ x: 50, y: 25 }, 100, 50, edges)).toEqual({ x: 110, y: 50 });
  });
});

describe('normalizeDegrees', () => {
  it('keeps angles between -180 and 180', () => {
    expect(normalizeDegrees(190)).toBe(-170);
    expect(normalizeDegrees(-180)).toBe(180);
    expect(normalizeDegrees(720)).toBe(0);
  });
});
