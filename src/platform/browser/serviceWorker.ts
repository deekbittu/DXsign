// Registers the service worker that makes DXH Studio work offline. A new version never
// reloads by itself: the user is told, and work is autosaved before the reload.
import { registerSW } from 'virtual:pwa-register';

export interface ServiceWorkerCallbacks {
  onOfflineReady: () => void;
  /** Called with a function that installs the new version and reloads. */
  onUpdateReady: (applyUpdate: () => Promise<void>) => void;
  onError: (error: unknown) => void;
}

export function registerServiceWorker(callbacks: ServiceWorkerCallbacks): void {
  if (!('serviceWorker' in navigator)) {
    callbacks.onError(new Error('This browser does not support service workers'));
    return;
  }
  const updateServiceWorker = registerSW({
    onOfflineReady: callbacks.onOfflineReady,
    onNeedRefresh: () => {
      callbacks.onUpdateReady(() => updateServiceWorker(true));
    },
    onRegisterError: callbacks.onError,
  });
}
