// Splits a change of view into what stays still, what leaves and what arrives. A new
// screen replaces everything; opening or closing an overlay only moves that overlay.
import type { NodeId } from '../../document/nodes/nodeTypes';
import { visibleFrames, type PlayerView } from '../player/playerState';

export interface TransitionLayers {
  readonly still: readonly NodeId[];
  readonly leaving: readonly NodeId[];
  readonly arriving: readonly NodeId[];
}

export function transitionLayers(from: PlayerView, to: PlayerView): TransitionLayers {
  if (from.screenId !== to.screenId) {
    return { still: [], leaving: visibleFrames(from), arriving: visibleFrames(to) };
  }
  const before = new Set(from.overlayIds);
  const after = new Set(to.overlayIds);
  return {
    still: [to.screenId, ...to.overlayIds.filter((id) => before.has(id))],
    leaving: from.overlayIds.filter((id) => !after.has(id)),
    arriving: to.overlayIds.filter((id) => !before.has(id)),
  };
}
