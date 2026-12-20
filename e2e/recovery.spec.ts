// End-to-end autosave and crash recovery: unsaved work survives a reload and can be
// restored or deliberately discarded.
import { expect, test, type Page } from '@playwright/test';

async function makeUnsavedDesign(page: Page, name: string): Promise<void> {
  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto('/');
  await page.getByRole('button', { name: 'Create new design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill(name);
  await nameField.press('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByText(/Autosaved at/)).toBeVisible();
}

test('unsaved work is offered back after the tab closes, and can be restored', async ({ page }) => {
  await makeUnsavedDesign(page, 'Rescued poster');
  await page.reload();

  const dialog = page.getByRole('alertdialog');
  await expect(dialog.getByText('Restore your unsaved work?')).toBeVisible();
  await expect(
    dialog.getByText(/DXH Studio closed unexpectedly\. Your work from .+ was saved\./),
  ).toBeVisible();
  await expect(dialog.getByText('Unsaved work: “Rescued poster”.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Restore my work' }).click();

  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('Rescued poster');
  await expect(page.getByText('Unsaved changes')).toBeVisible();
  await expect(
    page.getByText('Your work was restored. Save it to a file to keep it.'),
  ).toBeVisible();
});

test('start fresh removes the autosaved copy', async ({ page }) => {
  await makeUnsavedDesign(page, 'Throwaway');
  await page.reload();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByText('You have no recent files.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('You have no recent files.')).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});
