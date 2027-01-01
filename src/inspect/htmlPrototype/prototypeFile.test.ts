// Checks the offline HTML prototype: screens, list rows filled from sample data, links,
// forms, escaping and speed. With HTML_PROTOTYPE_FILE set it also writes the file there.
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reactExportFixture } from '../reactExport/reactExportFixture';
import { sampleDataCommand } from '../sampleData/sampleDataSets';
import { buildPrototypeHtml } from './prototypeFile';

const FAKE_SVG = () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const SPEED_SCREENS = 20;
const SPEED_LIMIT_MS = 5000;

describe('buildPrototypeHtml', () => {
  it('writes one section per frame with made-up list rows', async () => {
    const { document, frameIds } = reactExportFixture();
    const html = await buildPrototypeHtml(document, frameIds, FAKE_SVG);
    expect(html.match(/<section class="dxh-screen"/g)).toHaveLength(2);
    expect(html.match(/<div class="row">/g)).toHaveLength(6);
    expect(html).toContain('<svg');
    expect(html).not.toContain('<script src');
    const file = process.env.HTML_PROTOTYPE_FILE;
    if (file) writeFileSync(file, html);
  });

  it('uses imported records, escaped', async () => {
    const { document, frameIds } = reactExportFixture();
    const records = [{ customer: '<b>Ada</b>', amount: '$5', status: 'New' }];
    const imported = sampleDataCommand('Import', { Orders: records }).do(document);
    const html = await buildPrototypeHtml(imported, frameIds, FAKE_SVG);
    expect(html.match(/<div class="row">/g)).toHaveLength(1);
    expect(html).toContain('&lt;b&gt;Ada&lt;/b&gt;');
  });

  it('links screens and turns the form into inputs', async () => {
    const { document, frameIds } = reactExportFixture();
    const html = await buildPrototypeHtml(document, frameIds, FAKE_SVG);
    expect(html).toContain('data-go="screen-2"');
    expect(html).toContain('<form class="sign-up" data-form="Signup">');
    expect(html).toContain('<input class="email" name="email"');
    expect(html).toContain('type="submit"');
  });

  it(`builds ${String(SPEED_SCREENS)} screens in under 5 seconds`, async () => {
    const { document, frameIds } = reactExportFixture(SPEED_SCREENS);
    const started = performance.now();
    const html = await buildPrototypeHtml(document, frameIds, FAKE_SVG);
    expect(performance.now() - started).toBeLessThan(SPEED_LIMIT_MS);
    expect(html.match(/<section/g)).toHaveLength(SPEED_SCREENS + 1);
  });
});
