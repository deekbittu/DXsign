// Checks the HTML prototype dialog's actions: saving the prototype and sample-data.json,
// importing JSON and CSV sample data (undoably), and the errors when either fails.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter } from '../../platform/platformAdapter';
import { getProblemReporter } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { reactExportFixture } from '../reactExport/reactExportFixture';
import {
  exportHtmlPrototype,
  importSampleData,
  restoreMadeUpData,
  saveSampleDataJson,
} from './prototypeExport';

vi.mock('../../io/export/svgExport', () => ({
  exportSvg: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
}));

const saveTextFileAs =
  vi.fn<(text: string, options: { suggestedName: string }) => Promise<string | null>>();
const openTextFile = vi.fn<() => Promise<{ name: string; text: string } | null>>();

function current() {
  return useDocumentStore.getState().history.document;
}

beforeEach(() => {
  saveTextFileAs.mockReset();
  openTextFile.mockReset();
  const errorLog = { add: () => Promise.resolve() };
  setPlatform({ files: { saveTextFileAs, openTextFile }, errorLog } as unknown as PlatformAdapter);
  useDocumentStore.getState().loadDocument(reactExportFixture().document);
});

describe('exportHtmlPrototype', () => {
  it('saves one HTML file named after the design', async () => {
    saveTextFileAs.mockResolvedValue('Sample prototype.html');
    const { document, frameIds } = reactExportFixture();
    expect(await exportHtmlPrototype(document, frameIds)).toBe(true);
    const [html, options] = saveTextFileAs.mock.calls[0] ?? [];
    expect(html).toContain('<!doctype html>');
    expect(options?.suggestedName).toBe(messages.htmlPrototype.fileName(document.name));
  });

  it('explains when the prototype cannot be saved', async () => {
    saveTextFileAs.mockRejectedValue(new Error('disk full'));
    const { document, frameIds } = reactExportFixture();
    expect(await exportHtmlPrototype(document, frameIds)).toBe(false);
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-EXPORT-003');
  });
});

describe('sample data actions', () => {
  it('saves sample-data.json', async () => {
    saveTextFileAs.mockResolvedValue('sample-data.json');
    const { document, frameIds } = reactExportFixture();
    await saveSampleDataJson(document, frameIds);
    const [json, options] = saveTextFileAs.mock.calls[0] ?? [];
    expect(options?.suggestedName).toBe('sample-data.json');
    expect(Object.keys(JSON.parse(json ?? '{}') as object)).toEqual(['Orders']);
  });

  it('imports JSON, then CSV into the chosen list, and restores made-up data', async () => {
    openTextFile.mockResolvedValueOnce({
      name: 'data.json',
      text: '{"Orders":[{"customer":"Ada"}]}',
    });
    await importSampleData(current(), 'Orders');
    expect(current().sampleData).toEqual({ Orders: [{ customer: 'Ada' }] });
    openTextFile.mockResolvedValueOnce({ name: 'orders.csv', text: 'customer\nLee\nKim\n' });
    await importSampleData(current(), 'Orders');
    expect(current().sampleData?.Orders).toHaveLength(2);
    useDocumentStore.getState().undo();
    expect(current().sampleData?.Orders).toHaveLength(1);
    restoreMadeUpData();
    expect(current()).not.toHaveProperty('sampleData');
  });

  it('explains when the sample data cannot be read', async () => {
    openTextFile.mockResolvedValueOnce({ name: 'bad.json', text: '{not json' });
    await importSampleData(current(), 'Orders');
    expect(getProblemReporter().sessionProblems()[0]?.code).toBe('DXH-DATA-001');
    expect(current()).not.toHaveProperty('sampleData');
  });
});
