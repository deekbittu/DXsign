// Shared setup for unit tests: DOM matchers and the browser APIs that jsdom lacks
// but React Spectrum needs.
import '@testing-library/jest-dom/vitest';

// Spectrum still subscribes with the older addListener/removeListener methods, so the
// stand-in provides both the old and new listener methods.
function createMediaQueryList(query: string): MediaQueryList {
  const noListener = () => undefined;
  const mediaQueryList: Record<string, unknown> = {
    matches: false,
    media: query,
    onchange: null,
    addEventListener: noListener,
    removeEventListener: noListener,
    addListener: noListener,
    removeListener: noListener,
    dispatchEvent: () => false,
  };
  return mediaQueryList as unknown as MediaQueryList;
}

window.matchMedia = createMediaQueryList;
