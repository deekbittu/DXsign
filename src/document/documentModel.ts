// The DXH Studio document: plain, serializable data with stable IDs. This is exactly what is
// written to a .dxh file. Nodes live in a flat map keyed by ID (instead of nested
// objects) so a real-time sync layer such as Yjs can be added later without a redesign.

export const CURRENT_FORMAT_VERSION = 1;

export type NodeId = string;
export type PageId = string;
export type AssetId = string;

export type DocumentType = 'design' | 'board';

export interface DxhPage {
  readonly id: PageId;
  readonly name: string;
  /** Top-level layers on this page, back to front. */
  readonly childIds: readonly NodeId[];
}

/** Fields every layer has. Each layer type (frame, rectangle, text…) adds its own. */
export interface DxhNode {
  readonly id: NodeId;
  readonly type: string;
  readonly name: string;
  /** ID of the page or parent layer that contains this layer. */
  readonly parentId: string;
}

export interface DxhAsset {
  readonly id: AssetId;
  readonly name: string;
  readonly mimeType: string;
  /** Base64 data when embedded in the file. */
  readonly data?: string;
  /** Relative path, such as "Poster_assets/photo.png", when saved separately. */
  readonly path?: string;
}

export interface DxhDocument {
  readonly formatVersion: typeof CURRENT_FORMAT_VERSION;
  readonly type: DocumentType;
  readonly id: string;
  readonly name: string;
  readonly pages: readonly DxhPage[];
  readonly nodes: Readonly<Record<NodeId, DxhNode>>;
  readonly assets: Readonly<Record<AssetId, DxhAsset>>;
}
