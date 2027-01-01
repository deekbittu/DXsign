// Web Worker that reads .dxh text off the main thread, so opening a large file never
// freezes the window. A valid document is sent back as JSON text: the main thread parses
// text much faster than the browser copies a large tree of objects between threads.
import { readDxh } from './readDxh';
import type { WorkerReadResult } from './readDxhInWorker';

self.addEventListener('message', (event: MessageEvent<string>) => {
  const result = readDxh(event.data);
  const message: WorkerReadResult = result.ok
    ? {
        ok: true,
        documentJson: JSON.stringify(result.document),
        migratedFrom: result.migratedFrom,
        versionsJson: JSON.stringify(result.versions),
      }
    : result;
  self.postMessage(message);
});
