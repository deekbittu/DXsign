// Reads .dxh text in a Web Worker and returns the result. Each read gets its own worker,
// which is ended as soon as the result arrives, so nothing is left running.
import type { DxhDocument } from '../document/documentModel';
import type { DxhFileVersion, DxhReadResult } from './readDxh';

/** What the worker sends back: a valid document travels as JSON text. */
export type WorkerReadResult =
  | {
      readonly ok: true;
      readonly documentJson: string;
      readonly migratedFrom: number | null;
      readonly versionsJson: string;
    }
  | Extract<DxhReadResult, { ok: false }>;

function fromWorker(result: WorkerReadResult): DxhReadResult {
  if (!result.ok) return result;
  const document = JSON.parse(result.documentJson) as DxhDocument;
  const versions = JSON.parse(result.versionsJson) as DxhFileVersion[];
  return { ok: true, document, migratedFrom: result.migratedFrom, versions };
}

export function readDxhInWorker(text: string): Promise<DxhReadResult> {
  if (typeof Worker === 'undefined') {
    // Loaded only when needed, so the validator stays out of the main bundle.
    return import('./readDxh').then(({ readDxh }) => readDxh(text));
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./readDxh.worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<WorkerReadResult>) => {
      worker.terminate();
      resolve(fromWorker(event.data));
    });
    worker.addEventListener('error', (event) => {
      worker.terminate();
      reject(new Error(`Reading the file in the background failed: ${event.message}`));
    });
    worker.postMessage(text);
  });
}
