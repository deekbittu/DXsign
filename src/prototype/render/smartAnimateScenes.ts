// Keeps the two small scenes smart animate draws from, frame by frame: the arriving frame
// with its layers in between, and the layers only the frame being left has. Layer matches
// are worked out once per transition.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { SceneIndex } from '../../render/scene/sceneIndex';
import { matchLayers, smartAnimateFrame } from '../animation/smartAnimate';

export interface SmartAnimatePair {
  readonly fromId: NodeId;
  readonly toId: NodeId;
}

export class SmartAnimateScenes {
  readonly arriving = new SceneIndex();
  readonly leftovers = new SceneIndex();
  private matchesFor: { key: object; matches: Map<NodeId, NodeId> } | null = null;

  /** Brings both scenes to progress p; `key` identifies the running transition. */
  update(document: DxhDocument, pageId: string, pair: SmartAnimatePair, key: object, p: number) {
    if (this.matchesFor?.key !== key) {
      this.matchesFor = { key, matches: matchLayers(document, pair.fromId, pair.toId) };
    }
    const frame = smartAnimateFrame(document, pageId, pair, this.matchesFor.matches, p);
    this.arriving.sync(frame.arriving, pageId);
    this.leftovers.sync(frame.leftovers, pageId);
  }
}
