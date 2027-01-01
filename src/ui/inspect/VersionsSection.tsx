// The Versions section of the Inspect panel: save the design as it is now under a name,
// see and delete saved versions, and open Compare. Versions stay on this computer unless
// the design is saved with File > Save with versions.
import { ActionButton, Button, Flex, TextField } from '@adobe/react-spectrum';
import Delete from '@spectrum-icons/workflow/Delete';
import { useEffect, useState } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhDocument } from '../../document/documentModel';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId } from '../../editor/tools/editorContext';
import { openCompare } from '../../inspect/versions/compareStore';
import {
  loadVersions,
  removeVersion,
  saveVersion,
  useVersionStore,
} from '../../inspect/versions/versionStore';
import type { SavedVersion } from '../../platform/platformAdapter';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { CompareView } from './CompareView';
import { formatMarkedDate } from './ReadyForDevSection';

const text = messages.inspect.versions;

/** The selected layer's top-level frame, else the page's first frame. */
function compareFrameId(document: DxhDocument): string | null {
  const pageId = currentPageId();
  let node = document.nodes[useEditorStore.getState().selectedIds[0] ?? ''];
  while (node && node.parentId !== pageId) node = document.nodes[node.parentId];
  if (node?.type === 'frame') return node.id;
  const page = document.pages.find((candidate) => candidate.id === pageId);
  return page?.childIds.find((id) => document.nodes[id]?.type === 'frame') ?? null;
}

async function saveNamedVersion(document: DxhDocument, name: string): Promise<boolean> {
  try {
    const saved = await saveVersion(document, name);
    showSuccessToast(text.saved(saved.name));
    return true;
  } catch (error) {
    showProblemToast(getProblemReporter().report('versionNotSaved', error, 'Save version'));
    return false;
  }
}

function useDocumentVersions(documentId: string): readonly SavedVersion[] {
  useEffect(() => {
    loadVersions(documentId).catch((error: unknown) => {
      getProblemReporter().report('unexpected', error, 'Saved versions');
    });
  }, [documentId]);
  return useVersionStore((state) => state.versions);
}

function VersionList({ versions }: { readonly versions: readonly SavedVersion[] }) {
  if (versions.length === 0) {
    return (
      <div className="dxh-queue-empty">
        <p>{messages.emptyStates.versions.title}</p>
        <p>{messages.emptyStates.versions.hint}</p>
      </div>
    );
  }
  return (
    <ul className="dxh-queue-list" aria-label={text.listLabel}>
      {versions.map((version) => (
        <li key={version.id} className="dxh-queue-item">
          <span className="dxh-queue-name">
            <span>{version.name}</span>
            <span className="dxh-queue-files">{formatMarkedDate(version.savedAt)}</span>
          </span>
          <ActionButton
            isQuiet
            aria-label={text.remove(version.name)}
            onPress={() => {
              void removeVersion(version);
            }}
          >
            <Delete />
          </ActionButton>
        </li>
      ))}
    </ul>
  );
}

export function VersionsSection() {
  const document = useDocumentStore(selectDocument);
  const versions = useDocumentVersions(document.id);
  const [name, setName] = useState('');
  const save = async () => {
    const chosen = name.trim() || text.defaultName(versions.length + 1);
    if (await saveNamedVersion(document, chosen)) setName('');
  };
  return (
    <PropertySection title={text.heading}>
      <Flex gap="size-100" alignItems="end">
        <TextField label={text.nameLabel} value={name} onChange={setName} flex={1} minWidth={0} />
        <Button variant="secondary" onPress={() => void save()}>
          {text.save}
        </Button>
      </Flex>
      <VersionList versions={versions} />
      <Button
        variant="accent"
        isDisabled={versions.length === 0}
        onPress={() => {
          openCompare(versions[0]?.id ?? null, compareFrameId(document));
        }}
      >
        {text.compare}
      </Button>
      <CompareView />
    </PropertySection>
  );
}
