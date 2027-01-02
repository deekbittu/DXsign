// Properties of a selected table: how many rows and columns it has. Adding a row or column
// grows the table by one cell; removing one drops the cells in it.
import { NumberField } from '@adobe/react-spectrum';
import { editCommand } from '../../document/commands/editCommand';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { MAX_TABLE_SIZE, withTableSize } from '../../whiteboard/tables/tables';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { commitCommand } from '../properties/selectionEdits';

const text = messages.whiteboard;

function resize(table: FrameNode, rows: number, columns: number) {
  if (!Number.isInteger(rows) || !Number.isInteger(columns)) return;
  commitCommand(
    editCommand(messages.commands.resizeTable, (document) =>
      withTableSize(document, table, rows, columns),
    ),
  );
}

export function TablePanel({ table }: { readonly table: FrameNode }) {
  const { rows, columns } = table.boardTable ?? { rows: 1, columns: 1 };
  return (
    <PropertySection title={text.tableSection}>
      <NumberField
        label={text.tableRows}
        value={rows}
        minValue={1}
        maxValue={MAX_TABLE_SIZE}
        width="100%"
        onChange={(next) => {
          resize(table, next, columns);
        }}
      />
      <NumberField
        label={text.tableColumns}
        value={columns}
        minValue={1}
        maxValue={MAX_TABLE_SIZE}
        width="100%"
        onChange={(next) => {
          resize(table, rows, next);
        }}
      />
    </PropertySection>
  );
}
