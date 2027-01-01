// Picks the code generator for the chosen language. CSS and Tailwind take web units;
// SwiftUI uses points and Compose dp and sp, which match the design's numbers one to one.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import type { CodeLanguage } from './codeShared';
import { composeCode } from './composeCode';
import { cssCode } from './cssCode';
import { swiftUiCode } from './swiftUiCode';
import { tailwindCode } from './tailwindCode';
import type { WebUnit } from './units';

export function layerCode(
  document: DxhDocument,
  node: DxhNode,
  language: CodeLanguage,
  unit: WebUnit,
): string {
  if (language === 'css') return cssCode(document, node, unit);
  if (language === 'tailwind') return tailwindCode(document, node, unit);
  if (language === 'swiftui') return swiftUiCode(document, node);
  return composeCode(document, node);
}

/** Whether the language's code uses web units, so the units picker applies to it. */
export function usesWebUnits(language: CodeLanguage): boolean {
  return language === 'css' || language === 'tailwind';
}
