// Editor state that is not part of the document: the camera, the selection, the current
// tool and page, view options, and what the canvas draws on top (guides, selection box).
import { create } from 'zustand';
import type { Rect } from '../document/geometry/rect';
import type { NodeId } from '../document/nodes/nodeTypes';
import { DEFAULT_CAMERA, type Camera, type ViewportSize } from './camera/camera';
import type { SnapGuide } from './snapping/snapTypes';

export type ShapeToolId = 'frame' | 'rectangle' | 'ellipse' | 'polygon' | 'star';
export type ToolId =
  | 'move'
  | 'hand'
  | ShapeToolId
  | 'line'
  | 'arrow'
  | 'pen'
  | 'pencil'
  | 'text'
  | 'sticky'
  | 'boardShape'
  | 'connector'
  | 'section'
  | 'stamp'
  | 'marker'
  | 'highlighter'
  | 'table'
  | 'vote';

export interface ViewOptions {
  readonly showRulers: boolean;
  readonly showPixelGrid: boolean;
  readonly showLayoutGrids: boolean;
  readonly snapToPixels: boolean;
}

export interface EditorState {
  camera: Camera;
  viewport: ViewportSize;
  currentPageId: string | null;
  selectedIds: readonly NodeId[];
  hoveredId: NodeId | null;
  tool: ToolId;
  /** True while the space bar is held, which pans like the hand tool. */
  isSpacePanning: boolean;
  view: ViewOptions;
  /** Selection box being dragged on empty canvas, in page coordinates. */
  marquee: Rect | null;
  guides: readonly SnapGuide[];
  setCamera: (camera: Camera) => void;
  setViewport: (viewport: ViewportSize) => void;
  setCurrentPage: (pageId: string) => void;
  select: (ids: readonly NodeId[]) => void;
  setHovered: (id: NodeId | null) => void;
  setTool: (tool: ToolId) => void;
  setSpacePanning: (isSpacePanning: boolean) => void;
  toggleView: (option: keyof ViewOptions) => void;
  setMarquee: (marquee: Rect | null) => void;
  setGuides: (guides: readonly SnapGuide[]) => void;
  /** Back to the starting view, used when another document is opened. */
  reset: (pageId: string) => void;
}

const DEFAULT_VIEW: ViewOptions = {
  showRulers: true,
  showPixelGrid: true,
  showLayoutGrids: true,
  snapToPixels: true,
};

const NO_GUIDES: readonly SnapGuide[] = [];

type SetEditorState = (
  partial: Partial<EditorState> | ((state: EditorState) => Partial<EditorState>),
) => void;

/** The view for a newly opened document. */
function freshView(pageId: string): Partial<EditorState> {
  return {
    camera: DEFAULT_CAMERA,
    currentPageId: pageId,
    selectedIds: [],
    hoveredId: null,
    tool: 'move',
    marquee: null,
    guides: NO_GUIDES,
  };
}

function editorActions(set: SetEditorState) {
  return {
    setCamera: (camera: Camera) => {
      set({ camera });
    },
    setViewport: (viewport: ViewportSize) => {
      set({ viewport });
    },
    setCurrentPage: (currentPageId: string) => {
      set({ currentPageId, selectedIds: [], hoveredId: null });
    },
    select: (selectedIds: readonly NodeId[]) => {
      set({ selectedIds });
    },
    setHovered: (hoveredId: NodeId | null) => {
      set({ hoveredId });
    },
    setTool: (tool: ToolId) => {
      set({ tool });
    },
    setSpacePanning: (isSpacePanning: boolean) => {
      set({ isSpacePanning });
    },
    toggleView: (option: keyof ViewOptions) => {
      set((state) => ({ view: { ...state.view, [option]: !state.view[option] } }));
    },
    setMarquee: (marquee: Rect | null) => {
      set({ marquee });
    },
    setGuides: (guides: readonly SnapGuide[]) => {
      set({ guides: guides.length === 0 ? NO_GUIDES : guides });
    },
    reset: (pageId: string) => {
      set(freshView(pageId));
    },
  };
}

export const useEditorStore = create<EditorState>()((set) => ({
  camera: DEFAULT_CAMERA,
  viewport: { width: 0, height: 0 },
  currentPageId: null,
  selectedIds: [],
  hoveredId: null,
  tool: 'move',
  isSpacePanning: false,
  view: DEFAULT_VIEW,
  marquee: null,
  guides: NO_GUIDES,
  ...editorActions(set),
}));
