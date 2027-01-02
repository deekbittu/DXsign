// Properties of selected connectors: the path (straight, elbow or curved), arrowheads at
// either end, and a label shown in the middle of the line.
import { Checkbox, TextField } from '@adobe/react-spectrum';
import { useState } from 'react';
import type { GroupNode } from '../../document/nodes/nodeTypes';
import { changeConnector } from '../../whiteboard/connectors/connectorActions';
import type { ConnectorInfo, ConnectorRoute } from '../../whiteboard/model/boardTypes';
import { messages } from '../messages';
import { PickerProp, PropertySection } from '../properties/fields';
import { commitChange } from '../properties/selectionEdits';

const text = messages.whiteboard;

function change(next: Partial<ConnectorInfo>) {
  commitChange(messages.commands.changeConnector, (node) => changeConnector(node, next));
}

function shared<Key extends keyof ConnectorInfo>(connectors: readonly GroupNode[], key: Key) {
  const values = new Set(connectors.map((connector) => connector.connector?.[key]));
  const [value] = [...values];
  return values.size === 1 ? value : undefined;
}

function LabelField({ connectors }: { readonly connectors: readonly GroupNode[] }) {
  const label = shared(connectors, 'label');
  const [draft, setDraft] = useState(typeof label === 'string' ? label : '');
  return (
    <TextField
      label={text.connectorText}
      value={draft}
      width="100%"
      onChange={setDraft}
      onBlur={() => {
        if (draft !== label) change({ label: draft });
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && draft !== label) change({ label: draft });
      }}
    />
  );
}

export function ConnectorSection({ connectors }: { readonly connectors: readonly GroupNode[] }) {
  const route = shared(connectors, 'route');
  return (
    <PropertySection title={text.connectorSection}>
      <PickerProp<ConnectorRoute>
        label={text.routeLabel}
        value={typeof route === 'string' ? route : null}
        options={text.routes}
        onChange={(next) => {
          change({ route: next });
        }}
      />
      <Checkbox
        isSelected={shared(connectors, 'startArrow') === true}
        onChange={(startArrow) => {
          change({ startArrow });
        }}
      >
        {text.startArrowLabel}
      </Checkbox>
      <Checkbox
        isSelected={shared(connectors, 'endArrow') === true}
        onChange={(endArrow) => {
          change({ endArrow });
        }}
      >
        {text.endArrowLabel}
      </Checkbox>
      <LabelField key={String(shared(connectors, 'label'))} connectors={connectors} />
    </PropertySection>
  );
}
