// End-to-end check of milestone 2D: a link's animation can be set in the Prototype panel,
// and in the presentation the change animates, then settles on the new screen. Also
// reports how smoothly the transition draws, and smart animates a shared layer.
import { expect, test, type Page } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';

const DURATION_MS = 1000;

async function pushLink(page: Page, at: (x: number, y: number) => [number, number]) {
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(-300, -100), at(-200, -50));
  await page.keyboard.press('Shift+E');
  await drag(page, at(-200, -75), at(200, 0));
  await page.getByRole('button', { name: /Animation/ }).click();
  await page.getByRole('option', { name: 'Push', exact: true }).click();
  await expect(page.getByRole('button', { name: /Direction/ })).toBeVisible();
  const duration = page.getByRole('textbox', { name: 'Duration (ms)' });
  await duration.fill(String(DURATION_MS));
  await duration.press('Enter');
  await page.keyboard.press('Shift+E');
}

test('animates a link with push and settles on the new screen', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await pushLink(page, at);
  const rectangle = (await savedLayers(page)).find((layer) => layer.type === 'rectangle');
  expect(rectangle?.reactions).toMatchObject([
    {
      transition: {
        type: 'push',
        direction: 'left',
        durationMs: DURATION_MS,
      },
    },
  ]);

  await page.mouse.click(...at(0, 250));
  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  const box = await canvas.boundingBox();
  const middle = {
    x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  };
  const framesDrawn = page.evaluate(
    (ms) =>
      new Promise<number>((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = () => {
          frames += 1;
          if (performance.now() - start < ms) requestAnimationFrame(tick);
          else resolve(frames);
        };
        requestAnimationFrame(tick);
      }),
    DURATION_MS,
  );
  await page.mouse.click(middle.x - 50, middle.y - 75);
  await expect(canvas).toHaveAttribute('data-animating', 'true');
  const fps = ((await framesDrawn) * 1000) / DURATION_MS;
  process.stdout.write(`[performance] transition frames per second: ${fps.toFixed(1)}\n`);
  await expect(canvas).toHaveAttribute('data-animating', 'false');
  expect(fps).toBeGreaterThan(20);
});

test('smart animates a layer that both screens have', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('r');
  await drag(page, at(-330, -130), at(-270, -70));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(200, 20), at(330, 130));
  await page.keyboard.press('Shift+E');
  await page.mouse.click(...at(-300, -100));
  await drag(page, at(-270, -100), at(200, -100));
  await page.getByRole('button', { name: /Animation/ }).click();
  await page.getByRole('option', { name: 'Smart animate', exact: true }).click();
  const duration = page.getByRole('textbox', { name: 'Duration (ms)' });
  await duration.fill(String(DURATION_MS));
  await duration.press('Enter');
  await page.keyboard.press('Shift+E');
  await page.mouse.click(...at(0, 250));

  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  const box = await canvas.boundingBox();
  const middle = {
    x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  };
  await page.mouse.click(middle.x - 120, middle.y - 120);
  await expect(canvas).toHaveAttribute('data-animating', 'true');
  await expect(canvas).toHaveAttribute('data-animating', 'false');
  const frames = (await savedLayers(page)).filter((layer) => layer.type === 'frame');
  await expect(canvas).toHaveAttribute('data-screen', frames[1]?.id ?? '');
});
