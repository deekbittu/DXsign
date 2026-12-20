// Web Worker that reads .dxh text off the main thread, so opening a large file never
// freezes the window.
import { readDxh } from './readDxh';

self.addEventListener('message', (event: MessageEvent<string>) => {
  self.postMessage(readDxh(event.data));
});
