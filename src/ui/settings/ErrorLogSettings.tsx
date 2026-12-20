// Settings → Error log: recent problems with time, code and message, and a button that
// copies the full details so they can be pasted into Claude for help.
import {
  ActionButton,
  Button,
  Cell,
  Column,
  Flex,
  Row,
  TableBody,
  TableHeader,
  TableView,
} from '@adobe/react-spectrum';
import { getPlatform } from '../../platform/getPlatform';
import type { ErrorLogEntry } from '../../platform/platformAdapter';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { getProblemReporter, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';
import { useErrorLog } from './useErrorLog';

const text = messages.settings;
const timeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'short',
  timeStyle: 'medium',
});
const TABLE_HEIGHT = 'size-4600';
const TIME_COLUMN_WIDTH = 160;
const CODE_COLUMN_WIDTH = 130;
const ACTION_COLUMN_WIDTH = 130;

function formatEntryForCopy(entry: ErrorLogEntry): string {
  return [
    `Code: ${entry.code}`,
    `Time: ${entry.time}`,
    `What happened: ${entry.message}`,
    '',
    entry.details,
  ].join('\n');
}

async function copyDetails(entry: ErrorLogEntry): Promise<void> {
  try {
    await getPlatform().clipboard.writeText(formatEntryForCopy(entry));
    showSuccessToast(text.detailsCopied);
  } catch (error) {
    getProblemReporter().report('copyFailed', error, 'Settings → Error log');
  }
}

async function clearLog(reload: () => void): Promise<void> {
  try {
    await getPlatform().errorLog.clear();
    showSuccessToast(text.errorLogCleared);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Settings → Error log');
  }
  reload();
}

function ErrorLogTable({ entries }: { entries: readonly ErrorLogEntry[] }) {
  const columns = text.errorLogColumns;
  return (
    <TableView
      aria-label={text.errorLogLabel}
      density="compact"
      height={TABLE_HEIGHT}
      overflowMode="wrap"
    >
      <TableHeader>
        <Column width={TIME_COLUMN_WIDTH}>{columns.time}</Column>
        <Column width={CODE_COLUMN_WIDTH}>{columns.code}</Column>
        <Column>{columns.message}</Column>
        <Column width={ACTION_COLUMN_WIDTH}>{columns.actions}</Column>
      </TableHeader>
      <TableBody>
        {entries.map((entry, index) => (
          <Row key={`${entry.time}-${String(index)}`}>
            <Cell>{timeFormatter.format(new Date(entry.time))}</Cell>
            <Cell>{entry.code}</Cell>
            <Cell>{entry.message}</Cell>
            <Cell>
              <ActionButton isQuiet onPress={() => void copyDetails(entry)}>
                {text.copyDetails}
              </ActionButton>
            </Cell>
          </Row>
        ))}
      </TableBody>
    </TableView>
  );
}

export function ErrorLogSettings() {
  const { entries, reload } = useErrorLog();
  if (entries === null) return null;
  if (entries.length === 0) {
    return (
      <EmptyState
        illustration={<SelectionIllustration />}
        title={text.errorLogEmpty}
        next={text.errorLogEmptyHint}
      />
    );
  }
  return (
    <Flex direction="column" gap="size-200" alignItems="start">
      <ErrorLogTable entries={entries} />
      <Button variant="secondary" onPress={() => void clearLog(reload)}>
        {text.clearErrorLog}
      </Button>
    </Flex>
  );
}
