// Replaces the browser's file pickers with files in the Origin Private File System, so
// end-to-end tests can open and save real file handles without a system dialog.
import type { Page } from '@playwright/test';

declare global {
  interface Window {
    nextPickedFileName?: string;
  }
}

export async function installTestFilePickers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pickFile = async (name: string, create: boolean) => {
      const root = await navigator.storage.getDirectory();
      return root.getFileHandle(name, { create });
    };
    Object.assign(window, {
      showOpenFilePicker: async () => [await pickFile(window.nextPickedFileName ?? '', false)],
      showSaveFilePicker: async (options: { suggestedName: string }) =>
        pickFile(window.nextPickedFileName ?? options.suggestedName, true),
    });
  });
}

export async function writeTestFile(page: Page, name: string, text: string): Promise<void> {
  await page.evaluate(
    async ({ fileName, contents }) => {
      const root = await navigator.storage.getDirectory();
      const handle = await root.getFileHandle(fileName, { create: true });
      const writable = await handle.createWritable();
      await writable.write(contents);
      await writable.close();
      window.nextPickedFileName = fileName;
    },
    { fileName: name, contents: text },
  );
}

export async function readTestFile(page: Page, name: string): Promise<string> {
  return page.evaluate(async (fileName) => {
    const root = await navigator.storage.getDirectory();
    return (await (await root.getFileHandle(fileName)).getFile()).text();
  }, name);
}
