// Which Tool object handles input for each tool button.
import type { ToolId } from '../editorStore';
import { handTool } from './handTool';
import { moveTool } from './moveTool';
import { shapeTool } from './shapeTool';
import type { Tool } from './toolTypes';

export const TOOLS: Readonly<Record<ToolId, Tool>> = {
  move: moveTool,
  hand: handTool,
  frame: shapeTool('frame'),
  rectangle: shapeTool('rectangle'),
};
