// Draws one frame of a document into a PNG for the Compare view and gives back a URL the
// page can show. The URL is released when the frame or document changes.
import { useEffect, useState } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { exportRaster } from '../../render/exportRaster';
import { getProblemReporter } from '../feedback/problems';

/** Frames are often shown larger than their size, so they are drawn at twice the screen's density. */
const DENSITY_FACTOR = 2;
const MAX_SCALE = 4;

function compareScale(): number {
  return Math.min(MAX_SCALE, DENSITY_FACTOR * Math.max(1, window.devicePixelRatio));
}

interface DrawnImage {
  readonly document: DxhDocument;
  readonly frameId: NodeId;
  readonly url: string;
}

export function useFrameImage(document: DxhDocument | null, frameId: NodeId | null): string | null {
  const [drawn, setDrawn] = useState<DrawnImage | null>(null);
  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    if (document && frameId) {
      exportRaster(document, frameId, compareScale(), 'png')
        .then((bytes) => {
          if (cancelled || !bytes) return;
          made = URL.createObjectURL(new Blob([bytes.slice()], { type: 'image/png' }));
          setDrawn({ document, frameId, url: made });
        })
        .catch((error: unknown) => {
          getProblemReporter().report('unexpected', error, 'Compare');
        });
    }
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [document, frameId]);
  // An image drawn for another frame or document is never shown.
  return drawn && drawn.document === document && drawn.frameId === frameId ? drawn.url : null;
}
