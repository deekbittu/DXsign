// Board elements that follow from an edit: sticky notes, shapes and tables fit their text, then
// connectors follow the layers they attach to. Runs inside settleDocument.
import type { DxhDocument } from '../document/documentModel';
import type { NodeId } from '../document/nodes/nodeTypes';
import { settleConnectors } from './connectors/connectorSettle';
import { settleBoardShapes } from './shapes/boardShapes';
import { settleStickies } from './stickies/stickyFit';
import { settleTables } from './tables/tables';

export function settleBoard(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  const fitted = settleTables(settleBoardShapes(settleStickies(after, ids), ids), ids);
  return settleConnectors(before, fitted, ids);
}
