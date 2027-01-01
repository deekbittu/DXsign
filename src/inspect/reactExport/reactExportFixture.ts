// Test helper: an "Orders" screen with a list of order rows (name, amount and status
// fields), a star vector, a badge component instance and a button that opens the
// "Sign up" screen, which is a form with email and name fields and a Submit button.
// `manyScreens` copies the Orders screen for speed tests.
import type { DxhDocument } from '../../document/documentModel';
import {
  createFrame,
  createRectangle,
  createStar,
  createText,
} from '../../document/nodes/createNode';
import type { DataBinding, DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';
import { sampleDesign } from '../../testing/sampleDesign';

const SCREEN = { width: 375, height: 640 };
const ROW_HEIGHT = 48;
const ROW_COUNT = 3;
const STATUS_X = 240;
/** Top of each text line on the screens. */
const LINE_Y = { first: 40, second: 80 };

type Nodes = Record<NodeId, DxhNode>;

function text(
  parentId: NodeId,
  name: string,
  characters: string,
  y: number,
  binding?: DataBinding,
) {
  const node = {
    ...createText({ parentId, x: 16, y, width: 200, height: 24 }, 'fixed'),
    fontSize: 16,
    name,
    characters,
  };
  return binding ? { ...node, dataBinding: binding } : node;
}

function frame(
  parentId: NodeId,
  name: string,
  box: { y: number; height: number },
  childIds: NodeId[],
) {
  return { ...createFrame({ parentId, x: 0, width: SCREEN.width, ...box }, name), childIds };
}

function orderRow(nodes: Nodes, listId: NodeId, index: number): NodeId {
  const row = frame(listId, 'Row', { y: index * ROW_HEIGHT, height: ROW_HEIGHT }, []);
  const name = text(row.id, 'Customer', 'Asha Rao', 0, {
    role: 'field',
    name: 'customer',
    sample: 'name',
  });
  const amount = text(row.id, 'Amount', '$120.00', ROW_HEIGHT / 2, {
    role: 'field',
    name: 'amount',
    sample: 'amount',
  });
  const status = {
    ...text(row.id, 'Status', 'Shipped', ROW_HEIGHT / 2, {
      role: 'field',
      name: 'status',
      sample: 'status',
    }),
    x: STATUS_X,
  };
  Object.assign(nodes, { [name.id]: name, [amount.id]: amount, [status.id]: status });
  nodes[row.id] = { ...row, childIds: [name.id, amount.id, status.id] };
  return row.id;
}

function badge(nodes: Nodes, pageId: NodeId): FrameNode {
  const component: FrameNode = {
    ...createFrame({ parentId: pageId, x: 800, y: 0, width: 80, height: 24 }, 'Badge'),
    component: { properties: [] },
  };
  nodes[component.id] = component;
  return component;
}

function signUp(nodes: Nodes, pageId: NodeId): FrameNode {
  const form = frame(pageId, 'Sign up', { y: 800, height: SCREEN.height }, []);
  const email = text(form.id, 'Email', 'you@example.com', LINE_Y.first, {
    role: 'field',
    name: 'email',
    sample: 'email',
  });
  const fullName = text(form.id, 'Full name', 'Your name', LINE_Y.second, {
    role: 'field',
    name: 'name',
    sample: 'name',
  });
  const submit = createRectangle(
    { parentId: form.id, x: 16, y: 140, width: 160, height: 40 },
    'Submit',
  );
  Object.assign(nodes, { [email.id]: email, [fullName.id]: fullName, [submit.id]: submit });
  const marked: FrameNode = {
    ...form,
    childIds: [email.id, fullName.id, submit.id],
    dataBinding: { role: 'form', name: 'Signup' },
  };
  nodes[marked.id] = marked;
  return marked;
}

function joinButton(screenId: NodeId, to: NodeId) {
  return {
    ...createRectangle({ parentId: screenId, x: 16, y: 560, width: 200, height: 44 }, 'Join'),
    reactions: [
      {
        id: `reaction_${screenId}`,
        trigger: { type: 'click' as const },
        action: { type: 'navigate' as const, destinationId: to },
        transition: {
          type: 'instant' as const,
          durationMs: 0,
          easing: { type: 'linear' as const },
        },
      },
    ],
  };
}

function ordersScreen(
  nodes: Nodes,
  pageId: NodeId,
  y: number,
  links: { badge: NodeId; to: NodeId },
) {
  const screen = frame(pageId, 'Orders', { y, height: SCREEN.height }, []);
  const list = frame(screen.id, 'Order list', { y: 80, height: ROW_HEIGHT * ROW_COUNT }, []);
  const rows = Array.from({ length: ROW_COUNT }, (_, index) => orderRow(nodes, list.id, index));
  nodes[list.id] = { ...list, childIds: rows, dataBinding: { role: 'list', name: 'Orders' } };
  const star = createStar(
    { parentId: screen.id, x: 320, y: 16, width: 24, height: 24 },
    'Favourite',
  );
  const button = joinButton(screen.id, links.to);
  const instance: FrameNode = {
    ...createFrame({ parentId: screen.id, x: 16, y: 24, width: 80, height: 24 }, 'Badge'),
    instance: { componentId: links.badge, overrides: {}, propertyValues: {} },
  };
  const title = text(screen.id, 'Title', 'Orders', LINE_Y.first);
  Object.assign(nodes, {
    [star.id]: star,
    [button.id]: button,
    [instance.id]: instance,
    [title.id]: title,
  });
  nodes[screen.id] = { ...screen, childIds: [title.id, list.id, star.id, instance.id, button.id] };
  return screen.id;
}

export interface ReactExportFixture {
  readonly document: DxhDocument;
  readonly frameIds: NodeId[];
}

/** `screens` copies of the Orders screen, then the Sign up screen. */
export function reactExportFixture(screens = 1): ReactExportFixture {
  const { document, pageId } = sampleDesign();
  const nodes: Nodes = {};
  const component = badge(nodes, pageId);
  const form = signUp(nodes, pageId);
  const orders = Array.from({ length: screens }, (_, index) =>
    ordersScreen(nodes, pageId, -(index + 1) * SCREEN.height, { badge: component.id, to: form.id }),
  );
  const frameIds = [...orders, form.id];
  const page = document.pages[0];
  if (!page) throw new Error('No page');
  const pages = [{ ...page, childIds: [...frameIds, component.id] }];
  return { document: { ...document, pages, nodes }, frameIds };
}
