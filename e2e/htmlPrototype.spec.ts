// End-to-end check of milestone 3G: File > Export HTML prototype shows where each list's
// sample data comes from, imports a CSV file (undoably), saves sample-data.json and saves
// one offline HTML file whose lists, links and form work in a browser.
import { expect, test } from '@playwright/test';
import { installTestFilePickers, readTestFile, writeTestFile } from './fixtures/filePickers';
import { buildListDocument } from './fixtures/listDesign';

const CSV = 'customer,amount,status\n"Lee, Ada",$12.00,New\nKim Park,$30.50,Paid\n';

test('imports sample data and exports a working offline prototype', async ({ page, context }) => {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Shop.dxh', buildListDocument());
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  await expect(page.getByRole('img', { name: 'Design canvas' })).toHaveAttribute(
    'data-input',
    'on',
    {
      timeout: 30_000,
    },
  );

  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Export HTML prototype…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export HTML prototype' });
  await expect(dialog.getByText('Orders: 6 made-up records')).toBeVisible();

  await writeTestFile(page, 'orders.csv', CSV);
  await dialog.getByRole('button', { name: 'Import JSON or CSV…' }).click();
  await expect(dialog.getByText('Orders: 2 imported records')).toBeVisible();

  await page.evaluate(() => {
    window.nextPickedFileName = 'sample-data.json';
  });
  await dialog.getByRole('button', { name: 'Save sample-data.json' }).click();
  await expect(page.getByText('Saved sample-data.json.')).toBeVisible();
  expect(await readTestFile(page, 'sample-data.json')).toContain('"customer": "Lee, Ada"');

  await page.evaluate(() => {
    window.nextPickedFileName = 'Shop prototype.html';
  });
  await dialog.getByRole('button', { name: 'Export prototype' }).click();
  await expect(page.getByText('Exported an HTML prototype with 3 screens.')).toBeVisible();
  const html = await readTestFile(page, 'Shop prototype.html');

  const prototype = await context.newPage();
  await prototype.setContent(html);
  const screen = prototype.locator('.dxh-shown');
  await expect(screen.getByText('Lee, Ada')).toBeVisible();
  await expect(screen.getByText('Kim Park')).toBeVisible();
  await prototype.getByRole('button', { name: 'Join' }).click();
  await expect(prototype.getByRole('textbox', { name: 'Email' })).toBeVisible();
  await prototype.getByRole('textbox', { name: 'Email' }).fill('lee@example.com');
  await prototype.locator('.dxh-shown button[type="submit"]').click();
  await expect(prototype.getByRole('status')).toContainText('email: lee@example.com');
  await prototype.close();

  await page.bringToFront();
  await page.getByRole('treegrid', { name: 'Layers' }).getByRole('row', { name: 'Orders' }).click();
  await page.keyboard.press('Control+z');
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Export HTML prototype…' }).click();
  await expect(dialog.getByText('Orders: 6 made-up records')).toBeVisible();
  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
});
