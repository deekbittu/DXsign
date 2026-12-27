// Checks the import helpers that need no browser layout: file kinds, CSS colors and
// PDF path reading.
import { detectImportKind, baseName } from './importTypes';
import { initialState, pathLayer, PDF_OPS } from './pdfPaths';
import { parseCssColor } from './svgPaint';

const encode = (text: string) => new TextEncoder().encode(text);

describe('detectImportKind', () => {
  it('recognises images, PDF and SVG by content', () => {
    expect(detectImportKind(encode('anything'), 'image/png')).toBe('image');
    expect(detectImportKind(encode('%PDF-1.7 ...'), null)).toBe('pdf');
    expect(detectImportKind(encode('<?xml version="1.0"?>\n<svg viewBox="0 0 1 1">'), null)).toBe(
      'svg',
    );
    expect(detectImportKind(encode('hello'), null)).toBeNull();
    expect(baseName('Poster.final.svg')).toBe('Poster.final');
  });
});

describe('parseCssColor', () => {
  it('reads rgb, rgba and hex colors', () => {
    expect(parseCssColor('rgb(255, 0, 16)')).toEqual({ hex: '#ff0010', alpha: 1 });
    expect(parseCssColor('rgba(0, 0, 0, 0.5)')).toEqual({ hex: '#000000', alpha: 0.5 });
    expect(parseCssColor('#abc')).toEqual({ hex: '#aabbcc', alpha: 1 });
    expect(parseCssColor('none')).toBeNull();
    expect(parseCssColor('rgba(0, 0, 0, 0)')).toBeNull();
  });
});

describe('pathLayer', () => {
  it('makes a filled vector layer through the page transform', () => {
    const flip = [1, 0, 0, -1, 0, 100] as const;
    const data = [0, 10, 10, 1, 30, 10, 1, 30, 30, 4];
    const node = pathLayer(PDF_OPS.fill, data, { ...initialState(flip), fill: '#ff0000' }, 'frame');
    expect(node).toMatchObject({ x: 10, y: 70, width: 20, height: 20, parentId: 'frame' });
    expect(node?.fills[0]).toMatchObject({ color: '#ff0000' });
    expect(node?.strokes).toEqual([]);
    expect(node?.paths[0]?.closed).toBe(true);
  });

  it('draws nothing for a clip-only path', () => {
    expect(
      pathLayer(PDF_OPS.constructPath, [0, 0, 0, 1, 1, 1], initialState([1, 0, 0, 1, 0, 0]), 'f'),
    ).toBeNull();
  });
});
