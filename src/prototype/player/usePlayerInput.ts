// Pointer and keyboard input for the presentation: Escape leaves, R restarts, Backspace
// goes back, and arrow keys move between screens unless the screen has a link for that key.
// Tab, Enter and Space on a focused button are left to it, and open lists keep their own
// keys. Editing shortcuts are off while the presentation is open.
import { useEffect, useRef, type PointerEvent } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { childIdsOf } from '../../document/nodes/nodeTree';
import {
  findReaction,
  handleClick,
  handleKey,
  startWhile,
  type PlayerContext,
} from './playerEvents';
import { usePlayerStore } from './playerStore';

const CONTROL_KEYS = new Set(['Tab', 'Enter', ' ']);
const FOCUSABLE_SELECTOR = 'button, input, [role="button"]';
/** Open lists and menus (the device picker) keep their own keys, Escape included. */
const POPUP_SELECTOR = '[role="listbox"], [role="menu"], [role="dialog"]';
const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown']);
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'ArrowUp']);

type WhileLink = ReturnType<typeof startWhile>;

function pointOf(event: PointerEvent<HTMLCanvasElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

/** The next or previous top-level frame on the page, in layer order. */
function stepScreen(document: DxhDocument, pageId: string, screenId: NodeId, step: number) {
  const frames = childIdsOf(document, pageId).filter((id) => document.nodes[id]?.type === 'frame');
  const next = frames[frames.indexOf(screenId) + step];
  if (next) usePlayerStore.getState().run({ type: 'navigate', destinationId: next });
}

/** Keys that belong to the focused control: moving focus, pressing buttons, open lists. */
function belongsToControl(event: KeyboardEvent): boolean {
  if (!(event.target instanceof Element)) return false;
  if (CONTROL_KEYS.has(event.key) && event.target.closest(FOCUSABLE_SELECTOR)) return true;
  return event.target.closest(POPUP_SELECTOR) !== null;
}

function runPlayerKey(key: string, document: DxhDocument): boolean {
  const store = usePlayerStore.getState();
  const session = store.session;
  if (!session) return false;
  const { pageId, state } = session;
  if (key === 'Escape') store.close();
  else if (handleKey(document, key)) return true;
  else if (key === 'r' || key === 'R') store.restart();
  else if (key === 'Backspace') store.run({ type: 'back' });
  else if (NEXT_KEYS.has(key)) stepScreen(document, pageId, state.screenId, 1);
  else if (PREVIOUS_KEYS.has(key)) stepScreen(document, pageId, state.screenId, -1);
  else return false;
  return true;
}

function onPlayerKey(event: KeyboardEvent, document: DxhDocument) {
  if (!usePlayerStore.getState().session || belongsToControl(event)) return;
  if (runPlayerKey(event.key, document)) event.preventDefault();
}

export function usePlayerKeys(document: DxhDocument): void {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      onPlayerKey(event, document);
    };
    window.addEventListener('keydown', listener, { capture: true });
    return () => {
      window.removeEventListener('keydown', listener, { capture: true });
    };
  }, [document]);
}

/** Pointer handlers for the canvas: click, press while down, hover while over. */
export function usePlayerPointer(context: PlayerContext | null) {
  const hover = useRef<WhileLink>(null);
  const press = useRef<WhileLink>(null);
  const endHover = () => {
    hover.current?.end();
    hover.current = null;
  };
  return {
    onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => {
      if (!context || press.current) return;
      const point = pointOf(event);
      const active = hover.current;
      if (active && findReaction(context, point, 'hover')?.nodeId === active.found.nodeId) return;
      endHover();
      hover.current = startWhile(context, point, 'hover');
    },
    onPointerLeave: endHover,
    onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => {
      if (context) press.current = startWhile(context, pointOf(event), 'press');
    },
    onPointerUp: (event: PointerEvent<HTMLCanvasElement>) => {
      if (!context) return;
      if (press.current) {
        press.current.end();
        press.current = null;
        return;
      }
      handleClick(context, pointOf(event));
    },
  };
}
