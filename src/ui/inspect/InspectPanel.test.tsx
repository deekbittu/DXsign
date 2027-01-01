// Tests the Inspect panel's empty state and the values it shows for a selected layer.
import { render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { sampleDesign } from '../../testing/sampleDesign';
import { messages } from '../messages';
import { InspectPanel } from './InspectPanel';
import { useInspectStore } from '../../inspect/editing/inspectState';

function renderPanel() {
  return render(
    <Provider theme={defaultTheme}>
      <InspectPanel />
    </Provider>,
  );
}

describe('InspectPanel', () => {
  beforeEach(() => {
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
    expect(values).toEqual(['50', '50', '10', '20']);
  });

  it('lists the space to the parent frame while Alt is held', () => {
    const { document, inner, frame } = sampleDesign();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().select([inner.id]);
    useInspectStore.getState().setMeasureToParent(true);
    renderPanel();
    expect(screen.getByText(messages.inspect.spacingTo(frame.name))).toBeInTheDocument();
    const values = screen.getAllByTestId('inspect-value').map((cell) => cell.textContent);
    expect(values.slice(4)).toEqual(['20', '230', '10', '340']);
    expect(screen.getByText(messages.inspect.sides.bottom)).toBeInTheDocument();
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
