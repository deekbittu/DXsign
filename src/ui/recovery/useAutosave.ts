// Runs autosave every 30 seconds and whenever the tab loses focus or is hidden, and warns
// before the tab is closed with unsaved changes. Everything is removed on unmount.
import { useEffect } from 'react';
import { selectHasUnsavedChanges, useDocumentStore } from '../../document/documentStore';
import { AUTOSAVE_INTERVAL_MS } from '../../io/autosave';
import { getAppAutosaver } from './appAutosave';

function warnBeforeLeaving(event: BeforeUnloadEvent): void {
  if (!selectHasUnsavedChanges(useDocumentStore.getState())) return;
  void getAppAutosaver().saveNow();
  event.preventDefault();
}

export function useAutosave(): void {
  useEffect(() => {
    const saveNow = () => void getAppAutosaver().saveNow();
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    const timer = window.setInterval(saveNow, AUTOSAVE_INTERVAL_MS);
    window.addEventListener('blur', saveNow);
    document.addEventListener('visibilitychange', saveWhenHidden);
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('blur', saveNow);
      document.removeEventListener('visibilitychange', saveWhenHidden);
      window.removeEventListener('beforeunload', warnBeforeLeaving);
    };
  }, []);
}
