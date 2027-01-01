// Layout values a layer or frame can carry: layout grids, constraints, sizing and Auto
// Layout. Positions and sizes are in pixels.

export interface ColumnsOrRowsGrid {
  readonly type: 'columns' | 'rows';
  readonly count: number;
  readonly gutter: number;
  readonly margin: number;
  readonly color: string;
  readonly opacity: number;
  readonly visible: boolean;
}

export interface SquareGrid {
  readonly type: 'grid';
  readonly size: number;
  readonly color: string;
  readonly opacity: number;
  readonly visible: boolean;
}

export type LayoutGrid = ColumnsOrRowsGrid | SquareGrid;

/** How a layer follows its frame when the frame is resized (missing: left and top). */
export interface Constraints {
  readonly horizontal: 'left' | 'right' | 'left-right' | 'center' | 'scale';
  readonly vertical: 'top' | 'bottom' | 'top-bottom' | 'center' | 'scale';
}

/**
 * Sizing on each axis: fixed keeps the size, hug fits an Auto Layout frame to its
 * content, fill stretches a layer in an Auto Layout frame to share the free space.
 */
export type LayoutSizingMode = 'fixed' | 'hug' | 'fill';

export interface LayoutSizing {
  readonly horizontal: LayoutSizingMode;
  readonly vertical: LayoutSizingMode;
}

export interface Padding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Places a frame's children in a row or column, like CSS flexbox. */
export interface AutoLayout {
  readonly direction: 'horizontal' | 'vertical';
  /** Space between children. */
  readonly gap: number;
  readonly padding: Padding;
  /** Horizontal layouts only: start a new row when children don't fit. */
  readonly wrap: boolean;
  /** Along the direction. */
  readonly primaryAlign: 'start' | 'center' | 'end' | 'space-between';
  /** Across the direction. */
  readonly counterAlign: 'start' | 'center' | 'end';
}
