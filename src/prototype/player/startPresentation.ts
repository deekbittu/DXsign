// Opens the presentation at the right screen: the screen holding the selection, else the
// page's first start flow, else the page's first frame. With no frame there is nothing to
// play, so a note says how to add one. N and Shift+N move between the page's flows.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { useEditorStore } from '../../editor/editorStore';
import { currentDocument, currentPageId } from '../../editor/tools/editorContext';
import { showInfoToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { screenOf } from '../model/reactionEdits';
import type { Flow } from '../model/reactionTypes';
import { usePlayerStore } from './playerStore';

export function startScreen(
  document: DxhDocument,
  pageId: string,
  selectedIds: readonly NodeId[],
): NodeId | null {
  const [first] = selectedIds;
  const selectedScreen = first ? screenOf(document, first) : null;
  if (selectedScreen) return selectedScreen;
  const page = document.pages.find((candidate) => candidate.id === pageId);
  const flowStart = page?.flows?.[0]?.startFrameId;
  if (flowStart && document.nodes[flowStart]) return flowStart;
  return childIdsOf(document, pageId).find((id) => document.nodes[id]?.type === 'frame') ?? null;
}

export function startPresentation(): void {
  const document = currentDocument();
  const pageId = currentPageId();
  const startId = startScreen(document, pageId, useEditorStore.getState().selectedIds);
  if (!startId) {
    showInfoToast(messages.prototype.presentation.noFrames);
    return;
  }
  usePlayerStore.getState().open(pageId, startId);
}

/** The flow `step` places after (or before) the one now playing, wrapping around. */
export function flowAfter(flows: readonly Flow[], startId: NodeId, step: number): Flow | null {
  if (flows.length === 0) return null;
  const index = flows.findIndex((flow) => flow.startFrameId === startId);
  const next = (Math.max(index, step > 0 ? -1 : 0) + step + flows.length) % flows.length;
  return flows[next] ?? null;
}

/** Plays the page's next or previous start flow from its start. */
export function switchFlow(document: DxhDocument, step: number): void {
  const store = usePlayerStore.getState();
  const session = store.session;
  const page = document.pages.find((candidate) => candidate.id === session?.pageId);
  if (!session || !page) return;
  const flow = flowAfter(page.flows ?? [], session.startId, step);
  if (flow && document.nodes[flow.startFrameId]) store.open(page.id, flow.startFrameId);
}
