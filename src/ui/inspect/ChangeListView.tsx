// The Compare view's list of changes in the chosen frame, one line per layer, with an
// empty state when nothing changed.
import { useMemo } from 'react';
import { changeList, type ChangeKind } from '../../inspect/versions/changeList';
import { messages } from '../messages';
import type { CompareSide } from './CompareImages';

const text = messages.inspect.compare;

function describeKinds(kinds: readonly ChangeKind[]): string {
  return kinds.map((kind) => text.kinds[kind]).join(', ');
}

export function ChangeListView({ before, after }: { before: CompareSide; after: CompareSide }) {
  const changes = useMemo(() => {
    if (!before.document || !after.document || !before.frameId || !after.frameId) return null;
    return changeList(before.document, before.frameId, after.document, after.frameId);
  }, [before, after]);
  if (changes === null) return null;
  if (changes.length === 0) {
    return (
      <div className="dxh-queue-empty">
        <p>{messages.emptyStates.compareChanges.title}</p>
        <p>{messages.emptyStates.compareChanges.hint}</p>
      </div>
    );
  }
  return (
    <ul className="dxh-compare-changes" aria-label={text.changesLabel}>
      {changes.map((change) => (
        <li key={`${change.id}-${change.kinds.join()}`}>
          {text.change(change.name, describeKinds(change.kinds))}
        </li>
      ))}
    </ul>
  );
}
