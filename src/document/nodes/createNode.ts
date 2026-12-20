// Creates new layers with sensible defaults. Callers give the position and size.
import { messages } from '../../ui/messages';
import { createId } from '../createId';
import type { FrameNode, Paint, RectangleNode } from './nodeTypes';

export const DEFAULT_SHAPE_COLOR = '#d9d9d9';
export const DEFAULT_FRAME_COLOR = '#ffffff';

export interface NodePlacement {
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function solidPaint(color: string, opacity = 1): Paint {
  return { type: 'solid', color, opacity, visible: true };
}

function baseFields(placement: NodePlacement) {
  return { ...placement, rotation: 0, visible: true, locked: false, opacity: 1 };
}

export function createRectangle(placement: NodePlacement, name?: string): RectangleNode {
  return {
    id: createId('node'),
    type: 'rectangle',
    name: name ?? messages.layers.defaultNames.rectangle,
    ...baseFields(placement),
    fills: [solidPaint(DEFAULT_SHAPE_COLOR)],
    cornerRadius: 0,
  };
}

export function createFrame(placement: NodePlacement, name?: string): FrameNode {
  return {
    id: createId('node'),
    type: 'frame',
    name: name ?? messages.layers.defaultNames.frame,
    ...baseFields(placement),
    fills: [solidPaint(DEFAULT_FRAME_COLOR)],
    cornerRadius: 0,
    clipContent: true,
    childIds: [],
    layoutGrids: [],
  };
}
