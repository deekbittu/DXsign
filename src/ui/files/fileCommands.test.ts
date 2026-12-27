// Checks the file commands against a stand-in platform: new, open (good and broken files),
// save, save as, and the unsaved-changes question.
import { renameDocumentCommand } from '../../document/commands/renameDocument';
import { createDocument } from '../../document/createDocument';
import {
  selectDocument,
  selectHasUnsavedChanges,
  useDocumentStore,
} from '../../document/documentStore';
import { useCurrentFileStore } from '../../io/currentFileStore';
import { writeDxh } from '../../io/writeDxh';
import { setPlatform } from '../../platform/getPlatform';
import type { FileLocation, OpenedTextFile, PlatformAdapter } from '../../platform/platformAdapter';
import { PlatformError } from '../../platform/platformError';
import { getProblemReporter } from '../feedback/problems';
import { useViewStore } from '../shell/viewStore';
import { useFileDialogStore } from './fileDialogStore';
import { closeDesign, newDesign, openDesign, saveDesign } from './fileCommands';

const posterLocation: FileLocation = { kind: 'handle', name: 'Poster.dxh' };

function fakePlatform(options: { opened?: OpenedTextFile | null; saveError?: Error } = {}) {
  const saved: string[] = [];
  const platform = {
    files: {
      canSaveInPlace: true,
      openTextFile: vi.fn(() => Promise.resolve(options.opened ?? null)),
      openBinaryFile: vi.fn(() => Promise.resolve(null)),
      reopenTextFile: vi.fn(),
      saveTextFile: vi.fn((_location: FileLocation, text: string) => {
        if (options.saveError) return Promise.reject(options.saveError);
        saved.push(text);
        return Promise.resolve();
      }),
      saveTextFileAs: vi.fn((text: string) => {
        saved.push(text);
        return Promise.resolve(posterLocation);
      }),
    },
    recentFiles: { list: vi.fn(), remember: vi.fn(() => Promise.resolve()), remove: vi.fn() },
    recovery: {
      save: vi.fn(() => Promise.resolve()),
      latest: vi.fn(() => Promise.resolve(null)),
      remove: vi.fn(() => Promise.resolve()),
      clear: vi.fn(() => Promise.resolve()),
    },
    errorLog: {
      add: () => Promise.resolve(),
      listRecent: () => Promise.resolve([]),
      clear: () => Promise.resolve(),
    },
  };
  setPlatform(platform as unknown as PlatformAdapter);
  return { platform, saved };
}

function openedFile(text: string): OpenedTextFile {
  return { name: 'Poster.dxh', text, sizeInBytes: text.length, location: posterLocation };
}

describe('file commands', () => {
  beforeEach(() => {
    useDocumentStore.getState().loadDocument(createDocument('Start'));
    useCurrentFileStore.setState({ location: null });
    useViewStore.setState({ view: 'editor' });
    useFileDialogStore.setState({ dialog: null });
  });

  it('creates a new design and shows the editor', async () => {
    fakePlatform();
    useViewStore.setState({ view: 'start' });
    await newDesign();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Untitled design');
    expect(useViewStore.getState().view).toBe('editor');
  });

  it('opens a valid file, remembers it and shows the editor', async () => {
    const { platform } = fakePlatform({ opened: openedFile(writeDxh(createDocument('Poster'))) });
    await openDesign();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Poster');
    expect(useCurrentFileStore.getState().location).toBe(posterLocation);
    expect(platform.recentFiles.remember).toHaveBeenCalledOnce();
  });

  it('explains a broken file in a dialog and keeps the current work', async () => {
    fakePlatform({ opened: openedFile('{\n  "formatVersion": 1\n  "type": "design"\n}') });
    await openDesign();
    expect(useFileDialogStore.getState().dialog).toMatchObject({
      kind: 'openProblem',
      fileName: 'Poster.dxh',
      key: 'fileSyntax',
      where: 'Line 2 is missing a comma at the end.',
    });
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Start');
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-FILE-002');
  });

  it('asks before replacing unsaved changes', async () => {
    fakePlatform();
    useDocumentStore.getState().execute(renameDocumentCommand('Start', 'Changed'));
    await newDesign();
    const dialog = useFileDialogStore.getState().dialog;
    expect(dialog).toMatchObject({ kind: 'unsaved', documentName: 'Changed' });
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Changed');
    if (dialog?.kind === 'unsaved') await dialog.proceed();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Untitled design');
  });

  it('saves as, then saves in place, and clears unsaved changes', async () => {
    const { platform, saved } = fakePlatform();
    useDocumentStore.getState().execute(renameDocumentCommand('Start', 'Poster'));
    expect(await saveDesign()).toBe(true);
    expect(platform.files.saveTextFileAs).toHaveBeenCalledOnce();
    expect(await saveDesign()).toBe(true);
    expect(platform.files.saveTextFile).toHaveBeenCalledOnce();
    expect(saved[1]).toContain('"name": "Poster"');
    expect(selectHasUnsavedChanges(useDocumentStore.getState())).toBe(false);
    expect(platform.recovery.remove).toHaveBeenCalled();
  });

  it('reports a failed save (DXH-FILE-006) and keeps the changes unsaved', async () => {
    fakePlatform({ saveError: new PlatformError('write-failed', 'disk full') });
    useCurrentFileStore.setState({ location: posterLocation });
    useDocumentStore.getState().execute(renameDocumentCommand('Start', 'Poster'));
    expect(await saveDesign()).toBe(false);
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-FILE-006');
    expect(selectHasUnsavedChanges(useDocumentStore.getState())).toBe(true);
  });

  it('reports a refused permission as DXH-FILE-007', async () => {
    fakePlatform({ saveError: new PlatformError('permission-denied', 'denied') });
    useCurrentFileStore.setState({ location: posterLocation });
    await saveDesign();
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-FILE-007');
  });

  it('goes back to the start screen when closing a saved design', async () => {
    fakePlatform();
    await closeDesign();
    expect(useViewStore.getState().view).toBe('start');
  });
});
