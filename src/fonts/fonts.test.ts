// Checks font helpers: reading weight and style from style names, listing families and
// weights, and finding and replacing missing fonts in a design.
import { createText } from '../document/nodes/createNode';
import { sampleDesign } from '../testing/sampleDesign';
import { parseStyleName } from './fontFileInfo';
import { familyWeights, fontFamilies, type FontFaceInfo } from './fontStore';
import { missingFamilies, replaceFamiliesCommand } from './missingFonts';

const face = (family: string, weight: number): FontFaceInfo => ({
  family,
  weight,
  italic: false,
  source: 'bundled',
});

describe('fonts', () => {
  it('reads weight and italic from style names', () => {
    expect(parseStyleName('Semibold Italic')).toEqual({ weight: 600, italic: true });
    expect(parseStyleName('Bold')).toEqual({ weight: 700, italic: false });
    expect(parseStyleName('ExtraLight')).toEqual({ weight: 200, italic: false });
    expect(parseStyleName('Regular')).toEqual({ weight: 400, italic: false });
  });

  it('lists families once, sorted, with their weights', () => {
    const faces = [face('Zeta', 400), face('Alpha', 700), face('Alpha', 400)];
    expect(fontFamilies(faces)).toEqual(['Alpha', 'Zeta']);
    expect(familyWeights(faces, 'Alpha')).toEqual([400, 700]);
  });

  it('finds missing families and replaces them in one step', () => {
    const { document, pageId } = sampleDesign();
    const text = {
      ...createText({ parentId: pageId, x: 0, y: 0, width: 10, height: 10 }, 'fixed'),
      fontFamily: 'Gone Sans',
    };
    const withText = { ...document, nodes: { ...document.nodes, [text.id]: text } };
    expect(missingFamilies(withText, new Set(['IBM Plex Sans']))).toEqual(['Gone Sans']);
    const replaced = replaceFamiliesCommand(
      'Replace',
      new Map([['Gone Sans', 'IBM Plex Sans']]),
    ).do(withText);
    expect(missingFamilies(replaced, new Set(['IBM Plex Sans']))).toEqual([]);
  });
});
