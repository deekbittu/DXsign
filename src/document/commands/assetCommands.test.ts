// Checks adding an asset and combining commands into one undoable step.
import { createDocument } from '../createDocument';
import { addAssetCommand } from './addAsset';
import { combineCommands } from './combineCommands';
import { renameDocumentCommand } from './renameDocument';

const asset = { id: 'asset_photo', name: 'photo.png', mimeType: 'image/png', data: 'AAAA' };

describe('asset commands', () => {
  it('adds an asset and removes it again on undo', () => {
    const document = createDocument();
    const command = addAssetCommand('Add image', asset);
    const added = command.do(document);
    expect(added.assets.asset_photo).toEqual(asset);
    expect(command.undo(added).assets).toEqual({});
  });

  it('runs combined commands in order and undoes them in reverse', () => {
    const document = createDocument();
    const command = combineCommands('Add image', [
      addAssetCommand('Add image', asset),
      renameDocumentCommand(document.name, 'Poster'),
    ]);
    const done = command.do(document);
    expect(done.name).toBe('Poster');
    expect(done.assets.asset_photo).toBeDefined();
    const undone = command.undo(done);
    expect(undone.name).toBe(document.name);
    expect(undone.assets).toEqual({});
  });
});
