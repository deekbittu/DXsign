// One round of everyday use for the soak test: rename, save, autosave, switch theme, open
// every settings tab, close the design and reopen it from recent files.
//
// Elements are found by attribute and text, not with getByRole and a name: to work out an
// accessible name, Playwright reads `ariaLabelledByElements`, and Chrome then caches the
// referenced elements in a way that keeps closed dialogs and menus alive. Over hundreds of
// rounds that looked like a leak in DXH Studio on some GitHub runs. Every locator also
// picks one element (first, last or a count): when a closing dialog and a new one overlap,
// a strict-mode retry makes Playwright build a selector for each match, which reads the
// same property.
import { expect, type Page } from '@playwright/test';

const SETTINGS_TABS = ['Appearance', 'Storage', 'Error log'] as const;

const button = (page: Page, text: string) =>
  page.locator(`button[aria-label="${text}"], button:has-text("${text}")`).first();

async function renameAndSave(page: Page, round: number): Promise<void> {
  const nameField = page.locator('input[aria-label="Document name"]').first();
  await nameField.fill(`Soak design ${String(round)}`);
  await nameField.press('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved').first()).toBeVisible();
}

async function visitSettings(page: Page): Promise<void> {
  await button(page, 'Open settings').click();
  const dialogs = page.locator('[role="dialog"]');
  const dialog = dialogs.last();
  for (const tab of SETTINGS_TABS)
    await dialog.locator(`[role="tab"]:has-text("${tab}")`).first().click();
  await page.keyboard.press('Escape');
  await expect(dialogs).toHaveCount(0);
}

async function toggleTheme(page: Page): Promise<void> {
  const toLight = button(page, 'Switch to light theme');
  const target = (await toLight.isVisible()) ? toLight : button(page, 'Switch to dark theme');
  await target.click();
}

async function closeAndReopen(page: Page): Promise<void> {
  await button(page, 'File').click();
  await page.locator('[role="menuitem"]:has-text("Close design")').first().click();
  await page.locator('button:has-text("Soak.dxh")').first().click();
  await expect(page.locator('input[aria-label="Document name"]').first()).toBeVisible();
}

export async function runSoakCycle(page: Page, round: number): Promise<void> {
  await renameAndSave(page, round);
  await toggleTheme(page);
  await visitSettings(page);
  await closeAndReopen(page);
}
