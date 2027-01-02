// The board templates: brainstorm, retro, flowchart and user journey. Each builds its
// layers around (0, 0) on the given parent; insertTemplate moves them into view.
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { SOFT_COLORS, STICKY_COLOR_VALUES, type StickyColor } from '../model/boardTypes';
import { createTableNodes, TABLE_CELL_HEIGHT, TABLE_CELL_WIDTH } from '../tables/tables';
import { idOf, link, note, section, shape } from './templateParts';

export const TEMPLATE_IDS = ['brainstorm', 'retro', 'flowchart', 'journey'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

const text = messages.whiteboard.templates;
const GAP = 40;
const NOTE = 200;
const SECTION_PADDING = 60;
const TOPIC_WIDTH = 220;
const TOPIC_HEIGHT = 140;
const RETRO_NOTE_ROWS = 3;

function brainstorm(parentId: string): DxhNode[] {
  const t = text.brainstorm;
  const colors: readonly StickyColor[] = ['yellow', 'orange', 'pink', 'violet', 'blue', 'green'];
  const radius = 360;
  const width = radius * 2 + NOTE + SECTION_PADDING * 2;
  const ideas = section(parentId, { x: -width / 2, y: -width / 2, width, height: width }, t.ideas);
  const middle = width / 2;
  const topic = shape(
    ideas.id,
    {
      x: middle - TOPIC_WIDTH / 2,
      y: middle - TOPIC_HEIGHT / 2,
      width: TOPIC_WIDTH,
      height: TOPIC_HEIGHT,
    },
    'ellipse',
    t.topic,
    STICKY_COLOR_VALUES.teal,
  );
  const notes = colors.flatMap((color, index) => {
    const angle = (index / colors.length) * Math.PI * 2;
    const x = middle + Math.cos(angle) * radius - NOTE / 2;
    const y = middle + Math.sin(angle) * radius - NOTE / 2;
    return note(ideas.id, Math.round(x), Math.round(y), color, t.idea);
  });
  const picksX = width / 2 + GAP * 2;
  const picks = section(
    parentId,
    { x: picksX, y: -width / 2, width: NOTE + SECTION_PADDING * 2, height: width },
    t.picks,
    SOFT_COLORS[0],
  );
  return [ideas, ...topic, ...notes, picks];
}

function retro(parentId: string): DxhNode[] {
  const t = text.retro;
  const columns = [
    { title: t.wentWell, starter: t.starterWell, color: 'green' },
    { title: t.toImprove, starter: t.starterImprove, color: 'pink' },
    { title: t.actions, starter: t.starterAction, color: 'blue' },
  ] as const;
  const width = NOTE * 2 + SECTION_PADDING * 2 + GAP;
  const height = NOTE * RETRO_NOTE_ROWS + SECTION_PADDING * 2;
  const left = -(width * columns.length + GAP * (columns.length - 1)) / 2;
  return columns.flatMap((column, index) => {
    const box = { x: left + index * (width + GAP), y: -height / 2, width, height };
    const area = section(parentId, box, column.title, STICKY_COLOR_VALUES[column.color]);
    return [area, ...note(area.id, SECTION_PADDING, SECTION_PADDING, column.color, column.starter)];
  });
}

const FLOW_WIDTH = 200;
const FLOW_HEIGHT = 100;
const FLOW_STEP = 170;

/** A flowchart box centered on (x, y), one flow step per unit of y. */
function flowBox(x: number, y: number, tall = 0) {
  const height = FLOW_HEIGHT + tall;
  return { x: x - FLOW_WIDTH / 2, y: y * FLOW_STEP - height / 2, width: FLOW_WIDTH, height };
}

function flowchart(parentId: string): DxhNode[] {
  const t = text.flowchart;
  const side = FLOW_WIDTH + GAP * 2;
  const start = shape(parentId, flowBox(0, -1 - 1), 'ellipse', t.start);
  const first = shape(parentId, flowBox(0, -1), 'rounded', t.step);
  const yellow = STICKY_COLOR_VALUES.yellow;
  const decision = shape(parentId, flowBox(0, 0, GAP), 'diamond', t.decision, yellow);
  const fix = shape(parentId, flowBox(side, 0), 'rectangle', t.fix);
  const end = shape(parentId, flowBox(0, 1 + 1 / 2), 'ellipse', t.end);
  const links = [
    link(parentId, idOf(start), idOf(first), ['bottom', 'top']),
    link(parentId, idOf(first), idOf(decision), ['bottom', 'top']),
    link(parentId, idOf(decision), idOf(end), ['bottom', 'top'], t.yes),
    link(parentId, idOf(decision), idOf(fix), ['right', 'left'], t.no),
    link(parentId, idOf(fix), idOf(first), ['top', 'right']),
  ];
  return [...start, ...first, ...decision, ...fix, ...end, ...links];
}

function withCellText(nodes: DxhNode[], texts: ReadonlyMap<string, string>): DxhNode[] {
  const cellKey = new Map<string, string>();
  for (const node of nodes) {
    if (node.type === 'frame' && node.tableCell) {
      cellKey.set(node.id, `${String(node.tableCell.row)},${String(node.tableCell.column)}`);
    }
  }
  return nodes.map((node) => {
    const value = texts.get(cellKey.get(node.parentId) ?? '');
    return node.type === 'text' && value !== undefined ? { ...node, characters: value } : node;
  });
}

function journey(parentId: string): DxhNode[] {
  const t = text.journey;
  const rows = t.rows.length + 1;
  const columns = t.stages.length + 1;
  const width = columns * TABLE_CELL_WIDTH;
  const height = rows * TABLE_CELL_HEIGHT * 2;
  const table = createTableNodes({ parentId, x: -width / 2, y: -height / 2 }, rows, columns);
  const [frame, ...cells] = table;
  if (frame?.type !== 'frame') return table;
  const texts = new Map<string, string>([['0,0', t.stage]]);
  t.stages.forEach((stage, index) => texts.set(`0,${String(index + 1)}`, stage));
  t.rows.forEach((row, index) => texts.set(`${String(index + 1)},0`, row));
  const tall = { ...frame, height, name: t.title };
  return withCellText([tall, ...cells], texts);
}

const BUILDERS: Readonly<Record<TemplateId, (parentId: string) => DxhNode[]>> = {
  brainstorm,
  retro,
  flowchart,
  journey,
};

/** The template's layers around (0, 0), top-level layers on `parentId`. */
export function buildTemplate(id: TemplateId, parentId: string): DxhNode[] {
  return BUILDERS[id](parentId);
}
