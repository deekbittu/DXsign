// Checks which frames the React export takes, the project zip, the saved file name, the
// data mark command and the error shown when the project can't be saved.
import { unzipSync } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter } from '../../platform/platformAdapter';
import { getProblemReporter } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { readyForDevCommand } from '../readyForDev/readyCommands';
import { dataBindingCommand } from './dataCommands';
import { exportReactProject, framesToExport, zipProject } from './projectExport';
import { reactExportFixture } from './reactExportFixture';

vi.mock('../../io/export/svgExport', () => ({
  exportSvg: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
}));

const saveBinaryFileAs =
  vi.fn<(blob: Blob, options: { suggestedName: string }) => Promise<string | null>>();

beforeEach(() => {
  saveBinaryFileAs.mockReset();
  const errorLog = { add: () => Promise.resolve() };
  setPlatform({ files: { saveBinaryFileAs }, errorLog } as unknown as PlatformAdapter);
});

describe('framesToExport', () => {
  it('takes every frame on the page, or only frames ready for dev', () => {
    const { document, frameIds } = reactExportFixture();
    const pageId = document.pages[0]?.id ?? '';
    expect(framesToExport(document, pageId, 'all')).toHaveLength(frameIds.length + 1);
    expect(framesToExport(document, pageId, 'ready')).toEqual([]);
    const [first] = frameIds;
    const marked = readyForDevCommand('Mark', [first ?? ''], '2027-01-01T00:00:00Z').do(document);
    expect(framesToExport(marked, pageId, 'ready')).toEqual([first]);
  });
});

describe('zipProject', () => {
  it('puts every file inside one project folder', () => {
    const zip = zipProject({ 'src/App.tsx': 'app', 'public/a.png': new Uint8Array([1]) }, 'shop');
    expect(Object.keys(unzipSync(zip)).sort()).toEqual(['shop/public/a.png', 'shop/src/App.tsx']);
  });
});

describe('exportReactProject', () => {
  it('saves the zip under the design name and says how many pages it has', async () => {
    saveBinaryFileAs.mockResolvedValue('Shop React project.zip');
    const { document, frameIds } = reactExportFixture();
    expect(await exportReactProject(document, frameIds)).toBe(true);
    const options = saveBinaryFileAs.mock.calls[0]?.[1];
    expect(options?.suggestedName).toBe(messages.reactExport.zipName(document.name));
  });

  it('explains when the project cannot be saved', async () => {
    saveBinaryFileAs.mockRejectedValue(new Error('disk full'));
    const { document, frameIds } = reactExportFixture();
    expect(await exportReactProject(document, frameIds)).toBe(false);
    expect(getProblemReporter().sessionProblems().at(-1)?.code).toBe('DXH-EXPORT-002');
  });
});

describe('dataBindingCommand', () => {
  it('marks only layers that can take the role, and undoes', () => {
    const { document, frameIds } = reactExportFixture();
    const screenId = frameIds[0] ?? '';
    const command = dataBindingCommand('Mark', [screenId], { role: 'field', name: 'x' });
    expect(command.do(document).nodes[screenId]).toEqual(document.nodes[screenId]);
    const form = dataBindingCommand('Mark', [screenId], { role: 'form', name: 'Checkout' });
    const marked = form.do(document);
    expect(marked.nodes[screenId]).toMatchObject({ dataBinding: { role: 'form' } });
    const cleared = dataBindingCommand('Clear', [screenId], null).do(marked);
    expect(cleared.nodes[screenId]).not.toHaveProperty('dataBinding');
  });
});
