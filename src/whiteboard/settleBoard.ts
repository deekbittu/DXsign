// Board elements that follow from an edit: sticky notes and shapes fit their text, then
// connectors follow the layers they attach to. Runs inside settleDocument.
import type { DxhDocument } from '../document/documentModel';
import type { NodeId } from '../document/nodes/nodeTypes';
import { settleConnectors } from './connectors/connectorSettle';
import { settleBoardShapes } from './shapes/boardShapes';
import { settleStickies } from './stickies/stickyFit';

export function settleBoard(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  const fitted = settleBoardShapes(settleStickies(after, ids), ids);
  return settleConnectors(before, fitted, ids);
}
