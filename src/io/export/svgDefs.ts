// The <defs> of an exported SVG: gradients, image patterns, shadow and blur filters, and
// clip paths, each with its own ID. Paints are in the layer's own box, so gradients and
// patterns use the layer's user space (the element carries the layer's transform).
import type { DxhAsset } from '../../document/documentModel';
import type { Effect, GradientPaint, ImagePaint } from '../../document/nodes/nodeTypes';

const PRESERVE_ASPECT: Readonly<Record<ImagePaint['scaleMode'], string>> = {
  fill: 'xMidYMid slice',
  fit: 'xMidYMid meet',
  stretch: 'none',
  tile: 'none',
};
/** SVG blur is a standard deviation; DXH blur values are radii, about twice as large. */
const BLUR_TO_DEVIATION = 0.5;

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Rounds to 3 decimals and drops trailing zeros, so files stay small and readable. */
const DECIMAL_SCALE = 1000;

export function num(value: number): string {
  return String(Math.round(value * DECIMAL_SCALE) / DECIMAL_SCALE);
}

export class SvgDefs {
  private readonly items: string[] = [];
  private count = 0;

  private id(prefix: string): string {
    this.count += 1;
    return `${prefix}${String(this.count)}`;
  }

  gradient(paint: GradientPaint, width: number, height: number): string {
    const id = this.id('gradient');
    const stops = paint.stops
      .map(
        (stop) =>
          `<stop offset="${num(stop.position)}" stop-color="${stop.color}" stop-opacity="${num(stop.opacity)}"/>`,
      )
      .join('');
    const [fx, fy] = [paint.from.x * width, paint.from.y * height];
    const [tx, ty] = [paint.to.x * width, paint.to.y * height];
    const shape =
      paint.type === 'linear'
        ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${num(fx)}" y1="${num(fy)}" x2="${num(tx)}" y2="${num(ty)}">`
        : `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${num(fx)}" cy="${num(fy)}" r="${num(Math.hypot(tx - fx, ty - fy))}">`;
    this.items.push(
      `${shape}${stops}</${paint.type === 'linear' ? 'linearGradient' : 'radialGradient'}>`,
    );
    return id;
  }

  pattern(
    paint: ImagePaint,
    asset: DxhAsset | undefined,
    width: number,
    height: number,
  ): string | null {
    if (!asset?.data) return null;
    const id = this.id('image');
    const size = `width="${num(width)}" height="${num(height)}"`;
    this.items.push(
      `<pattern id="${id}" patternUnits="userSpaceOnUse" ${size}><image ${size} preserveAspectRatio="${PRESERVE_ASPECT[paint.scaleMode]}" href="data:${asset.mimeType};base64,${asset.data}"/></pattern>`,
    );
    return id;
  }

  /** A filter for drop shadows and layer blur, or null when the layer has neither. */
  filter(effects: readonly Effect[]): string | null {
    const parts: string[] = [];
    for (const effect of effects) {
      if (!effect.visible) continue;
      if (effect.type === 'drop-shadow') {
        parts.push(
          `<feDropShadow dx="${num(effect.x)}" dy="${num(effect.y)}" stdDeviation="${num(effect.blur * BLUR_TO_DEVIATION)}" flood-color="${effect.color}" flood-opacity="${num(effect.opacity)}"/>`,
        );
      }
      if (effect.type === 'layer-blur')
        parts.push(`<feGaussianBlur stdDeviation="${num(effect.radius * BLUR_TO_DEVIATION)}"/>`);
    }
    if (parts.length === 0) return null;
    const id = this.id('effects');
    this.items.push(
      `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">${parts.join('')}</filter>`,
    );
    return id;
  }

  /** A clip path from path data; `transform` places it when it is not in the user's space. */
  clip(pathData: string, transform: string): string {
    const id = this.id('clip');
    const place = transform ? ` transform="${transform}"` : '';
    this.items.push(`<clipPath id="${id}"><path d="${pathData}"${place}/></clipPath>`);
    return id;
  }

  /** A mask that hides the inside of an outline, for strokes drawn outside it. */
  outsideMask(pathData: string, box: { width: number; height: number }, margin: number): string {
    const id = this.id('outside');
    const area = `x="${num(-margin)}" y="${num(-margin)}" width="${num(box.width + margin * 2)}" height="${num(box.height + margin * 2)}"`;
    this.items.push(
      `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/><path d="${pathData}" fill="#000"/></mask>`,
    );
    return id;
  }

  toString(): string {
    return this.items.length > 0 ? `<defs>${this.items.join('')}</defs>` : '';
  }
}
