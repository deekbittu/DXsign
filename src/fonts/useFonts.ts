// Font set-up while the editor is open: loads fonts added in earlier visits, lists the
// computer's fonts when the browser already allows it, and loads local families that the
// open design uses.
import { useEffect } from 'react';
import { useDocumentStore } from '../document/documentStore';
import { getProblemReporter, showProblemToast } from '../ui/feedback/problems';
import { ensureFamilyLoaded, listLocalFonts, loadSavedFonts } from './addFonts';
import { useFontStore } from './fontStore';

async function localFontsAllowed(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: 'local-fonts' as PermissionName });
    return status.state === 'granted';
  } catch {
    // Browsers without this permission can't list local fonts at all.
    return false;
  }
}

async function startFonts(): Promise<void> {
  try {
    await loadSavedFonts();
  } catch (error) {
    showProblemToast(getProblemReporter().report('fontsUnavailable', error, 'Fonts'));
  }
  if (await localFontsAllowed()) await listLocalFonts();
}

function usedFamilies(): Set<string> {
  const families = new Set<string>();
  for (const node of Object.values(useDocumentStore.getState().history.document.nodes)) {
    if (node.type === 'text') families.add(node.fontFamily);
  }
  return families;
}

/** Call once from the canvas, after the renderer (and so the font library) is ready. */
export function useFonts(isReady: boolean): void {
  useEffect(() => {
    if (isReady) void startFonts();
  }, [isReady]);
  const document = useDocumentStore((state) => state.history.document);
  const fontsVersion = useFontStore((state) => state.version);
  useEffect(() => {
    if (!isReady) return;
    for (const family of usedFamilies()) void ensureFamilyLoaded(family);
  }, [isReady, document, fontsVersion]);
}
