// Checks that a command built from an edit function undoes exactly what the edit changed.
import { sampleDesign } from '../../testing/sampleDesign';
import { withoutNodes } from '../nodes/nodeRecords';
import { editCommand } from './editCommand';

describe('editCommand', () => {
  it('restores changed, added and removed layers and pages', () => {
    const { document, loose, frame } = sampleDesign();
    const command = editCommand('Edit', (current) => ({
      ...current,
      nodes: {
        ...withoutNodes(current.nodes, [loose.id]),
        [frame.id]: { ...frame, name: 'Renamed' },
        node_new: { ...loose, id: 'node_new' },
      },
      pages: current.pages.map((page) => ({ ...page, name: 'Changed' })),
    }));
    const after = command.do(document);
    expect(after.nodes[frame.id]?.name).toBe('Renamed');
    expect(command.undo(after)).toEqual(document);
  });
});
