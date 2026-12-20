// One round of everyday use for the soak test: rename, save, autosave, switch theme, open
// every settings tab, close the design and reopen it from recent files.
import { expect, type Page } from '@playwright/test';

const SETTINGS_TABS = ['Appearance', 'Storage', 'Error log'] as const;

export async function renameAndSave(page: Page, round: number): Promise<void> {
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill(`Soak design ${String(round)}`);
  await nameField.press('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved')).toBeVisible();
}

export async function visitSettings(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Open settings' }).click();
  const dialog = page.getByRole('dialog');
  for (const tab of SETTINGS_TABS) await dialog.getByRole('tab', { name: tab }).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

export async function toggleTheme(page: Page): Promise<void> {
  const toLight = page.getByRole('button', { name: 'Switch to light theme' });
  const target = (await toLight.isVisible())
    ? toLight
    : page.getByRole('button', { name: 'Switch to dark theme' });
  await target.click();
}

export async function closeAndReopen(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Close design' }).click();
  await page.getByRole('button', { name: 'Soak.dxh', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Document name' })).toBeVisible();
}

export async function runSoakCycle(page: Page, round: number): Promise<void> {
  await renameAndSave(page, round);
  await toggleTheme(page);
  await visitSettings(page);
  await closeAndReopen(page);
}
