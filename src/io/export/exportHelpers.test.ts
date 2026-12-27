// Checks the small export helpers: PDF path conversion, compact SVG paths and file names.
import { createRectangle } from '../../document/nodes/createNode';
import { exportFileName } from '../../editor/actions/exportActions';
import { svgPathToPdf } from './pdfPath';
import { compactPath, simpleShapePath } from './svgShapes';

describe('svgPathToPdf', () => {
  it('turns M, L, Q, C and Z into PDF operators, quadratics as cubics', () => {
    const operators = svgPathToPdf('M0 0L10 0Q20 0 20 10C20 20 10 20 0 20Z').map(String);
    expect(operators).toEqual([
      '0 0 m',
      '10 0 l',
      expect.stringMatching(/ c$/),
      '20 20 10 20 0 20 c',
      'h',
    ]);
  });

  it('repeats a command for extra number pairs', () => {
    expect(svgPathToPdf('M0 0 L1 1 2 2').map(String)).toEqual(['0 0 m', '1 1 l', '2 2 l']);
  });
});

describe('SVG paths', () => {
  it('writes rectangles with arcs and rounds long numbers', () => {
    const rect = {
      ...createRectangle({ parentId: 'p', x: 0, y: 0, width: 40, height: 20 }),
      cornerRadius: 50,
    };
    expect(simpleShapePath(rect)).toBe(
      'M10 0H30A10 10 0 0 1 40 10V10A10 10 0 0 1 30 20H10A10 10 0 0 1 0 10V10A10 10 0 0 1 10 0Z',
    );
    expect(compactPath('M1.234567 2L3.5 4.10000')).toBe('M1.235 2L3.5 4.1');
  });
});

describe('exportFileName', () => {
  it('adds the ending and removes characters file systems refuse', () => {
    const node = {
      ...createRectangle({ parentId: 'p', x: 0, y: 0, width: 1, height: 1 }),
      name: 'Logo/Dark',
    };
    expect(exportFileName(node, { format: 'png', scale: 2, suffix: '@2x' })).toBe(
      'Logo-Dark@2x.png',
    );
  });
});
