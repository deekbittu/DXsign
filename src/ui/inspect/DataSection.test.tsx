// Tests the Data section: its note for unmarked layers, the name and sample fields of a
// marked field, renaming it, and undo.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import { runCommand } from '../../editor/tools/editorContext';
import { dataBindingCommand } from '../../inspect/reactExport/dataCommands';
import { reactExportFixture } from '../../inspect/reactExport/reactExportFixture';
import { sampleDesign } from '../../testing/sampleDesign';
import { messages } from '../messages';
import { DataSection } from './DataSection';

const text = messages.inspect.data;

function renderSection(nodeId: string) {
  const node = useDocumentStore.getState().history.document.nodes[nodeId];
  if (!node) throw new Error('No node');
  return render(
    <Provider theme={defaultTheme}>
      <DataSection node={node} />
    </Provider>,
  );
}

/** The first text layer marked as a field, with its mark. */
function firstField() {
  for (const node of Object.values(useDocumentStore.getState().history.document.nodes)) {
    if (node.type === 'text' && node.dataBinding?.role === 'field') {
      return { id: node.id, binding: node.dataBinding };
    }
  }
  throw new Error('No field');
}

describe('DataSection', () => {
  beforeEach(() => {
    const { document } = reactExportFixture();
    useDocumentStore.getState().loadDocument(document);
  });

  it('explains data marks on an unmarked frame', () => {
    const { frame, document } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    renderSection(frame.id);
    expect(screen.getByText(text.heading)).toBeInTheDocument();
    expect(screen.getByText(text.note)).toBeInTheDocument();
    expect(screen.getAllByText(text.roles.none).length).toBeGreaterThan(0);
  });

  it('is hidden for layers that cannot be marked', () => {
    const { inner, document } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    renderSection(inner.id);
    expect(screen.queryByText(text.heading)).not.toBeInTheDocument();
  });

  it('shows the name and sample of a field, renames it and undoes', () => {
    const field = firstField();
    const { name: original, sample } = field.binding;
    renderSection(field.id);
    expect(screen.getAllByText(text.samples[sample ?? 'text']).length).toBeGreaterThan(0);
    const name = screen.getByLabelText(text.name);
    fireEvent.change(name, { target: { value: 'buyer' } });
    fireEvent.blur(name);
    expect(useDocumentStore.getState().history.document.nodes[field.id]).toMatchObject({
      dataBinding: { name: 'buyer' },
    });
    act(() => {
      useDocumentStore.getState().undo();
    });
    expect(screen.getByLabelText(text.name)).toHaveValue(original);
  });

  it('removes a mark with a command', () => {
    const field = firstField();
    renderSection(field.id);
    act(() => {
      runCommand(dataBindingCommand(messages.commands.setDataBinding, [field.id], null));
    });
    expect(screen.queryByLabelText(text.name)).not.toBeInTheDocument();
    expect(screen.getByText(text.fieldNote)).toBeInTheDocument();
  });
});
