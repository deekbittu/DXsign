// Turns pointer and wheel events on the canvas into tool actions. The wheel pans; with
// Ctrl/Cmd (or a trackpad pinch) it zooms around the pointer. The middle button and the
// space bar pan with any tool. Escape cancels a drag in progress. In Inspect mode every
// tool but the hand only picks and measures layers.
import { useEffect, type RefObject } from 'react';
import { panBy, screenToPage, zoomAt } from './camera/camera';
import { useEditorStore } from './editorStore';
import { handTool } from './tools/handTool';
import { startPointEditing } from './tools/pointEditTool';
import { TOOLS } from './tools/toolRegistry';
import { inspectTool } from '../inspect/editing/inspectTool';
import { isInspectMode } from '../prototype/editing/prototypeMode';
import type { PointerInfo, ToolSession } from './tools/toolTypes';

const MIDDLE_BUTTON = 1;
/** How strongly one wheel step zooms. */
const WHEEL_ZOOM_SPEED = 0.01;
/** Largest wheel movement counted for one zoom event, so one mouse notch zooms about 1.6×. */
const MAX_WHEEL_ZOOM_DELTA = 50;
const LINE_HEIGHT_PX = 16;

function pointerInfo(canvas: HTMLCanvasElement, event: PointerEvent | WheelEvent): PointerInfo {
  const box = canvas.getBoundingClientRect();
  const screen = { x: event.clientX - box.left, y: event.clientY - box.top };
  return {
    screen,
    page: screenToPage(useEditorStore.getState().camera, screen),
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    commandKey: event.ctrlKey || event.metaKey,
  };
}

function activeTool(button: number) {
  const { tool, isSpacePanning } = useEditorStore.getState();
  if (button === MIDDLE_BUTTON || isSpacePanning || tool === 'hand') return handTool;
  return isInspectMode() ? inspectTool : TOOLS[tool];
}

function handleWheel(canvas: HTMLCanvasElement, event: WheelEvent): void {
  event.preventDefault();
  const { camera, setCamera } = useEditorStore.getState();
  const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT_PX : 1;
  if (event.ctrlKey || event.metaKey) {
    const delta = Math.max(
      -MAX_WHEEL_ZOOM_DELTA,
      Math.min(MAX_WHEEL_ZOOM_DELTA, event.deltaY * scale),
    );
    const factor = Math.exp(-delta * WHEEL_ZOOM_SPEED);
    setCamera(zoomAt(camera, camera.zoom * factor, pointerInfo(canvas, event).screen));
    return;
  }
  const deltaX = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
  const deltaY = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;
  setCamera(panBy(camera, -deltaX * scale, -deltaY * scale));
}

interface Listener {
  readonly target: EventTarget;
  readonly type: string;
  readonly handler: (event: never) => void;
  readonly options?: AddEventListenerOptions;
}

function attach(listeners: readonly Listener[]): () => void {
  for (const { target, type, handler, options } of listeners) {
    target.addEventListener(type, handler as EventListener, options);
  }
  return () => {
    for (const { target, type, handler, options } of listeners) {
      target.removeEventListener(type, handler as EventListener, options);
    }
  };
}

/** The drag in progress, shared by the pointer listeners. */
interface SessionHolder {
  session: ToolSession | null;
}

function cancelSession(holder: SessionHolder): void {
  holder.session?.cancel();
  holder.session = null;
}

function pointerListeners(canvas: HTMLCanvasElement, holder: SessionHolder): Listener[] {
  const onDown = (event: PointerEvent) => {
    canvas.focus();
    holder.session = activeTool(event.button).press(pointerInfo(canvas, event));
    if (holder.session) canvas.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    const info = pointerInfo(canvas, event);
    if (holder.session) holder.session.move(info);
    else canvas.style.cursor = activeTool(event.button).hover(info);
  };
  const onUp = (event: PointerEvent) => {
    holder.session?.end(pointerInfo(canvas, event));
    holder.session = null;
  };
  return [
    { target: canvas, type: 'pointerdown', handler: onDown },
    { target: canvas, type: 'pointermove', handler: onMove },
    { target: canvas, type: 'pointerup', handler: onUp },
    {
      target: canvas,
      type: 'dblclick',
      handler: (event: PointerEvent) => {
        if (useEditorStore.getState().tool !== 'move' || isInspectMode()) return;
        startPointEditing(pointerInfo(canvas, event).page);
      },
    },
    {
      target: canvas,
      type: 'pointercancel',
      handler: () => {
        cancelSession(holder);
      },
    },
  ];
}

function otherListeners(canvas: HTMLCanvasElement, holder: SessionHolder): Listener[] {
  const onEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !holder.session) return;
    event.stopPropagation();
    cancelSession(holder);
  };
  const onLeave = () => {
    useEditorStore.getState().setHovered(null);
  };
  const onWheel = (event: WheelEvent) => {
    handleWheel(canvas, event);
  };
  return [
    { target: canvas, type: 'pointerleave', handler: onLeave },
    { target: canvas, type: 'wheel', handler: onWheel, options: { passive: false } },
    { target: window, type: 'keydown', handler: onEscape, options: { capture: true } },
  ];
}

function listenToCanvas(canvas: HTMLCanvasElement): () => void {
  const holder: SessionHolder = { session: null };
  const detach = attach([...pointerListeners(canvas, holder), ...otherListeners(canvas, holder)]);
  // Lets automated tests wait until the canvas responds to input.
  canvas.dataset.input = 'on';
  return () => {
    cancelSession(holder);
    detach();
    delete canvas.dataset.input;
  };
}

export function useCanvasInput(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  isEnabled: boolean,
): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    return canvas && isEnabled ? listenToCanvas(canvas) : undefined;
  }, [canvasRef, isEnabled]);
}
