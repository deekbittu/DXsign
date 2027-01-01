// Start flows: named starting points on a page. Adding, renaming and removing them are
// undoable commands; a frame starts at most one flow.
import type { Command } from '../../document/commands/command';
import { editCommand } from '../../document/commands/editCommand';
import { createId } from '../../document/createId';
import type { DxhDocument, DxhPage } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import type { Flow } from './reactionTypes';

function changeFlows(
  document: DxhDocument,
  pageId: string,
  change: (flows: readonly Flow[]) => readonly Flow[],
) {
  const pages = document.pages.map((page): DxhPage => {
    if (page.id !== pageId) return page;
    const flows = change(page.flows ?? []);
    if (flows.length > 0) return { ...page, flows };
    const copy = { ...page };
    Reflect.deleteProperty(copy, 'flows');
    return copy;
  });
  return { ...document, pages };
}

/** "Flow 1", "Flow 2"…: the first number no flow on the page uses. */
export function nextFlowName(flows: readonly Flow[]): string {
  const names = new Set(flows.map((flow) => flow.name));
  let number = 1;
  while (names.has(messages.prototype.defaultFlowName(number))) number += 1;
  return messages.prototype.defaultFlowName(number);
}

export function addFlowCommand(pageId: string, startFrameId: NodeId): Command {
  return editCommand(messages.commands.addFlow, (document) =>
    changeFlows(document, pageId, (flows) =>
      flows.some((flow) => flow.startFrameId === startFrameId)
        ? flows
        : [...flows, { id: createId('flow'), name: nextFlowName(flows), startFrameId }],
    ),
  );
}

export function renameFlowCommand(pageId: string, flowId: string, name: string): Command {
  return editCommand(messages.commands.renameFlow, (document) =>
    changeFlows(document, pageId, (flows) =>
      flows.map((flow) => (flow.id === flowId ? { ...flow, name } : flow)),
    ),
  );
}

export function removeFlowCommand(pageId: string, flowId: string): Command {
  return editCommand(messages.commands.removeFlow, (document) =>
    changeFlows(document, pageId, (flows) => flows.filter((flow) => flow.id !== flowId)),
  );
}
