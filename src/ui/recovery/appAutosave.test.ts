// Checks that autosave failures show the right message once: storage full (DXH-STORE-001)
// or any other failure (DXH-STORE-002).
import { renameDocumentCommand } from '../../document/commands/renameDocument';
import { createDocument } from '../../document/createDocument';
import { useDocumentStore } from '../../document/documentStore';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter, RecoveryStore } from '../../platform/platformAdapter';
import { PlatformError } from '../../platform/platformError';
import { getProblemReporter } from '../feedback/problems';
import { messages } from '../messages';
import { createAppAutosaver } from './appAutosave';

function failingRecovery(error: Error): RecoveryStore {
  return {
    save: () => Promise.reject(error),
    latest: () => Promise.resolve(null),
    remove: () => Promise.resolve(),
    clear: () => Promise.resolve(),
  };
}

function newProblemCodes(before: number): string[] {
  const problems = getProblemReporter().sessionProblems();
  return problems.slice(0, problems.length - before).map((problem) => problem.code);
}

describe('app autosave', () => {
  beforeAll(() => {
    setPlatform({
      errorLog: {
        add: () => Promise.resolve(),
        listRecent: () => Promise.resolve([]),
        clear: () => Promise.resolve(),
      },
    } as unknown as PlatformAdapter);
  });

  beforeEach(() => {
    useDocumentStore.getState().loadDocument(createDocument('Poster'));
    useDocumentStore.getState().execute(renameDocumentCommand('Poster', 'Flyer'));
  });

  it('explains full storage once, however often autosave runs', async () => {
    const before = getProblemReporter().sessionProblems().length;
    const autosaver = createAppAutosaver(
      failingRecovery(new PlatformError('storage-full', 'QuotaExceededError')),
    );
    await autosaver.saveNow();
    await autosaver.saveNow();
    expect(newProblemCodes(before)).toEqual(['DXH-STORE-001']);
    expect(getProblemReporter().sessionProblems()[0]?.message).toBe(
      `${messages.errors.storageFull.what} (Autosave)`,
    );
  });

  it('explains other autosave failures as DXH-STORE-002', async () => {
    const before = getProblemReporter().sessionProblems().length;
    await createAppAutosaver(
      failingRecovery(new PlatformError('write-failed', 'blocked')),
    ).saveNow();
    expect(newProblemCodes(before)).toEqual(['DXH-STORE-002']);
  });
});
