// Where the presentation view puts the screen and its overlays. The device (its set size,
// or the start screen's size) is fitted in the window, never enlarged, and centred;
// overlays sit in it at their chosen position. Placements map screen pixels to page
// coordinates and back, for drawing and for finding what was clicked.
import type { Point } from '../../document/geometry/matrix';
import type { Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { OverlaySettings } from '../model/reactionTypes';

/** Space kept around the device, in CSS pixels. */
export const DEVICE_MARGIN_PX = 48;
/** The design is shown at most at its real size. */
const MAX_SCALE = 1;
const HALF = 0.5;

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Placement {
  readonly frameId: NodeId;
  /** The frame's box on the page. */
  readonly bounds: Rect;
  /** Where its top-left corner is drawn, in CSS pixels. */
  readonly origin: Point;
}

export interface PlayerLayout {
  /** The device's screen area, in CSS pixels. */
  readonly device: Rect;
  /** Page units to CSS pixels. */
  readonly scale: number;
  /** The screen first, then each overlay, bottom to top. */
  readonly placements: readonly Placement[];
}

export interface OverlayInput {
  readonly frameId: NodeId;
  readonly bounds: Rect;
  readonly settings: OverlaySettings;
}

function fitDevice(viewport: Size, device: Size): { device: Rect; scale: number } {
  const room = {
    width: Math.max(1, viewport.width - DEVICE_MARGIN_PX * 2),
    height: Math.max(1, viewport.height - DEVICE_MARGIN_PX * 2),
  };
  const scale = Math.min(MAX_SCALE, room.width / device.width, room.height / device.height);
  const width = device.width * scale;
  const height = device.height * scale;
  const x = (viewport.width - width) * HALF;
  const y = (viewport.height - height) * HALF;
  return { device: { x, y, width, height }, scale };
}

function overlayOrigin(device: Rect, scale: number, overlay: OverlayInput): Point {
  const width = overlay.bounds.width * scale;
  const height = overlay.bounds.height * scale;
  const centerX = device.x + (device.width - width) * HALF;
  switch (overlay.settings.position) {
    case 'top':
      return { x: centerX, y: device.y };
    case 'bottom':
      return { x: centerX, y: device.y + device.height - height };
    case 'manual':
      return {
        x: device.x + (overlay.settings.x ?? 0) * scale,
        y: device.y + (overlay.settings.y ?? 0) * scale,
      };
    case 'center':
      return { x: centerX, y: device.y + (device.height - height) * HALF };
  }
}

export function layoutPlayer(
  viewport: Size,
  deviceSize: Size | null,
  screen: { readonly frameId: NodeId; readonly bounds: Rect },
  overlays: readonly OverlayInput[],
): PlayerLayout {
  const { device, scale } = fitDevice(viewport, deviceSize ?? screen.bounds);
  const screenPlacement = { ...screen, origin: { x: device.x, y: device.y } };
  const overlayPlacements = overlays.map((overlay) => ({
    frameId: overlay.frameId,
    bounds: overlay.bounds,
    origin: overlayOrigin(device, scale, overlay),
  }));
  return { device, scale, placements: [screenPlacement, ...overlayPlacements] };
}

/** The page point under a screen point, for one placed frame. */
export function toPagePoint(layout: PlayerLayout, placement: Placement, point: Point): Point {
  return {
    x: placement.bounds.x + (point.x - placement.origin.x) / layout.scale,
    y: placement.bounds.y + (point.y - placement.origin.y) / layout.scale,
  };
}

/** The placed frame's box on screen, in CSS pixels. */
export function placedRect(layout: PlayerLayout, placement: Placement): Rect {
  return {
    x: placement.origin.x,
    y: placement.origin.y,
    width: placement.bounds.width * layout.scale,
    height: placement.bounds.height * layout.scale,
  };
}
