// Loads recent problems for Settings → Error log: the saved log, or this session's
// problems if the saved log can't be read.
import { useCallback, useEffect, useState } from 'react';
import { getPlatform } from '../../platform/getPlatform';
import type { ErrorLogEntry } from '../../platform/platformAdapter';
import { getProblemReporter } from '../feedback/problems';

export const ERROR_LOG_DISPLAY_LIMIT = 200;

async function loadEntries(): Promise<ErrorLogEntry[]> {
  try {
    return await getPlatform().errorLog.listRecent(ERROR_LOG_DISPLAY_LIMIT);
  } catch (error) {
    const reporter = getProblemReporter();
    reporter.report('errorLogUnavailable', error, 'Settings → Error log');
    return [...reporter.sessionProblems()];
  }
}

export function useErrorLog() {
  const [entries, setEntries] = useState<ErrorLogEntry[] | null>(null);
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    void loadEntries().then((loaded) => {
      if (isActive) setEntries(loaded);
    });
    const unsubscribe = getProblemReporter().subscribe(() => {
      setLoadCount((count) => count + 1);
    });
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [loadCount]);

  const reload = useCallback(() => {
    setLoadCount((count) => count + 1);
  }, []);

  return { entries, reload };
}
