// Where each layer sits on the page: its matrix relative to its parent, its matrix on the
// page (through every parent frame), and the page-space box around it.
import type { DxhDocument } from '../documentModel';
import type { DxhNode } from '../nodes/nodeTypes';
import {
  applyToPoint,
  IDENTITY_MATRIX,
  multiply,
  rotation,
  translation,
  type Matrix,
} from './matrix';
import { rectCorners, rectFromPoints, type Rect } from './rect';

const HALF = 0.5;

/** Moves the layer's top-left corner to (x, y), then rotates around its center. */
export function localMatrix(node: DxhNode): Matrix {
  if (node.rotation === 0) return translation(node.x, node.y);
  const centerX = node.width * HALF;
  const centerY = node.height * HALF;
  return multiply(
    translation(node.x + centerX, node.y + centerY),
    multiply(rotation(node.rotation), translation(-centerX, -centerY)),
  );
}

export function pageMatrix(document: DxhDocument, node: DxhNode): Matrix {
  let matrix = localMatrix(node);
  let parent = document.nodes[node.parentId];
  while (parent) {
    matrix = multiply(localMatrix(parent), matrix);
    parent = document.nodes[parent.parentId];
  }
  return matrix;
}

/** Matrix of the layer's parent on the page (identity for top-level layers). */
export function parentPageMatrix(document: DxhDocument, node: DxhNode): Matrix {
  const parent = document.nodes[node.parentId];
  return parent ? pageMatrix(document, parent) : IDENTITY_MATRIX;
}

export function nodeSizeRect(node: DxhNode): Rect {
  return { x: 0, y: 0, width: node.width, height: node.height };
}

export function boundsWithMatrix(matrix: Matrix, node: DxhNode): Rect {
  return rectFromPoints(
    rectCorners(nodeSizeRect(node)).map((point) => applyToPoint(matrix, point)),
  );
}

export function pageBounds(document: DxhDocument, node: DxhNode): Rect {
  return boundsWithMatrix(pageMatrix(document, node), node);
}

/** The page a layer is on, found by walking up its parents. */
export function pageIdOf(document: DxhDocument, node: DxhNode): string {
  let current: DxhNode = node;
  for (;;) {
    const parent = document.nodes[current.parentId];
    if (!parent) return current.parentId;
    current = parent;
  }
}
