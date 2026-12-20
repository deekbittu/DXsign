// Checks the layer commands: each one changes the document and undo restores it exactly.
import { createRectangle } from '../nodes/createNode';
import { sampleDesign } from '../../testing/sampleDesign';
import { deleteNodesCommand } from './deleteNodes';
import { insertNodesCommand } from './insertNodes';
import { previewNodeChanges, updateNodesCommand } from './updateNodes';

describe('insertNodesCommand', () => {
  it('adds a layer on top of its frame and removes it on undo', () => {
    const { document, frame, inner } = sampleDesign();
    const added = createRectangle({ parentId: frame.id, x: 0, y: 0, width: 5, height: 5 });
    const command = insertNodesCommand('Add', [added]);
    const after = command.do(document);
    expect(after.nodes[added.id]).toBe(added);
    expect(after.nodes[frame.id]).toMatchObject({ childIds: [inner.id, added.id] });
    expect(command.undo(after)).toEqual(document);
  });
});

describe('updateNodesCommand', () => {
  it('changes properties and undo puts back the old values', () => {
    const { document, loose } = sampleDesign();
    const command = updateNodesCommand('Move', { [loose.id]: { x: 1, y: 2 } });
    const after = command.do(document);
    expect(after.nodes[loose.id]).toMatchObject({ x: 1, y: 2, width: 80 });
    expect(command.undo(after)).toEqual(document);
  });

  it('previews changes without touching the original document', () => {
    const { document, loose } = sampleDesign();
    const preview = previewNodeChanges(document, { [loose.id]: { width: 10 } });
    expect(preview.nodes[loose.id]?.width).toBe(10);
    expect(document.nodes[loose.id]?.width).toBe(80);
  });
});

describe('deleteNodesCommand', () => {
  it('deletes a frame with its children and restores the order on undo', () => {
    const { document, frame, inner, loose, pageId } = sampleDesign();
    const command = deleteNodesCommand([frame.id]);
    const after = command.do(document);
    expect(after.nodes[frame.id]).toBeUndefined();
    expect(after.nodes[inner.id]).toBeUndefined();
    expect(after.pages.find((page) => page.id === pageId)?.childIds).toEqual([loose.id]);
    expect(command.undo(after)).toEqual(document);
  });
});
