// Checks the links inside a document that a JSON Schema cannot express: every layer a page
// lists must exist, and every layer's parent must be a page or another layer.
import type { DxhDocument } from '../document/documentModel';
import type { JsonPath } from './locateJsonPath';

export interface ReferenceProblem {
  readonly kind: 'missing-layer' | 'missing-parent' | 'id-mismatch';
  readonly path: JsonPath;
  readonly detail: string;
}

function checkPages(document: DxhDocument): ReferenceProblem | null {
  for (const [pageIndex, page] of document.pages.entries()) {
    for (const [childIndex, childId] of page.childIds.entries()) {
      if (!(childId in document.nodes)) {
        return {
          kind: 'missing-layer',
          path: ['pages', pageIndex, 'childIds', childIndex],
          detail: childId,
        };
      }
    }
  }
  return null;
}

function checkNodes(document: DxhDocument): ReferenceProblem | null {
  const pageIds = new Set(document.pages.map((page) => page.id));
  for (const [key, node] of Object.entries(document.nodes)) {
    if (node.id !== key) return { kind: 'id-mismatch', path: ['nodes', key, 'id'], detail: key };
    if (!pageIds.has(node.parentId) && !(node.parentId in document.nodes)) {
      return { kind: 'missing-parent', path: ['nodes', key, 'parentId'], detail: node.parentId };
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
