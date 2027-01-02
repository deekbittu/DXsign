// Board tables: a frame holding a grid of cells, row by row. Each cell is a frame with
// one text layer, typed in by double-clicking it. The first row is a header. After every
// change (inside settleDocument) the cells are laid out evenly to fill the table and
// their text is fitted; rows and columns are added or removed from the Table section.
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import {
  createFrame,
  createText,
  DEFAULT_TEXT_WEIGHT,
  solidPaint,
  solidStroke,
  type NodePlacement,
} from '../../document/nodes/createNode';
import type { DxhNode, FrameNode, NodeId, TextNode } from '../../document/nodes/nodeTypes';
import { measureText } from '../../document/nodes/textFit';
import { messages } from '../../ui/messages';
import { fittedFontSize } from '../model/textHolders';

export const TABLE_CELL_WIDTH = 160;
export const TABLE_CELL_HEIGHT = 48;
export const DEFAULT_TABLE_SIZE = 3;
export const MAX_TABLE_SIZE = 20;
const CELL_PADDING = 8;
const CELL_FILL = '#ffffff';
const HEADER_FILL = '#eef1f4';
const BORDER_COLOR = '#b8bec6';
const TEXT_COLOR = '#1f1f1f';
const HEADER_WEIGHT = 600;
const LARGEST_FONT_SIZE = 16;
const SMALLEST_FONT_SIZE = 8;
const FONT_SIZE_STEP = 2;
const CELL_FONT_SIZES: readonly number[] = Array.from(
  { length: (LARGEST_FONT_SIZE - SMALLEST_FONT_SIZE) / FONT_SIZE_STEP + 1 },
  (_, index) => LARGEST_FONT_SIZE - index * FONT_SIZE_STEP,
);

export function isTable(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && node.boardTable !== undefined;
}

function cellNodes(tableId: string, row: number, column: number): [FrameNode, TextNode] {
  const cellId = createId('node');
  const place = { parentId: tableId, x: 0, y: 0, width: 1, height: 1 };
  const cell: FrameNode = {
    ...createFrame(place, messages.whiteboard.cellName(row + 1, column + 1)),
    id: cellId,
    fills: [solidPaint(row === 0 ? HEADER_FILL : CELL_FILL)],
    strokes: [solidStroke(BORDER_COLOR, 1)],
    tableCell: { row, column },
  };
  const text: TextNode = {
    ...createText({ ...place, parentId: cellId }, 'fixed'),
    fills: [solidPaint(TEXT_COLOR)],
    fontWeight: row === 0 ? HEADER_WEIGHT : DEFAULT_TEXT_WEIGHT,
    verticalAlign: 'middle',
  };
  return [cell, text];
}

/** A new table: its frame, then each cell followed by its text. */
export function createTableNodes(
  placement: Omit<NodePlacement, 'width' | 'height'>,
  rows = DEFAULT_TABLE_SIZE,
  columns = DEFAULT_TABLE_SIZE,
): DxhNode[] {
  const table: FrameNode = {
    ...createFrame(
      { ...placement, width: columns * TABLE_CELL_WIDTH, height: rows * TABLE_CELL_HEIGHT },
      messages.whiteboard.tableName,
    ),
    fills: [],
    clipContent: false,
    boardTable: { rows, columns },
  };
  const cells: DxhNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      cells.push(...cellNodes(table.id, row, column));
    }
  }
  return [table, ...cells];
}

/** The table a layer belongs to: itself, the table of its cell, or of its cell's text. */
export function tableOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  let current = node;
  for (let level = 0; current && level <= 2; level += 1) {
    if (isTable(current)) return current;
    current = document.nodes[current.parentId];
  }
  return null;
}

function laidOutCell(table: FrameNode, cell: FrameNode): FrameNode {
  const { rows, columns } = table.boardTable ?? { rows: 1, columns: 1 };
  const info = cell.tableCell ?? { row: 0, column: 0 };
  const width = table.width / columns;
  const height = table.height / rows;
  return { ...cell, x: info.column * width, y: info.row * height, width, height, rotation: 0 };
}

