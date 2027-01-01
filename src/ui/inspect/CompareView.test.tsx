// Tests the Compare view: the change list between a saved version and the current design,
// and its empty state when the frame didn't change. Frame images are left out here (they
// need CanvasKit); the end-to-end test covers them.
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { act, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import type { DxhDocument } from '../../document/documentModel';
import { closeCompare, openCompare, updateCompare } from '../../inspect/versions/compareStore';
import { useVersionStore } from '../../inspect/versions/versionStore';
import { writeDxh } from '../../io/writeDxh';
import { sampleDesign } from '../../testing/sampleDesign';
import { messages } from '../messages';
import { CompareView } from './CompareView';

vi.mock('./useFrameImage', () => ({ useFrameImage: () => null }));

const text = messages.inspect.compare;

function saveAsVersion(document: DxhDocument) {
  const version = {
    id: 'version_1',
    documentId: document.id,
    name: 'Before',
    savedAt: '2027-01-02T10:00:00.000Z',
    text: writeDxh(document),
  };
  useVersionStore.setState({ documentId: document.id, versions: [version] });
}

describe('CompareView', () => {
  afterEach(() => {
    act(closeCompare);
  });

  it('lists the layers that changed since a version', () => {
    const { document, frame, inner } = sampleDesign();
    saveAsVersion(document);
    useDocumentStore.getState().loadDocument({
      ...document,
      nodes: { ...document.nodes, [inner.id]: { ...inner, x: 40 } },
    });
    render(
      <Provider theme={defaultTheme}>
        <CompareView />
      </Provider>,
    );
    act(() => {
      openCompare('version_1', frame.id);
    });
    expect(screen.getByRole('heading', { name: text.title })).toBeInTheDocument();
    const list = screen.getByRole('list', { name: text.changesLabel });
    expect(list.textContent).toBe(text.change(inner.name, text.kinds.moved));
    act(() => {
      updateCompare({ mode: 'overlay' });
    });
    expect(screen.getByRole('slider', { name: text.slider })).toBeInTheDocument();
  });

  it('says so when nothing changed in the frame', () => {
    const { document, frame } = sampleDesign();
    saveAsVersion(document);
    useDocumentStore.getState().loadDocument(document);
    render(
      <Provider theme={defaultTheme}>
        <CompareView />
      </Provider>,
    );
    act(() => {
      openCompare('version_1', frame.id);
    });
    expect(screen.getByText(messages.emptyStates.compareChanges.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.compareChanges.hint)).toBeInTheDocument();
  });
});
