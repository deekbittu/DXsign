// Checks Alt+drag duplicating: the preview and the final step make the same copies at the
// dragged position, the originals stay, and undo removes the copies.
import { useDocumentStore } from '../../document/documentStore';
import { sampleDesign } from '../../testing/sampleDesign';
import { useEditorStore } from '../editorStore';
import { startDuplicateDrag } from './duplicateDrag';

describe('startDuplicateDrag', () => {
  it('adds moved copies as one step and selects them', () => {
    const { document, loose } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    const drag = startDuplicateDrag(document, [loose.id]);
    if (!drag) throw new Error('No drag');
    const delta = { x: 40, y: 30 };
    const preview = drag.preview(document, delta);
    drag.finish(delta);
    const after = useDocumentStore.getState().history.document;
    const [copyId] = useEditorStore.getState().selectedIds;
    expect(copyId).not.toBe(loose.id);
    expect(after.nodes[copyId ?? '']).toMatchObject({ x: loose.x + 40, y: loose.y + 30 });
    expect(preview.nodes[copyId ?? '']).toEqual(after.nodes[copyId ?? '']);
    expect(after.nodes[loose.id]).toEqual(loose);
    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().history.document.nodes[copyId ?? '']).toBeUndefined();
  });

  it('does nothing without layers', () => {
    const { document } = sampleDesign();
    expect(startDuplicateDrag(document, [])).toBeNull();
  });
});
