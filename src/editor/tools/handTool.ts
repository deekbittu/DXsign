// The hand tool (H, or holding the space bar): drag to move around the page.
import { panBy } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import type { PointerInfo, Tool, ToolSession } from './toolTypes';

export function startPanSession(start: PointerInfo): ToolSession {
  let last = start.screen;
  return {
    move(info) {
      const { camera, setCamera } = useEditorStore.getState();
      setCamera(panBy(camera, info.screen.x - last.x, info.screen.y - last.y));
      last = info.screen;
    },
    end() {
      last = start.screen;
    },
    cancel() {
      last = start.screen;
    },
  };
}

export const handTool: Tool = {
  hover: () => 'grab',
  press: (info) => startPanSession(info),
};
