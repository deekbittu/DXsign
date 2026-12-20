// Tells the user when DXH Studio is ready offline and when an update is waiting.
import { ToastQueue } from '@adobe/react-spectrum';
import { registerServiceWorker } from '../../platform/browser/serviceWorker';
import { messages } from '../messages';
import { getAppAutosaver } from '../recovery/appAutosave';
import { formatProblemToast, getProblemReporter, showSuccessToast } from './problems';

export function startOfflineSupport(): void {
  registerServiceWorker({
    onOfflineReady: () => {
      showSuccessToast(messages.offline.ready);
    },
    onUpdateReady: (applyUpdate) => {
      ToastQueue.info(messages.offline.updateReady, {
        actionLabel: messages.problems.reloadApp,
        shouldCloseOnAction: true,
        onAction: () => {
          void getAppAutosaver().saveNow().then(applyUpdate);
        },
      });
    },
    onError: (error) => {
      const problem = getProblemReporter().report('offlineUnavailable', error, 'Offline support');
      ToastQueue.negative(formatProblemToast(problem));
    },
  });
}
