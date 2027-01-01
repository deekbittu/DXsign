// Writes src/theme.css for the exported project: a CSS custom property for every solid
// fill style and every variable (its first mode's value), named the same way the layer
// CSS refers to them, such as --brand-primary. Numbers get px unless they set opacity.
import type { DxhDocument } from '../../document/documentModel';
import { codeNumber, kebabName } from '../code/codeShared';
import { cssColor } from '../code/cssCode';

function opacityVariables(document: DxhDocument): Set<string> {
  const ids = new Set<string>();
  for (const node of Object.values(document.nodes)) {
    const id = node.bindings?.opacity;
    if (id) ids.add(id);
  }
  return ids;
}

function styleLines(document: DxhDocument): string[] {
  return Object.values(document.styles).flatMap((style) => {
    if (style.type !== 'fill') return [];
    const [paint] = style.paints;
    if (paint?.type !== 'solid') return [];
    return [`  --${kebabName(style.name)}: ${cssColor(paint.color, paint.opacity)};`];
  });
}

function variableLines(document: DxhDocument): string[] {
  const modeId = document.variables.modes[0]?.id ?? '';
  const unitless = opacityVariables(document);
  return Object.values(document.variables.variables).flatMap((variable) => {
    const value = variable.values[modeId];
    if (value === undefined) return [];
    const css =
      typeof value === 'string'
        ? cssColor(value, 1)
        : `${codeNumber(value)}${unitless.has(variable.id) ? '' : 'px'}`;
    return [`  --${kebabName(variable.name)}: ${css};`];
  });
}

export function themeFile(document: DxhDocument): string {
  const lines = [...styleLines(document), ...variableLines(document)];
  const header = '/* Design tokens from DXH Studio styles and variables. */';
  if (lines.length === 0)
    return `${header}\n/* This design has no colour styles or variables yet. */\n`;
  return `${header}\n:root {\n${lines.join('\n')}\n}\n`;
}
