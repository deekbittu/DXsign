// The DXH Studio document: plain, serializable data with stable IDs. This is exactly what is
// written to a .dxh file. Nodes live in a flat map keyed by ID (instead of nested
// objects) so a real-time sync layer such as Yjs can be added later without a redesign.
import type { DxhStyle, StyleId, VariableSet } from './library/libraryTypes';
import type { SampleData } from './nodes/dataTypes';
import type { DxhNode, NodeId } from './nodes/nodeTypes';
import type { Flow, PresentationSettings } from '../prototype/model/reactionTypes';

export type { DxhNode, NodeId } from './nodes/nodeTypes';

export const CURRENT_FORMAT_VERSION = 12;

export type PageId = string;
export type AssetId = string;

export type DocumentType = 'design' | 'board';

export interface DxhPage {
  readonly id: PageId;
  readonly name: string;
  /** Top-level layers on this page, back to front. */
  readonly childIds: readonly NodeId[];
  /** Prototype start flows, in the order they are listed. */
  readonly flows?: readonly Flow[];
  /** How the presentation view shows this page's prototype. */
  readonly presentation?: PresentationSettings;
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
  readonly styles: Readonly<Record<StyleId, DxhStyle>>;
  readonly variables: VariableSet;
  /** Imported sample records for the HTML prototype, keyed by list name. */
  readonly sampleData?: SampleData;
}
