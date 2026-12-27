// The design's variables: one row per variable with its name and a value for each mode
// (a color swatch or a number), and buttons to add color or number variables and modes.
// Color changes show at once and are saved as one undo step when the dragging pauses.
import { ActionButton, Flex, Grid, NumberField, repeat } from '@adobe/react-spectrum';
import Delete from '@spectrum-icons/workflow/Delete';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import {
  deleteVariableCommand,
  putVariableCommand,
  renameModeCommand,
} from '../../document/library/libraryCommands';
import type { DxhVariable, ModeId } from '../../document/library/libraryTypes';
import { addMode, addVariable } from '../../editor/actions/libraryActions';
import { currentDocument, runCommand, showPreview } from '../../editor/tools/editorContext';
import { messages } from '../messages';
import { ColorProp } from '../properties/fields';
import { LIVE_COMMIT_DELAY_MS } from '../properties/selectionEdits';
import { LibraryGroup } from './LibraryGroup';
import { NameField } from './NameField';

const text = messages.library;
const label = messages.commands.editVariable;
let pendingTimer: ReturnType<typeof setTimeout> | undefined;

/** Shows the change now and records it once changes pause. */
function liveUpdate(variable: DxhVariable): void {
  clearTimeout(pendingTimer);
  const command = putVariableCommand(variable, label);
  showPreview(command.do(currentDocument()));
  pendingTimer = setTimeout(() => {
    runCommand(putVariableCommand(variable, label));
  }, LIVE_COMMIT_DELAY_MS);
}

function ValueField({
  variable,
  modeId,
  modeName,
}: {
  variable: DxhVariable;
  modeId: ModeId;
  modeName: string;
}) {
  const value = variable.values[modeId];
  const fieldLabel = text.valueIn(variable.name, modeName);
  const withValue = (next: string | number) => ({
    ...variable,
    values: { ...variable.values, [modeId]: next },
  });
  if (variable.type === 'color') {
    return (
      <ColorProp
        label={fieldLabel}
        value={typeof value === 'string' ? value : '#000000'}
        onChange={(hex) => {
          liveUpdate(withValue(hex));
        }}
      />
    );
  }
  return (
    <NumberField
      aria-label={fieldLabel}
      hideStepper
      isQuiet
      minWidth={0}
      value={typeof value === 'number' ? value : Number.NaN}
      onChange={(next) => {
        if (Number.isFinite(next)) runCommand(putVariableCommand(withValue(next), label));
      }}
    />
  );
}

function VariableRow({ variable }: { readonly variable: DxhVariable }) {
  const modes = useDocumentStore((state) => selectDocument(state).variables.modes);
  return (
    <>
      <NameField
        label={text.variableName}
        value={variable.name}
        onCommit={(name) => {
          runCommand(putVariableCommand({ ...variable, name }, label));
        }}
      />
      {modes.map((mode) => (
        <ValueField key={mode.id} variable={variable} modeId={mode.id} modeName={mode.name} />
      ))}
      <ActionButton
        isQuiet
        aria-label={text.deleteVariable(variable.name)}
        onPress={() => {
          runCommand(deleteVariableCommand(variable.id));
        }}
      >
        <Delete />
      </ActionButton>
    </>
  );
}

function ModeHeader() {
  const modes = useDocumentStore((state) => selectDocument(state).variables.modes);
  return (
    <>
      <span />
      {modes.map((mode) => (
        <NameField
          key={mode.id}
          label={text.renameMode(mode.name)}
          value={mode.name}
          onCommit={(name) => {
            runCommand(renameModeCommand(mode.id, name));
          }}
        />
      ))}
      <span />
    </>
  );
}

function VariableActions() {
  return (
    <>
      <ActionButton
        onPress={() => {
          addVariable('color');
        }}
      >
        {text.addColorVariable}
      </ActionButton>
      <ActionButton
        onPress={() => {
          addVariable('number');
        }}
      >
        {text.addNumberVariable}
      </ActionButton>
      <ActionButton onPress={addMode}>{text.addMode}</ActionButton>
    </>
  );
}

export function VariablesTable() {
  const variables = useDocumentStore((state) => selectDocument(state).variables);
  const list = Object.values(variables.variables);
  const actions = <VariableActions />;
  return (
    <LibraryGroup
      title={text.variables}
      empty={list.length === 0 ? text.noVariables : null}
      actions={actions}
    >
      {list.length > 0 ? (
        <Flex direction="column">
          <Grid
            columns={['minmax(0, 1.4fr)', repeat(variables.modes.length, 'minmax(0, 1fr)'), 'auto']}
            gap="size-50"
            alignItems="center"
          >
            <ModeHeader />
            {list.map((variable) => (
              <VariableRow key={variable.id} variable={variable} />
            ))}
          </Grid>
        </Flex>
      ) : null}
    </LibraryGroup>
  );
}
