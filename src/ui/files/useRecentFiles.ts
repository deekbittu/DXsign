// Loads the recent files list and lets the user remove entries. Problems are reported,
// and the list stays empty rather than showing broken entries.
import { useCallback, useEffect, useState } from 'react';
import { getPlatform } from '../../platform/getPlatform';
import type { RecentFile } from '../../platform/platformAdapter';
import { getProblemReporter } from '../feedback/problems';

async function loadRecentFiles(): Promise<RecentFile[]> {
  try {
    return await getPlatform().recentFiles.list();
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Recent files');
    return [];
  }
}

export function useRecentFiles() {
  const [recentFiles, setRecentFiles] = useState<RecentFile[] | null>(null);
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    void loadRecentFiles().then((files) => {
      if (isActive) setRecentFiles(files);
    });
    return () => {
      isActive = false;
    };
  }, [loadCount]);

  const remove = useCallback(async (id: number) => {
    try {
      await getPlatform().recentFiles.remove(id);
    } catch (error) {
      getProblemReporter().report('unexpected', error, 'Recent files');
    }
    setLoadCount((count) => count + 1);
  }, []);

  return { recentFiles, remove };
}
