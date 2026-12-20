// Checks the upload and download fallback used by Safari and Firefox.
import { createFallbackFileAccess } from './fallbackFileAccess';

const pickerOptions = {
  description: 'DXH Studio design',
  extensions: ['.dxh'],
  mimeType: 'application/json',
};

function stubFileInput(file: File | null) {
  const originalCreateElement = document.createElement.bind(document);
  return vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
    const element = originalCreateElement(tagName);
    if (element instanceof HTMLInputElement) {
      element.click = () => {
        if (file) {
          Object.defineProperty(element, 'files', { value: [file] });
          element.dispatchEvent(new Event('change'));
        } else {
          element.dispatchEvent(new Event('cancel'));
        }
      };
    }
    return element;
  });
}

describe('createFallbackFileAccess', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cannot save in place', () => {
    expect(createFallbackFileAccess().canSaveInPlace).toBe(false);
  });

  it('opens a chosen file without a saved location', async () => {
    stubFileInput(new File(['{"formatVersion":1}'], 'Poster.dxh'));
    const opened = await createFallbackFileAccess().openTextFile(pickerOptions);
    expect(opened).toMatchObject({
      name: 'Poster.dxh',
      text: '{"formatVersion":1}',
      location: null,
    });
  });

  it('returns null when the user cancels', async () => {
    stubFileInput(null);
    expect(await createFallbackFileAccess().openTextFile(pickerOptions)).toBeNull();
  });

  it('downloads a copy on save as', async () => {
    const clickedDownloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedDownloads.push(this.download);
    });
    URL.createObjectURL = () => 'blob:dxsign-test';
    URL.revokeObjectURL = () => undefined;
    const location = await createFallbackFileAccess().saveTextFileAs('{}', {
      ...pickerOptions,
      suggestedName: 'Poster.dxh',
    });
    expect(location).toEqual({ kind: 'download', name: 'Poster.dxh' });
    expect(clickedDownloads).toEqual(['Poster.dxh']);
  });
});
