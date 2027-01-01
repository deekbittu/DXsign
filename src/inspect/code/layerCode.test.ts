// Snapshot tests for the four code generators on the same fixed layers, plus checks of the
// details that matter most: token names, units and escaping.
import { describe, expect, it } from 'vitest';
import { codeFixture } from './codeFixture';
import { CODE_LANGUAGES, camelName, gradientAngle, kebabName } from './codeShared';
import { layerCode } from './layerCode';
import { tailwindClasses } from './tailwindCode';

describe('layerCode', () => {
  for (const language of CODE_LANGUAGES) {
    it(`writes ${language} for a button, a heading and an Auto Layout card`, () => {
      const { document, card, heading, button } = codeFixture();
      const code = [button, heading, card].map((node) => layerCode(document, node, language, 'px'));
      expect(code.join('\n\n')).toMatchSnapshot();
    });
  }

  it('uses custom properties with the value as fallback in CSS', () => {
    const { document, button } = codeFixture();
    const css = layerCode(document, button, 'css', 'px');
    expect(css).toContain('background: var(--brand-primary, #0E9F9A);');
    expect(css).toContain('border-radius: var(--radius-md, 8px);');
    expect(css).toContain('box-shadow: 0 2px 6px 0 rgba(0, 0, 0, 0.2);');
  });

  it('writes rem when asked', () => {
    const { document, button } = codeFixture();
    expect(layerCode(document, button, 'css', 'rem')).toContain('width: 8.75rem;');
  });

  it('keeps Tailwind classes free of spaces and escapes text', () => {
    const { document, button, heading } = codeFixture();
    expect(tailwindClasses(document, button, 'px').every((name) => !name.includes(' '))).toBe(true);
    expect(layerCode(document, heading, 'tailwind', 'px')).toContain('Order &lt;summary&gt;');
  });

  it('names tokens in SwiftUI and Compose comments', () => {
    const { document, button } = codeFixture();
    expect(layerCode(document, button, 'swiftui', 'px')).toContain('// Brand / Primary');
    expect(layerCode(document, button, 'compose', 'px')).toContain(
      'Color(0xFF0E9F9A)) // Brand / Primary',
    );
  });
});

describe('code names', () => {
  it('turns token names into code names', () => {
    expect(kebabName('Brand / Primary')).toBe('brand-primary');
    expect(camelName('radius/md')).toBe('radiusMd');
  });

  it('finds the CSS angle of a gradient', () => {
    const paint = { type: 'linear' as const, stops: [], opacity: 1, visible: true };
    expect(
      gradientAngle({ ...paint, from: { x: 0, y: 0.5 }, to: { x: 1, y: 0.5 } }, 100, 100),
    ).toBe(90);
    expect(
      gradientAngle({ ...paint, from: { x: 0.5, y: 0 }, to: { x: 0.5, y: 1 } }, 100, 100),
    ).toBe(180);
  });
});

describe('code speed', () => {
  it('writes all four languages for a layer in well under 20 ms', () => {
    const { document, card, heading, button } = codeFixture();
    const ROUNDS = 100;
    const started = performance.now();
    for (let round = 0; round < ROUNDS; round += 1) {
      for (const node of [card, heading, button]) {
        for (const language of CODE_LANGUAGES) layerCode(document, node, language, 'px');
      }
    }
    const perLayerMs = (performance.now() - started) / (ROUNDS * 3);
    expect(perLayerMs).toBeLessThan(20);
  });
});
