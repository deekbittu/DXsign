// How layers are painted: fills (solid colors, gradients, images), strokes and effects
// (shadows and blurs). Gradient points are in the layer's own box, from 0 to 1, so they
// follow the layer when it is resized.

export interface SolidPaint {
  readonly type: 'solid';
  readonly color: string;
  /** 0 to 1. */
  readonly opacity: number;
  readonly visible: boolean;
}

export interface GradientStop {
  /** 0 to 1 along the gradient. */
  readonly position: number;
  readonly color: string;
  readonly opacity: number;
}

export interface UnitPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Linear: color changes from `from` to `to`. Radial: `from` is the center and `to` is a
 * point on the outer edge.
 */
export interface GradientPaint {
  readonly type: 'linear' | 'radial';
  readonly stops: readonly GradientStop[];
  readonly from: UnitPoint;
  readonly to: UnitPoint;
  readonly opacity: number;
  readonly visible: boolean;
}

/** fill: cover the box, cropping. fit: show the whole image. stretch: ignore the ratio. */
export type ImageScaleMode = 'fill' | 'fit' | 'stretch' | 'tile';

export interface ImagePaint {
  readonly type: 'image';
  readonly assetId: string;
  readonly scaleMode: ImageScaleMode;
  readonly opacity: number;
  readonly visible: boolean;
}

export type Paint = SolidPaint | GradientPaint | ImagePaint;
export type PaintType = Paint['type'];

export type StrokeAlign = 'inside' | 'center' | 'outside';

export interface Stroke {
  readonly color: string;
  readonly opacity: number;
  readonly visible: boolean;
  /** Line thickness in pixels. */
  readonly weight: number;
  readonly align: StrokeAlign;
}

export interface ShadowEffect {
  readonly type: 'drop-shadow' | 'inner-shadow';
  readonly color: string;
  readonly opacity: number;
  readonly x: number;
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
  readonly visible: boolean;
}

export interface BlurEffect {
  /** layer-blur blurs the layer itself; background-blur blurs what is behind it. */
  readonly type: 'layer-blur' | 'background-blur';
  readonly radius: number;
  readonly visible: boolean;
}

export type Effect = ShadowEffect | BlurEffect;
export type EffectType = Effect['type'];
