// Lets people drop image, SVG and PDF files on the canvas to import them where they drop.
import { useEffect, type RefObject } from 'react';
import { importDroppedFiles } from './actions/importActions';
import { screenToPage } from './camera/camera';
import { useEditorStore } from './editorStore';

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true;

export function useFileDrop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  isEnabled: boolean,
): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isEnabled) return;
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onDrop = (event: DragEvent) => {
      const files = [...(event.dataTransfer?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      const screen = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      void importDroppedFiles(files, screenToPage(useEditorStore.getState().camera, screen));
    };
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('drop', onDrop);
    return () => {
      canvas.removeEventListener('dragover', onDragOver);
      canvas.removeEventListener('drop', onDrop);
    };
  }, [canvasRef, isEnabled]);
}
