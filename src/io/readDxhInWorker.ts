// Reads .dxh text in a Web Worker and returns the result. Each read gets its own worker,
// which is ended as soon as the result arrives, so nothing is left running.
import { readDxh, type DxhReadResult } from './readDxh';

export function readDxhInWorker(text: string): Promise<DxhReadResult> {
  if (typeof Worker === 'undefined') return Promise.resolve(readDxh(text));
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./readDxh.worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<DxhReadResult>) => {
      worker.terminate();
      resolve(event.data);
    });
    worker.addEventListener('error', (event) => {
      worker.terminate();
      reject(new Error(`Reading the file in the background failed: ${event.message}`));
    });
    worker.postMessage(text);
  });
}
