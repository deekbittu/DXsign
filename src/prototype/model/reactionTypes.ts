// Prototype data saved in the .dxh file: links (reactions) from layers to frames, how
// frames scroll and open as overlays, and a page's start flows. Each link is one trigger
// (what the person does), one action (what happens) and one transition (how it looks).
type NodeId = string;

export const TRIGGER_TYPES = ['click', 'hover', 'press', 'delay', 'key'] as const;
export type TriggerType = (typeof TRIGGER_TYPES)[number];

/** Hover and press last while the pointer is over or down on the layer, then undo. */
export type Trigger =
  | { readonly type: 'click' | 'hover' | 'press' }
  | { readonly type: 'delay'; readonly delayMs: number }
  /** `key` is the KeyboardEvent key, such as "ArrowRight" or "a". */
  | { readonly type: 'key'; readonly key: string };

export const ACTION_TYPES = [
  'navigate',
  'open-overlay',
  'swap-overlay',
  'close-overlay',
  'back',
  'scroll-to',
  'open-url',
] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export type Action =
  | { readonly type: 'navigate' | 'open-overlay' | 'swap-overlay'; readonly destinationId: NodeId }
  /** Scrolls the nearest scrolling frame until this layer is in view. */
  | { readonly type: 'scroll-to'; readonly destinationId: NodeId }
  | { readonly type: 'close-overlay' | 'back' }
  | { readonly type: 'open-url'; readonly url: string };

export const TRANSITION_TYPES = [
  'instant',
  'dissolve',
  'smart-animate',
  'move-in',
  'move-out',
  'push',
  'slide-in',
  'slide-out',
] as const;
export type TransitionType = (typeof TRANSITION_TYPES)[number];

export type TransitionDirection = 'left' | 'right' | 'up' | 'down';

export const EASING_TYPES = ['linear', 'ease-in', 'ease-out', 'ease-in-out', 'custom'] as const;
export type EasingType = (typeof EASING_TYPES)[number];

/** A cubic curve from (0, 0) to (1, 1), as CSS cubic-bezier: x1, y1, x2, y2. */
export type EasingCurve = readonly [number, number, number, number];

export interface Easing {
  readonly type: EasingType;
  /** Only for custom easing. */
  readonly curve?: EasingCurve;
}

export interface Transition {
  readonly type: TransitionType;
  /** For move, push and slide. */
  readonly direction?: TransitionDirection;
  readonly durationMs: number;
  readonly easing: Easing;
}

export interface Reaction {
  /** Stable ID, so a link can be changed or removed on its own. */
  readonly id: string;
  readonly trigger: Trigger;
  readonly action: Action;
  readonly transition: Transition;
}

export type FrameScrolling = 'none' | 'horizontal' | 'vertical' | 'both';
export type ScrollBehavior = 'scrolls' | 'fixed';

export type OverlayPosition = 'center' | 'top' | 'bottom' | 'manual';

export interface OverlaySettings {
  readonly position: OverlayPosition;
  /** Only for manual: the overlay's top-left corner on the screen. */
  readonly x?: number;
  readonly y?: number;
  readonly closeOnOutsideClick: boolean;
  /** Dims the screen behind the overlay; null leaves it as it is. */
  readonly background: { readonly color: string; readonly opacity: number } | null;
}

/** A named starting point: presenting the flow starts at its frame. */
export interface Flow {
  readonly id: string;
  readonly name: string;
  readonly startFrameId: NodeId;
}

/** The device outline around the screen in the presentation view. */
export interface PresentationSettings {
  /** Null shows the frame at its own size with no outline. */
  readonly device: { readonly width: number; readonly height: number } | null;
  readonly background: string;
}
