// Which Tool object handles input for each tool button.
import type { ToolId } from '../editorStore';
import { handTool } from './handTool';
import { lineTool } from './lineTool';
import { moveTool } from './moveTool';
import { pencilTool } from './pencilTool';
import { penTool } from './penTool';
import { shapeTool } from './shapeTool';
import { textTool } from './textTool';
import type { Tool } from './toolTypes';
import { stickyTool } from '../../whiteboard/editing/stickyTool';
import { boardShapeTool } from '../../whiteboard/editing/boardShapeTool';
import { connectorTool } from '../../whiteboard/editing/connectorTool';
import { highlighterTool, markerTool } from '../../whiteboard/ink/inkTool';
import { sectionTool } from '../../whiteboard/sections/sectionTool';
import { stampTool } from '../../whiteboard/stamps/stampTool';
import { tableTool } from '../../whiteboard/tables/tableTool';
import { voteTool } from '../../whiteboard/voting/voteTool';

export const TOOLS: Readonly<Record<ToolId, Tool>> = {
  move: moveTool,
  hand: handTool,
  frame: shapeTool('frame'),
  rectangle: shapeTool('rectangle'),
  ellipse: shapeTool('ellipse'),
  polygon: shapeTool('polygon'),
  star: shapeTool('star'),
  line: lineTool(false),
  arrow: lineTool(true),
  pen: penTool,
  pencil: pencilTool,
  text: textTool,
  sticky: stickyTool,
  boardShape: boardShapeTool,
  connector: connectorTool,
  section: sectionTool,
  stamp: stampTool,
  marker: markerTool,
  highlighter: highlighterTool,
  table: tableTool,
  vote: voteTool,
};
