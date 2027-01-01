// Checks the React project export: the files it writes, lists, forms, links, components,
// assets and speed. With REACT_EXPORT_DIR set it also writes the project there, so CI
// can run npm install and npm run build on it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildProjectFiles, type ProjectFiles } from './projectFiles';
import { reactExportFixture } from './reactExportFixture';

const FAKE_SVG = () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const SPEED_SCREENS = 20;
const SPEED_LIMIT_MS = 5000;

function text(files: ProjectFiles, path: string): string {
  const content = files[path];
  if (typeof content !== 'string') throw new Error(`No text file ${path}`);
  return content;
}

async function exported(screens = 1) {
  const { document, frameIds } = reactExportFixture(screens);
  return buildProjectFiles(document, frameIds, 'Shop app', FAKE_SVG);
}

describe('buildProjectFiles', () => {
  it('writes the project skeleton, one page per frame and the component', async () => {
    const files = await exported();
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining([
        'package.json',
        'src/App.tsx',
        'src/api.ts',
        'src/pages/Orders.tsx',
        'src/pages/SignUp.tsx',
        'src/components/Badge.tsx',
      ]),
    );
    expect(text(files, 'src/App.tsx')).toContain('"/sign-up": SignUp');
    expect(JSON.parse(text(files, 'package.json'))).toMatchObject({ name: 'shop-app' });
  });

  it('repeats the list row over data from api.ts', async () => {
    const files = await exported();
    const page = text(files, 'src/pages/Orders.tsx');
    expect(page).toContain('const orders = useList<OrdersItem>(getOrders);');
    expect(page).toContain('{orders.map((ordersItem, index) => (');
    expect(page).toContain('{ordersItem.customer}');
    expect(page.match(/ordersItem\.customer/g)).toHaveLength(1);
    const api = text(files, 'src/api.ts');
    expect(api).toContain('export interface OrdersItem');
    expect(api).toContain('export async function getOrders(): Promise<OrdersItem[]>');
  });

  it('turns a form into inputs and a submit button', async () => {
    const files = await exported();
    const page = text(files, 'src/pages/SignUp.tsx');
    expect(page).toContain('onSubmit={onSignupValues}');
    expect(page).toContain('name="email"');
    expect(page).toContain('<button');
    expect(text(files, 'src/api.ts')).toContain('submitSignup(values: SignupValues)');
  });

  it('links buttons, uses components and saves vectors', async () => {
    const files = await exported();
    const page = text(files, 'src/pages/Orders.tsx');
    expect(page).toContain(
      '<button className={styles.join} type="button" aria-label="Join" onClick={() => navigate("/sign-up")} />',
    );
    expect(page).toContain("import { Badge } from '../components/Badge';");
    expect(page).toMatch(/<Badge className=\{styles\.badge\} \/>/);
    expect(Object.keys(files).some((path) => path.endsWith('.svg'))).toBe(true);
  });

  it(`exports ${String(SPEED_SCREENS)} screens in under 5 seconds`, async () => {
    const started = performance.now();
    const files = await exported(SPEED_SCREENS);
    const took = performance.now() - started;
    expect(Object.keys(files).filter((path) => path.startsWith('src/pages/'))).toHaveLength(
      (SPEED_SCREENS + 1) * 2,
    );
    expect(took).toBeLessThan(SPEED_LIMIT_MS);
  });

  it('writes the project to a folder for the CI build', async () => {
    const folder = process.env.REACT_EXPORT_DIR;
    if (!folder) return;
    const files = await exported(SPEED_SCREENS);
    for (const [path, content] of Object.entries(files)) {
      const target = join(folder, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
    expect(Object.keys(files).length).toBeGreaterThan(0);
  });
});