function laidOutText(cell: FrameNode, text: TextNode): TextNode {
  const box = {
    x: CELL_PADDING,
    y: CELL_PADDING,
    width: Math.max(1, cell.width - CELL_PADDING * 2),
    height: Math.max(1, cell.height - CELL_PADDING * 2),
    rotation: 0,
    sizing: 'fixed' as const,
  };
  const placed = { ...text, ...box };
  return { ...placed, fontSize: fittedFontSize(placed, CELL_FONT_SIZES, measureText) };
}

function laidOutTable(document: DxhDocument, table: FrameNode): Record<NodeId, DxhNode> {
  const updates: Record<NodeId, DxhNode> = {};
  for (const cellId of table.childIds) {
    const cell = document.nodes[cellId];
    if (cell?.type !== 'frame') continue;
    const placedCell = laidOutCell(table, cell);
    updates[cellId] = placedCell;
    const text = document.nodes[cell.childIds[0] ?? ''];
    if (text?.type === 'text') updates[text.id] = laidOutText(placedCell, text);
  }
  return updates;
}

/** Lays out the cells of every table that `ids` touch. */
export function settleTables(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  const tables = new Map<NodeId, FrameNode>();
  for (const id of ids) {
    const table = tableOf(document, document.nodes[id]);
    if (table) tables.set(table.id, table);
  }
  if (tables.size === 0) return document;
  const nodes = { ...document.nodes };
  for (const table of tables.values()) Object.assign(nodes, laidOutTable(document, table));
  return { ...document, nodes };
}

function keptEntries(document: DxhDocument, dropped: ReadonlySet<NodeId>) {
  return Object.fromEntries(Object.entries(document.nodes).filter(([id]) => !dropped.has(id)));
}

/**
 * The document with `table` resized to `rows` × `columns`: cells past the new edge are
 * removed, new cells are added, and the table grows or shrinks by whole cells.
 */
export function withTableSize(
  document: DxhDocument,
  table: FrameNode,
  rows: number,
  columns: number,
): DxhDocument {
  const current = table.boardTable;
  if (!current || (current.rows === rows && current.columns === columns)) return document;
  const dropped = new Set<NodeId>();
  const byPlace = new Map<string, NodeId>();
  for (const cellId of table.childIds) {
    const cell = document.nodes[cellId];
    if (cell?.type !== 'frame' || !cell.tableCell) continue;
    const { row, column } = cell.tableCell;
    if (row >= rows || column >= columns)
      [cellId, ...cell.childIds].forEach((id) => dropped.add(id));
    else byPlace.set(`${String(row)},${String(column)}`, cellId);
  }
  const nodes: Record<NodeId, DxhNode> = keptEntries(document, dropped);
  const childIds: NodeId[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const existing = byPlace.get(`${String(row)},${String(column)}`);
      if (existing) childIds.push(existing);
      else {
        const [cell, text] = cellNodes(table.id, row, column);
        nodes[cell.id] = { ...cell, childIds: [text.id] };
        nodes[text.id] = text;
        childIds.push(cell.id);
      }
    }
  }
  const width = (table.width / current.columns) * columns;
  const height = (table.height / current.rows) * rows;
  nodes[table.id] = { ...table, width, height, childIds, boardTable: { rows, columns } };
  return { ...document, nodes };
}

/** The cell of `table` under the page point `at`, or its first cell when there is none. */
export function cellAt(document: DxhDocument, table: FrameNode, at: Point | undefined): NodeId {
  const [first = table.id] = table.childIds;
  if (!at) return first;
  const local = applyToPoint(invert(pageMatrix(document, table)), at);
  const hit = table.childIds.find((id) => {
    const cell = document.nodes[id];
    if (!cell) return false;
    const right = cell.x + cell.width;
    const bottom = cell.y + cell.height;
    return local.x >= cell.x && local.x <= right && local.y >= cell.y && local.y <= bottom;
  });
  return hit ?? first;
}
