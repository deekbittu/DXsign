// Checks the offline messages: ready, update waiting, and DXH-APP-004 when the service
// worker can't be registered. The real registration only runs in a built app.
import type { ServiceWorkerCallbacks } from '../../platform/browser/serviceWorker';
import { messages } from '../messages';
import { startOfflineSupport } from './offlineSupport';

const captured: { callbacks?: ServiceWorkerCallbacks } = {};
const toasts = vi.hoisted(() => ({ info: vi.fn(), negative: vi.fn(), positive: vi.fn() }));

vi.mock('../../platform/browser/serviceWorker', () => ({
  registerServiceWorker: (callbacks: ServiceWorkerCallbacks) => {
    captured.callbacks = callbacks;
  },
}));
vi.mock('@adobe/react-spectrum', () => ({ ToastQueue: toasts }));

function callbacks(): ServiceWorkerCallbacks {
  startOfflineSupport();
  if (!captured.callbacks) throw new Error('Service worker was not registered');
  return captured.callbacks;
}

describe('startOfflineSupport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('says when DXH Studio is ready offline', () => {
    callbacks().onOfflineReady();
    expect(toasts.positive).toHaveBeenCalledWith(messages.offline.ready, expect.anything());
  });

  it('offers a reload when an update is waiting', () => {
    callbacks().onUpdateReady(() => Promise.resolve());
    expect(toasts.info).toHaveBeenCalledWith(
      messages.offline.updateReady,
      expect.objectContaining({ actionLabel: messages.problems.reloadApp }),
    );
  });

  it('reports DXH-APP-004 with what happened and that work is safe', () => {
    callbacks().onError(new Error('SecurityError'));
    const text = String(toasts.negative.mock.calls[0]?.[0]);
    expect(text).toContain(messages.errors.offlineUnavailable.what);
    expect(text).toContain(messages.errors.offlineUnavailable.workSafety);
    expect(text).toContain('DXH-APP-004');
  });
});
