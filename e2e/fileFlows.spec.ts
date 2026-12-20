// End-to-end file flows: start screen, new, save, recent files, reopen, a broken file,
// and the unsaved-changes question.
import { expect, test } from '@playwright/test';
import { readTestFile, installTestFilePickers, writeTestFile } from './fixtures/filePickers';

test.beforeEach(async ({ page }) => {
  await installTestFilePickers(page);
  await page.goto('/');
});

test('the start screen explains that there are no recent files', async ({ page }) => {
  await expect(page.getByText('You have no recent files.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create new design' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open .dxh file' })).toBeVisible();
});

test('a new design can be saved, found in recent files and reopened', async ({ page }) => {
  await page.getByRole('button', { name: 'Create new design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Poster');
  await nameField.press('Enter');
  await expect(page.getByText('Unsaved changes')).toBeVisible();

  await page.keyboard.press('Control+s');
  await expect(page.getByText('Saved Poster.dxh.')).toBeVisible();
  await expect(page.getByText('All changes saved')).toBeVisible();
  expect(await readTestFile(page, 'Poster.dxh')).toContain('"name": "Poster"');

  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Close design' }).click();
  const recentFile = page.getByRole('button', { name: 'Poster.dxh', exact: true });
  await expect(recentFile).toBeVisible();
  await recentFile.click();
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('Poster');
});

test('a broken file is explained with its line and code, and current work stays open', async ({
  page,
}) => {
  await writeTestFile(page, 'Broken.dxh', '{\n  "formatVersion": 1\n  "type": "design"\n}\n');
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('This file couldn’t be opened.')).toBeVisible();
  await expect(dialog.getByText('Line 2 is missing a comma at the end.')).toBeVisible();
  await expect(dialog.getByText('Code: DXH-FILE-002')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Choose another file' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep current work' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('You have no recent files.')).toBeVisible();
});

test('closing with unsaved changes asks first', async ({ page }) => {
  await page.getByRole('button', { name: 'Create new design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Draft');
  await nameField.press('Enter');
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Close design' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Save your changes first?')).toBeVisible();
  await expect(
    dialog.getByText('“Draft” has changes that aren’t saved to a file yet.'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(nameField).toHaveValue('Draft');

  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Close design' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue without saving' }).click();
  await expect(page.getByText('You have no recent files.')).toBeVisible();
});

test('a recent file that was deleted is explained (DXH-FILE-008)', async ({ page }) => {
  await page.getByRole('button', { name: 'Create new design' }).click();
  await page.keyboard.press('Control+s');
  await expect(page.getByText('Saved Untitled design.dxh.')).toBeVisible();
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Close design' }).click();
  await page.evaluate(async () => {
    await (await navigator.storage.getDirectory()).removeEntry('Untitled design.dxh');
  });
  await page.getByRole('button', { name: 'Untitled design.dxh', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByText('This recent file can’t be found.', { exact: false }),
  ).toBeVisible();
  await expect(dialog.getByText('Code: DXH-FILE-008')).toBeVisible();
});
