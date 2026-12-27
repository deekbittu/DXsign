// Checks that version 2 layers gain a blend mode, strokes and effects without other changes.
import { migrateV2ToV3 } from './migrateV2ToV3';

describe('migrateV2ToV3', () => {
  it('adds default blend mode, strokes and effects to every layer', () => {
    const rectangle = { id: 'node_a', type: 'rectangle', cornerRadius: 4, fills: [] };
    const result = migrateV2ToV3({ formatVersion: 2, nodes: { node_a: rectangle } });
    expect(result.nodes).toEqual({
      node_a: { ...rectangle, blendMode: 'normal', strokes: [], effects: [] },
    });
  });

  it('copes with a file without layers', () => {
    expect(migrateV2ToV3({ formatVersion: 2 })).toEqual({ formatVersion: 2, nodes: {} });
  });
});
