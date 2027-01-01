// Works out what the presentation draws: the current screen and its open overlays, placed
// in the window, with each overlay's background dimming.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { Rect } from '../../document/geometry/rect';
import { DEFAULT_OVERLAY, DEFAULT_PRESENTATION } from '../model/reactionDefaults';
import type { OverlaySettings, PresentationSettings } from '../model/reactionTypes';
import { layoutPlayer, type OverlayInput, type PlayerLayout, type Size } from './playerLayout';
import type { PlayerView } from './playerState';

export interface PlayerFrames {
  readonly layout: PlayerLayout;
  readonly overlayBackgrounds: readonly OverlaySettings['background'][];
}

function frameBounds(document: DxhDocument, id: NodeId): Rect | null {
  const node = document.nodes[id];
  if (node?.type !== 'frame') return null;
  return { x: node.x, y: node.y, width: node.width, height: node.height };
}

function overlayInputs(document: DxhDocument, overlayIds: readonly NodeId[]): OverlayInput[] {
  return overlayIds.flatMap((frameId) => {
    const node = document.nodes[frameId];
    const bounds = frameBounds(document, frameId);
    if (node?.type !== 'frame' || !bounds) return [];
    return [{ frameId, bounds, settings: node.overlay ?? DEFAULT_OVERLAY }];
  });
}

/** The page's presentation settings, or the defaults. */
export function presentationOf(document: DxhDocument, pageId: string): PresentationSettings {
  const page = document.pages.find((candidate) => candidate.id === pageId);
  return page?.presentation ?? DEFAULT_PRESENTATION;
}

/** Null when the screen is gone (its frame was deleted while presenting). */
export function playerFrames(
  document: DxhDocument,
  view: PlayerView,
  viewport: Size,
  device: Size | null,
): PlayerFrames | null {
  const screen = frameBounds(document, view.screenId);
  if (!screen) return null;
  const overlays = overlayInputs(document, view.overlayIds);
  return {
    layout: layoutPlayer(viewport, device, { frameId: view.screenId, bounds: screen }, overlays),
    overlayBackgrounds: overlays.map((overlay) => overlay.settings.background),
  };
}
