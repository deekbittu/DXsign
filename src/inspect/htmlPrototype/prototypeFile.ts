// Builds the offline HTML prototype: one file with every chosen frame as a screen, the
// styles, images as data URLs, vectors as inline SVG, sample data in the lists and a small
// script that follows links, goes back, opens web links and shows what a form would send.
// It needs no server or internet and opens in any browser.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { collectDataModel } from '../reactExport/dataModel';
import { assetPath, cssText, type CssRule } from '../reactExport/layerStyles';
import { jsString, NameRegistry } from '../reactExport/names';
import { themeFile } from '../reactExport/themeFile';
import { recordsFor } from '../sampleData/sampleDataSets';
import { escapeHtml, layerHtml, rootScope, type HtmlContext } from './htmlMarkup';

/** SVG text for a vector-like layer, or null when it draws nothing. */
export type SvgOf = (nodeId: NodeId) => Promise<string | null>;

const VECTOR_TYPES = new Set(['vector', 'polygon', 'star', 'line']);
const text = messages.htmlPrototype;

const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; padding: 24px; background: #f4f4f4; font-family: sans-serif; }
button, input { font: inherit; border: none; padding: 0; }
input { background: transparent; border-bottom: 1px solid #c8c8c8; }
[data-go], [data-back], [data-url] { cursor: pointer; }
.dxh-screen { display: none; }
.dxh-screen.dxh-shown { display: block; animation: dxh-in 150ms ease-out; }
.dxh-screen svg { display: block; width: 100%; height: 100%; }
.dxh-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); max-width: 90vw;
  padding: 10px 16px; border-radius: 8px; background: #222; color: #fff; font: 14px sans-serif; }
@keyframes dxh-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .dxh-screen.dxh-shown { animation: none; } }`;

function script(firstScreen: string): string {
  return `(() => {
  const first = ${jsString(firstScreen)};
  const show = () => {
    const id = location.hash.slice(1) || first;
    const screens = document.querySelectorAll('.dxh-screen');
    const known = [...screens].some((screen) => screen.id === id);
    screens.forEach((screen) => screen.classList.toggle('dxh-shown', screen.id === (known ? id : first)));
    window.scrollTo(0, 0);
  };
  const toast = (message) => {
    const note = document.createElement('div');
    note.className = 'dxh-toast';
    note.setAttribute('role', 'status');
    note.textContent = message;
    document.body.append(note);
    setTimeout(() => note.remove(), 4000);
  };
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-go], [data-back], [data-url]');
    if (!target) return;
    if (target.dataset.go) location.hash = target.dataset.go;
    else if (target.dataset.url) window.open(target.dataset.url, '_blank', 'noopener');
    else history.back();
  });
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = [...new FormData(event.target)].map(([key, value]) => key + ': ' + value);
    toast(${jsString(text.sentPrefix)} + (values.join(', ') || ${jsString(text.sentNothing)}));
  });
  window.addEventListener('hashchange', show);
  show();
})();`;
}

function layersOf(document: DxhDocument, ids: readonly NodeId[]): DxhNode[] {
  return ids.flatMap((id) => {
    const node = document.nodes[id];
    if (!node) return [];
    return [node, ...(isContainer(node) ? layersOf(document, node.childIds) : [])];
  });
}

async function inlineSvgs(layers: readonly DxhNode[], svgOf: SvgOf): Promise<Map<NodeId, string>> {
  const svgs = new Map<NodeId, string>();
  for (const layer of layers) {
    if (!VECTOR_TYPES.has(layer.type) || !layer.visible) continue;
    const svg = await svgOf(layer.id);
    if (svg) svgs.set(layer.id, svg);
  }
  return svgs;
}

/** Puts embedded images into the CSS as data URLs, so the file works on its own. */
function withDataUrls(document: DxhDocument, css: string): string {
  let result = css;
  for (const asset of Object.values(document.assets)) {
    if (!asset.data) continue;
    result = result
      .split(assetPath(document, asset.id))
      .join(`data:${asset.mimeType};base64,${asset.data}`);
  }
  return result;
}

function screenSections(ctx: HtmlContext, frameIds: readonly NodeId[]): string[] {
  return frameIds.flatMap((id) => {
    const frame = ctx.document.nodes[id];
    const screenId = ctx.screens.get(id);
    if (!frame || !screenId) return [];
    const body = layerHtml(ctx, frame, null, rootScope());
    return [
      `<section class="dxh-screen" id="${screenId}" aria-label="${escapeHtml(frame.name)}">${body}</section>`,
    ];
  });
}

function htmlPage(title: string, css: string, sections: readonly string[], firstScreen: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
${css.replace(/<\/style/gi, '<\\/style')}
</style>
</head>
<body>
${sections.join('\n')}
<script>
${script(firstScreen)}
</script>
</body>
</html>
`;
}

/** The whole prototype as one HTML file. */
export async function buildPrototypeHtml(
  document: DxhDocument,
  frameIds: readonly NodeId[],
  svgOf: SvgOf,
): Promise<string> {
  const screenNames = new NameRegistry('-');
  const screens = new Map(
    frameIds.map((id, index) => [id, screenNames.take(`screen-${String(index + 1)}`)]),
  );
  const rules: CssRule[] = [];
  const ctx: HtmlContext = {
    document,
    data: collectDataModel(document, frameIds),
    records: (spec) => recordsFor(document, spec),
    screens,
    svgs: await inlineSvgs(layersOf(document, frameIds), svgOf),
    classes: new NameRegistry('-'),
    classOf: new Map(),
    rules,
  };
  const sections = screenSections(ctx, frameIds);
  const css = withDataUrls(document, `${BASE_CSS}\n${themeFile(document)}\n${cssText(rules)}`);
  return htmlPage(document.name, css, sections, screens.values().next().value ?? 'screen-1');
}
