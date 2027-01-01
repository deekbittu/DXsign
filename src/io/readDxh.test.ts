// Checks reading .dxh files: good files open, and every kind of bad file gives a clear,
// located problem instead of a crash.
import { createDocument } from '../document/createDocument';
import { createFrame } from '../document/nodes/createNode';
import { describeReadProblem } from './describeReadProblem';
import { readDxh, type DxhReadResult } from './readDxh';
import { writeDxh } from './writeDxh';

function validText(): string {
  const document = createDocument('Poster');
  const pageId = document.pages[0]?.id ?? '';
  const frame = {
    ...createFrame({ parentId: pageId, x: 0, y: 0, width: 100, height: 100 }, 'Frame 1'),
    id: 'node_frame1',
  };
  return writeDxh({
    ...document,
    pages: [{ id: pageId, name: 'Page 1', childIds: ['node_frame1'] }],
    nodes: { node_frame1: frame },
  });
}

function problemOf(result: DxhReadResult) {
  if (result.ok) throw new Error('Expected a problem');
  return describeReadProblem(result.problem);
}

function replaceLine(text: string, match: string, replacement: string): string {
  return text.replace(match, replacement);
}

describe('readDxh', () => {
  it('opens a file it wrote, unchanged', () => {
    const text = validText();
    const result = readDxh(text);
    expect(result.ok && writeDxh(result.document)).toBe(text);
  });

  it('keeps imported sample data and data marks', () => {
    const plain = readDxh(validText());
    if (!plain.ok) throw new Error('Expected the file to open');
    const frame = plain.document.nodes.node_frame1;
    if (frame?.type !== 'frame') throw new Error('Expected the frame');
    const nodes = {
      node_frame1: { ...frame, dataBinding: { role: 'list' as const, name: 'Orders' } },
    };
    const sampleData = { Orders: [{ customer: 'Ada' }] };
    const text = writeDxh({ ...plain.document, nodes, sampleData });
    const result = readDxh(text);
    expect(result.ok && result.document.sampleData).toEqual(sampleData);
    expect(result.ok && result.document.nodes.node_frame1).toMatchObject({
      dataBinding: { role: 'list' },
    });
  });

  it('keeps versions saved inside the file apart from the document', () => {
    const plain = readDxh(validText());
    if (!plain.ok) throw new Error('Expected the file to open');
    expect(plain.versions).toEqual([]);
    const version = {
      id: 'version_1',
      name: 'First draft',
      savedAt: '2027-01-02T10:00:00.000Z',
      document: { ...plain.document, formatVersion: 10 },
    };
    const text = writeDxh(plain.document, [version]);
    const result = readDxh(text);
    if (!result.ok) throw new Error('Expected the file with versions to open');
    expect(result.versions).toEqual([version]);
    expect(result.document).toEqual(plain.document);
    expect(writeDxh(result.document, result.versions)).toBe(text);
  });

  it('reports a missing comma on the line where the comma belongs', () => {
    const text = replaceLine(validText(), '"type": "design",', '"type": "design"');
    const lineWithoutComma =
      text.split('\n').findIndex((line) => line.includes('"type": "design"')) + 1;
    const problem = problemOf(readDxh(text));
    expect(problem.key).toBe('fileSyntax');
    expect(problem.line).toBe(lineWithoutComma);
    expect(problem.where).toBe(`Line ${String(lineWithoutComma)} is missing a comma at the end.`);
  });

  it('reports comments as not allowed', () => {
    const problem = problemOf(readDxh(`// note\n${validText()}`));
    expect(problem.where).toBe('Line 1 has a comment, which .dxh files don’t allow.');
  });

  it('reports a missing required property with its place', () => {
    const text = replaceLine(validText(), '"name": "Poster",', '');
    const problem = problemOf(readDxh(text));
    expect(problem.key).toBe('fileInvalid');
    expect(problem.where).toBe('Line 1: the file is missing the required property "name".');
  });

  it('points to a misspelled property', () => {
    const text = replaceLine(validText(), '"childIds"', '"childIDs"');
    const lineWithTypo = text.split('\n').findIndex((line) => line.includes('"childIDs"')) + 1;
    const problem = problemOf(readDxh(text));
    expect(problem.line).toBe(lineWithTypo);
    expect(problem.where).toContain('pages → item 1 → childIDs is not a known property');
  });

  it('reports a layer a page lists but the file does not contain', () => {
    const text = replaceLine(
      validText(),
      '"childIds": [\n        "node_frame1"',
      '"childIds": [\n        "node_missing"',
    );
    expect(problemOf(readDxh(text)).where).toContain(
      'lists layer "node_missing", which isn’t in "nodes"',
    );
  });

  it('explains wrong value types in plain words', () => {
    const text = replaceLine(validText(), '"name": "Frame 1"', '"name": 42');
    expect(problemOf(readDxh(text)).where).toContain(
      'nodes → node_frame1 → name should be text in quotes',
    );
  });

  it('recognises files from a newer DXH Studio', () => {
    const text = replaceLine(validText(), '"formatVersion": 11', '"formatVersion": 12');
    const problem = problemOf(readDxh(text));
    expect(problem).toEqual({ key: 'fileNewer', where: 'It uses format version 12.', line: null });
  });

  it('recognises files that are not DXH Studio files', () => {
    expect(problemOf(readDxh('[1, 2, 3]')).key).toBe('fileNotDxh');
    expect(problemOf(readDxh('{"hello": "world"}')).key).toBe('fileNotDxh');
  });

  it('never throws, whatever the input', () => {
    for (const text of ['', ' ', 'null', '"text"', '{', '{"formatVersion": 2}', '\u0000']) {
      expect(() => readDxh(text)).not.toThrow();
      const result = readDxh(text);
      if (!result.ok)
        expect(describeReadProblem(result.problem).where).not.toMatch(/undefined|NaN|null/);
    }
  });
});
