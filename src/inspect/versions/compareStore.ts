// What the Compare view shows: which two documents (a saved version, the current design or
// another .dxh file), which frame, and side by side or overlaid with a slider.
import { create } from 'zustand';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';

/** "current", "file" or a saved version's ID. */
export type CompareSourceKey = string;
export const CURRENT_SOURCE = 'current';
export const FILE_SOURCE = 'file';

export type CompareMode = 'side' | 'overlay';

/** Half way: the overlay starts with each side showing half. */
const START_REVEAL = 50;

export interface OtherFile {
  readonly name: string;
  readonly document: DxhDocument;
}

interface CompareState {
  readonly isOpen: boolean;
  readonly before: CompareSourceKey;
  readonly after: CompareSourceKey;
  /** The frame in the "after" document; the "before" frame is matched to it. */
  readonly frameId: NodeId | null;
  readonly mode: CompareMode;
  /** Overlay slider: how much of the "after" image shows, 0 to 100. */
  readonly reveal: number;
  readonly otherFile: OtherFile | null;
}

const CLOSED: CompareState = {
  isOpen: false,
  before: CURRENT_SOURCE,
  after: CURRENT_SOURCE,
  frameId: null,
  mode: 'side',
  reveal: START_REVEAL,
  otherFile: null,
};

export const useCompareStore = create<CompareState>()(() => CLOSED);

/** Opens Compare: the newest version against the current design, on the given frame. */
export function openCompare(newestVersionId: string | null, frameId: NodeId | null): void {
  useCompareStore.setState({
    ...CLOSED,
    isOpen: true,
    before: newestVersionId ?? CURRENT_SOURCE,
    frameId,
  });
}

export function closeCompare(): void {
  useCompareStore.setState(CLOSED);
}

export function updateCompare(change: Partial<Omit<CompareState, 'isOpen'>>): void {
  useCompareStore.setState(change);
}
