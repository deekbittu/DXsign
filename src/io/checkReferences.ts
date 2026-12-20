// Checks the links inside a document that a JSON Schema cannot express: every layer a page
// or frame lists must exist and name that page or frame as its parent, and every layer's
// parent must be a page or a frame.
import type { DxhDocument } from '../document/documentModel';
import { isContainer } from '../document/nodes/nodeTypes';
import type { JsonPath } from './locateJsonPath';

export interface ReferenceProblem {
  readonly kind: 'missing-layer' | 'missing-parent' | 'id-mismatch' | 'wrong-parent';
  readonly path: JsonPath;
  readonly detail: string;
}

function checkChildList(
  document: DxhDocument,
  parentId: string,
  childIds: readonly string[],
  basePath: JsonPath,
): ReferenceProblem | null {
  for (const [index, childId] of childIds.entries()) {
    const child = document.nodes[childId];
    const path = [...basePath, 'childIds', index];
    if (!child) return { kind: 'missing-layer', path, detail: childId };
    if (child.parentId !== parentId) return { kind: 'wrong-parent', path, detail: childId };
  }
  return null;
}

function checkPages(document: DxhDocument): ReferenceProblem | null {
  for (const [pageIndex, page] of document.pages.entries()) {
    const problem = checkChildList(document, page.id, page.childIds, ['pages', pageIndex]);
    if (problem) return problem;
  }
  return null;
}

function checkNodes(document: DxhDocument): ReferenceProblem | null {
  const pageIds = new Set(document.pages.map((page) => page.id));
  for (const [key, node] of Object.entries(document.nodes)) {
    if (node.id !== key) return { kind: 'id-mismatch', path: ['nodes', key, 'id'], detail: key };
    const parent = document.nodes[node.parentId];
    if (!pageIds.has(node.parentId) && !(parent && isContainer(parent))) {
      return { kind: 'missing-parent', path: ['nodes', key, 'parentId'], detail: node.parentId };
    }
    if (isContainer(node)) {
      const problem = checkChildList(document, node.id, node.childIds, ['nodes', key]);
      if (problem) return problem;
    }
  }
  return null;
}

function checkAssets(document: DxhDocument): ReferenceProblem | null {
  for (const [key, asset] of Object.entries(document.assets)) {
    if (asset.id !== key) return { kind: 'id-mismatch', path: ['assets', key, 'id'], detail: key };
  }
  return null;
}

export function checkReferences(document: DxhDocument): ReferenceProblem | null {
  return checkPages(document) ?? checkNodes(document) ?? checkAssets(document);
}
