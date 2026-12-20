// Checks the layer rules of a .dxh file: the schema picks the right layer type, and the
// reference check catches layers placed inside something that is not a page or frame.
import { sampleDesign } from '../testing/sampleDesign';
import { checkReferences } from './checkReferences';
import { validateDxhSchema } from './validateDxh';

describe('layer validation', () => {
  it('accepts a well-formed design', () => {
    const { document } = sampleDesign();
    expect(validateDxhSchema(document)).toBeNull();
    expect(checkReferences(document)).toBeNull();
  });

  it('names the allowed layer types when the type is unknown', () => {
    const { document, loose } = sampleDesign();
    const broken = {
      ...document,
      nodes: { ...document.nodes, [loose.id]: { ...loose, type: 'ellipse' } },
    };
    expect(validateDxhSchema(broken)).toMatchObject({
      kind: 'wrong-value',
      path: ['nodes', loose.id, 'type'],
    });
  });

  it('reports a rectangle field missing from a layer', () => {
    const { document, loose } = sampleDesign();
    const withoutRadius: Record<string, unknown> = { ...loose };
    delete withoutRadius.cornerRadius;
    const broken = { ...document, nodes: { ...document.nodes, [loose.id]: withoutRadius } };
    expect(validateDxhSchema(broken)).toMatchObject({ kind: 'missing-field' });
  });

  it('finds a frame listing a layer that names another parent', () => {
    const { document, frame, inner, loose } = sampleDesign();
    const broken = {
      ...document,
      nodes: { ...document.nodes, [inner.id]: { ...inner, parentId: loose.id } },
    };
    expect(checkReferences(broken)).toEqual({
      kind: 'wrong-parent',
      path: ['nodes', frame.id, 'childIds', 0],
      detail: inner.id,
    });
  });

  it('refuses a layer whose parent is a rectangle', () => {
    const { document, frame, inner, loose } = sampleDesign();
    const broken = {
      ...document,
      nodes: {
        ...document.nodes,
        [frame.id]: { ...frame, childIds: [] },
        [inner.id]: { ...inner, parentId: loose.id },
      },
    };
    expect(checkReferences(broken)).toMatchObject({ kind: 'missing-parent', detail: loose.id });
  });
});
