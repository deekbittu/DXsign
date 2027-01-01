// The two frame images of the Compare view: side by side, or stacked with a slider that
// uncovers the "after" image from the left over the "before" image.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { CompareMode } from '../../inspect/versions/compareStore';
import { messages } from '../messages';
import { useFrameImage } from './useFrameImage';

const text = messages.inspect.compare;
const FULL = 100;

export interface CompareSide {
  readonly document: DxhDocument | null;
  readonly frameId: NodeId | null;
}

interface CompareImagesProps {
  readonly before: CompareSide;
  readonly after: CompareSide;
  readonly mode: CompareMode;
  readonly reveal: number;
  readonly frameName: string;
}

function FrameImage({ url, label }: { readonly url: string | null; readonly label: string }) {
  if (!url) return <div className="dxh-compare-missing">{text.noFrame}</div>;
  return <img className="dxh-compare-image" src={url} alt={label} />;
}

export function CompareImages({ before, after, mode, reveal, frameName }: CompareImagesProps) {
  const beforeUrl = useFrameImage(before.document, before.frameId);
  const afterUrl = useFrameImage(after.document, after.frameId);
  const beforeLabel = text.imageLabel(text.before, frameName);
  const afterLabel = text.imageLabel(text.after, frameName);
  if (mode === 'side') {
    return (
      <div className="dxh-compare-side">
        <figure>
          <figcaption>{text.before}</figcaption>
          <FrameImage url={beforeUrl} label={beforeLabel} />
        </figure>
        <figure>
          <figcaption>{text.after}</figcaption>
          <FrameImage url={afterUrl} label={afterLabel} />
        </figure>
      </div>
    );
  }
  return (
    <div className="dxh-compare-overlay">
      <FrameImage url={beforeUrl} label={beforeLabel} />
      {afterUrl ? (
        <img
          className="dxh-compare-image dxh-compare-top"
          src={afterUrl}
          alt={afterLabel}
          style={{ clipPath: `inset(0 ${String(FULL - reveal)}% 0 0)` }}
        />
      ) : null}
    </div>
  );
}
