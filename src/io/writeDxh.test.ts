// Checks .dxh output is pretty, readable JSON and that file names are safe.
import { createDocument } from '../document/createDocument';
import { suggestFileName, writeDxh } from './writeDxh';

describe('writeDxh', () => {
  it('writes pretty-printed JSON with clear property names and a final newline', () => {
    const text = writeDxh(createDocument('Poster'));
    expect(text.endsWith('}\n')).toBe(true);
    expect(text).toContain('\n  "formatVersion": 11,\n');
    expect(text).toContain('"name": "Poster"');
  });
});

describe('suggestFileName', () => {
  it('adds the .dxh extension and removes characters file systems reject', () => {
    expect(suggestFileName('Poster')).toBe('Poster.dxh');
    expect(suggestFileName('Home / About: v2?')).toBe('Home - About- v2-.dxh');
    expect(suggestFileName('   ')).toBe('Untitled design.dxh');
  });
});
