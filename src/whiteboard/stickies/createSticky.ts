// Builds a new sticky note: a colored frame with rounded corners and a soft shadow,
// holding the note's text and, when a name is set in Settings, an author label. The
// text is placed and sized by stickyFit when the note is added.
import { createId } from '../../document/createId';
import {
  createFrame,
  createText,
  solidPaint,
  type NodePlacement,
} from '../../document/nodes/createNode';
import type { DxhNode, FrameNode, TextNode } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { STICKY_COLOR_VALUES, type StickyColor } from '../model/boardTypes';

/** Width and height of a new sticky note. */
export const STICKY_SIZE = 200;
const CORNER_RADIUS = 4;
const TEXT_COLOR = '#1f1f1f';
const SHADOW = {
  type: 'drop-shadow',
  color: '#000000',
  opacity: 0.18,
  x: 0,
  y: 2,
  blur: 6,
  spread: 0,
  visible: true,
} as const;

function stickyBody(parentId: string): TextNode {
  const text = createText({ parentId, x: 0, y: 0, width: 1, height: 1 }, 'fixed');
  return {
    ...text,
    fills: [solidPaint(TEXT_COLOR)],
    textAlign: 'center',
    verticalAlign: 'middle',
  };
}

function authorLabel(parentId: string, author: string): TextNode {
  const text = createText({ parentId, x: 0, y: 0, width: 1, height: 1 }, 'fixed');
  return {
    ...text,
    name: messages.whiteboard.authorLabelName,
    characters: author,
    locked: true,
    opacity: 0.6,
    fills: [solidPaint(TEXT_COLOR)],
  };
}

/** The note's frame, then its text, then its author label (when `author` is not empty). */
export function createStickyNodes(
  placement: NodePlacement,
  color: StickyColor,
  author: string,
): DxhNode[] {
  const frameId = createId('node');
  const trimmed = author.trim();
  const frame: FrameNode = {
    ...createFrame(placement, messages.whiteboard.stickyName),
    id: frameId,
    cornerRadius: CORNER_RADIUS,
    fills: [solidPaint(STICKY_COLOR_VALUES[color])],
    effects: [SHADOW],
    sticky: trimmed === '' ? { color } : { color, author: trimmed },
  };
  const body = stickyBody(frameId);
  return trimmed === '' ? [frame, body] : [frame, body, authorLabel(frameId, trimmed)];
}
