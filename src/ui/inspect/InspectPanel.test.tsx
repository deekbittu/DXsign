// Tests the Inspect panel's empty state, the values it shows for a selected layer, the
// export queue and the Ready for dev section.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setPlatform } from '../../platform/getPlatform';
import type { PlatformAdapter, SavedVersion } from '../../platform/platformAdapter';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { sampleDesign } from '../../testing/sampleDesign';
import { messages } from '../messages';
import { InspectPanel } from './InspectPanel';
import { useInspectStore } from '../../inspect/editing/inspectState';
import { useExportQueueStore } from '../../inspect/exportQueue/queueStore';

function renderPanel() {
  return render(
    <Provider theme={defaultTheme}>
      <InspectPanel />
    </Provider>,
  );
}

const settings = {
  read: () => Promise.resolve(undefined),
  write: () => Promise.resolve(),
};
const savedVersions: SavedVersion[] = [];
const versions = {
  list: () => Promise.resolve([...savedVersions]),
  save: (version: SavedVersion) => {
    savedVersions.unshift(version);
    return Promise.resolve();
  },
  remove: () => Promise.resolve(),
};

describe('InspectPanel', () => {
  beforeEach(() => {
    setPlatform({ settings, versions } as unknown as PlatformAdapter);
    useEditorStore.getState().select([]);
    useInspectStore.getState().setMeasureToParent(false);
  });

  it('asks for a layer when nothing is selected', () => {
    renderPanel();
    expect(screen.getByText(messages.emptyStates.inspect.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.inspect.hint)).toBeInTheDocument();
  });

  it('shows the size and position of the selected layer', () => {
    const { document, inner } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    renderPanel();
    expect(screen.getByText(messages.inspect.sections.layout)).toBeInTheDocument();
    const values = screen.getAllByTestId('inspect-value').map((cell) => cell.textContent);
    expect(values.slice(0, 4)).toEqual(['50', '50', '10', '20']);
  });

  it('lists the space to the parent frame while Alt is held', () => {
    const { document, inner, frame } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    useInspectStore.getState().setMeasureToParent(true);
    renderPanel();
    expect(screen.getByText(messages.inspect.spacingTo(frame.name))).toBeInTheDocument();
    const values = screen.getAllByTestId('inspect-value').map((cell) => cell.textContent);
    expect(values.slice(-4)).toEqual(['20', '230', '10', '340']);
    expect(screen.getByText(messages.inspect.sides.bottom)).toBeInTheDocument();
  });

  it('copies a value when it is clicked', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setPlatform({ clipboard: { writeText }, settings, versions } as unknown as PlatformAdapter);
    const { document, inner } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    renderPanel();
    fireEvent.click(
      screen.getByRole('button', { name: messages.inspect.copyValue('Width', '50') }),
    );
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('50');
    });
  });

  it('asks for one layer when several are selected', () => {
    const { document, inner, loose } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id, loose.id]);
    renderPanel();
    expect(screen.getByText(messages.inspect.manySelected(2))).toBeInTheDocument();
    expect(screen.getByText(messages.inspect.pickOne)).toBeInTheDocument();
  });
});

describe('Code section', () => {
  it('shows CSS for the selected layer and copies it', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setPlatform({ clipboard: { writeText }, settings, versions } as unknown as PlatformAdapter);
    const { document, inner } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    renderPanel();
    const code = screen.getByLabelText(messages.inspect.code.label('CSS'));
    expect(code.textContent).toContain('width: 50px;');
    fireEvent.click(screen.getByRole('button', { name: messages.inspect.code.copy }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(code.textContent);
    });
  });
});

describe('Handoff sections', () => {
  beforeEach(() => {
    setPlatform({ settings, versions } as unknown as PlatformAdapter);
    useExportQueueStore.setState({ documentId: null, ids: [] });
  });

  it('shows the empty export queue and adds the selected layer', async () => {
    const { document, inner } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([]);
    renderPanel();
    expect(screen.getByText(messages.emptyStates.exportQueue.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.exportQueue.hint)).toBeInTheDocument();
    await waitFor(() => {
      expect(useExportQueueStore.getState().documentId).toBe(document.id);
    });
    act(() => {
      useEditorStore.getState().select([inner.id]);
    });
    fireEvent.click(screen.getByRole('button', { name: messages.inspect.queue.add(1) }));
    const list = screen.getByRole('list', { name: messages.inspect.queue.listLabel });
    expect(list.textContent).toContain(messages.inspect.queue.settings('PNG 1x'));
    expect(screen.getByRole('button', { name: messages.inspect.queue.exportZip(1) })).toBeEnabled();
    fireEvent.click(
      screen.getByRole('button', { name: messages.inspect.queue.remove(inner.name) }),
    );
    expect(screen.getByText(messages.emptyStates.exportQueue.title)).toBeInTheDocument();
  });

  it('marks a top-level frame ready for dev and undoes it', () => {
    const { document, frame, inner } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    const { unmount } = renderPanel();
    expect(screen.queryByText(messages.inspect.ready.heading)).not.toBeInTheDocument();
    unmount();
    useEditorStore.getState().select([frame.id]);
    renderPanel();
    expect(screen.getByText(messages.inspect.ready.notMarked)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: messages.inspect.ready.mark }));
    expect(screen.getByRole('button', { name: messages.inspect.ready.unmark })).toBeInTheDocument();
    act(() => {
      useDocumentStore.getState().undo();
    });
    expect(screen.getByRole('button', { name: messages.inspect.ready.mark })).toBeInTheDocument();
  });
});

describe('Versions section', () => {
  beforeEach(() => {
    savedVersions.length = 0;
    setPlatform({ settings, versions } as unknown as PlatformAdapter);
    useEditorStore.getState().select([]);
  });

  it('shows the empty state, saves a named version and lists it', async () => {
    const { document } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    renderPanel();
    expect(screen.getByText(messages.emptyStates.versions.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.versions.hint)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.inspect.versions.compare })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: messages.inspect.versions.save }));
    const list = await screen.findByRole('list', { name: messages.inspect.versions.listLabel });
    expect(list.textContent).toContain(messages.inspect.versions.defaultName(1));
    expect(savedVersions[0]?.documentId).toBe(document.id);
    expect(screen.getByRole('button', { name: messages.inspect.versions.compare })).toBeEnabled();
  });
});
