// Builds every file of an exported React project from a document and the chosen frames:
// one page per frame, a component for each component those frames use, the theme from
// styles and variables, routes from the frames, api.ts from lists and forms, and image
// and vector assets. Returns path to content; the caller zips or writes them.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import { recordsFor } from '../sampleData/sampleDataSets';
import { apiFile } from './apiFile';
import { collectDataModel } from './dataModel';
import { className, NameRegistry, pascalName } from './names';
import { componentFile, pageFile, type ScreenSetup } from './screenFiles';
import * as base from './staticFiles';
import { themeFile } from './themeFile';

export type ProjectFiles = Record<string, string | Uint8Array>;

/** SVG text for a vector-like layer, or null when it draws nothing. */
export type SvgOf = (nodeId: NodeId) => Promise<string | null>;

const VECTOR_TYPES = new Set(['vector', 'polygon', 'star', 'line']);

function allLayers(document: DxhDocument, ids: readonly NodeId[]): DxhNode[] {
  return ids.flatMap((id) => {
    const node = document.nodes[id];
    if (!node) return [];
    return [node, ...(isContainer(node) ? allLayers(document, node.childIds) : [])];
  });
}

/** Components used by the frames, including components used inside components. */
function usedComponents(document: DxhDocument, frameIds: readonly NodeId[]): NodeId[] {
  const found: NodeId[] = [];
  let pending = [...frameIds];
  while (pending.length > 0) {
    const next: NodeId[] = [];
    for (const node of allLayers(document, pending)) {
      const id = node.type === 'frame' ? node.instance?.componentId : undefined;
      if (id && document.nodes[id] && !found.includes(id)) {
        found.push(id);
        next.push(id);
      }
    }
    pending = next;
  }
  return found;
}

function namesFor(
  document: DxhDocument,
  ids: readonly NodeId[],
  names: NameRegistry,
  fallback: string,
) {
  return new Map(
    ids.map((id) => [id, names.take(pascalName(document.nodes[id]?.name ?? '', fallback))]),
  );
}

function routesFor(document: DxhDocument, frameIds: readonly NodeId[]): Map<NodeId, string> {
  const paths = new NameRegistry('-');
  return new Map(
    frameIds.map((id, index) => {
      const slug = paths.take(className(document.nodes[id]?.name ?? '', 'screen'));
      return [id, index === 0 ? '/' : `/${slug}`];
    }),
  );
}

function base64ToBytes(data: string): Uint8Array {
  const text = atob(data);
  return Uint8Array.from(text, (character) => character.charCodeAt(0));
}

function imageAssets(document: DxhDocument, layers: readonly DxhNode[]): ProjectFiles {
  const files: ProjectFiles = {};
  for (const layer of layers) {
    for (const paint of layer.fills) {
      const asset = paint.type === 'image' ? document.assets[paint.assetId] : undefined;
      if (!asset?.data) continue;
      const ending =
        asset.mimeType.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') ?? 'png';
      files[`public/assets/${asset.id}.${ending}`] = base64ToBytes(asset.data);
    }
  }
  return files;
}

async function vectorAssets(layers: readonly DxhNode[], svgOf: SvgOf): Promise<ProjectFiles> {
  const files: ProjectFiles = {};
  for (const layer of layers) {
    if (!VECTOR_TYPES.has(layer.type) || !layer.visible) continue;
    const svg = await svgOf(layer.id);
    if (svg) files[`public/assets/${layer.id}.svg`] = svg;
  }
  return files;
}

function screens(setup: ScreenSetup, pages: Map<NodeId, string>): ProjectFiles {
  const files: ProjectFiles = {};
  for (const [id, name] of setup.components) {
    const written = componentFile(setup, id, name);
    files[`src/components/${name}.tsx`] = written.tsx;
    files[`src/components/${name}.module.css`] = written.css;
  }
  for (const [id, name] of pages) {
    const written = pageFile(setup, id, name);
    files[`src/pages/${name}.tsx`] = written.tsx;
    files[`src/pages/${name}.module.css`] = written.css;
  }
  return files;
}

function projectSlug(title: string): string {
  return className(title, 'dxh-project');
}

/** Every file of the project, keyed by path inside the project folder. */
export async function buildProjectFiles(
  document: DxhDocument,
  frameIds: readonly NodeId[],
  title: string,
  svgOf: SvgOf,
): Promise<ProjectFiles> {
  const componentIds = usedComponents(document, frameIds);
  const names = new NameRegistry('');
  const components = namesFor(document, componentIds, names, 'Component');
  const pages = namesFor(document, frameIds, names, 'Screen');
  const routes = routesFor(document, frameIds);
  const data = collectDataModel(document, [...frameIds, ...componentIds]);
  const setup: ScreenSetup = { document, data, routes, components };
  const entries: base.RouteEntry[] = frameIds.map((id) => ({
    path: routes.get(id) ?? '/',
    component: pages.get(id) ?? 'Screen',
    title: document.nodes[id]?.name ?? '',
  }));
  const layers = allLayers(document, [...frameIds, ...componentIds]);
  return {
    'package.json': base.packageJson(projectSlug(title)),
    'tsconfig.json': base.TSCONFIG,
    'vite.config.ts': base.VITE_CONFIG,
    'index.html': base.indexHtml(title),
    'README.md': base.readme(title, entries),
    'src/main.tsx': base.MAIN_TSX,
    'src/App.tsx': base.appTsx(entries),
    'src/router.tsx': base.ROUTER_TSX,
    'src/data.ts': base.DATA_TS,
    'src/api.ts': apiFile(data, (spec) => recordsFor(document, spec)),
    'src/theme.css': themeFile(document),
    'src/index.css': base.INDEX_CSS,
    ...screens(setup, pages),
    ...imageAssets(document, layers),
    ...(await vectorAssets(layers, svgOf)),
  };
}
