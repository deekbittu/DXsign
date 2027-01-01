// The Sample data part of the HTML prototype dialog: which lists the chosen frames have
// and whether each shows imported or made-up records, with buttons to import JSON or CSV,
// save sample-data.json and go back to made-up data.
import { ActionButton, Flex, Heading, Text } from '@adobe/react-spectrum';
import { useState } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import {
  importSampleData,
  restoreMadeUpData,
  saveSampleDataJson,
} from '../../inspect/htmlPrototype/prototypeExport';
import { collectDataModel, type DataSpec } from '../../inspect/reactExport/dataModel';
import { isImported, listSpecs, recordsFor } from '../../inspect/sampleData/sampleDataSets';
import { messages } from '../messages';
import { Note, PickerProp } from '../properties/fields';
import './exportDialogs.css';

const text = messages.htmlPrototype;

interface SampleDataProps {
  readonly document: DxhDocument;
  readonly frameIds: readonly NodeId[];
}

function ListSources({ document, lists }: { document: DxhDocument; lists: readonly DataSpec[] }) {
  return (
    <ul aria-label={text.sampleHeading} className="dxh-sample-lists">
      {lists.map((spec) => (
        <li key={spec.label}>
          {text.listSource(
            spec.label,
            recordsFor(document, spec).length,
            isImported(document, spec),
          )}
        </li>
      ))}
    </ul>
  );
}

function SampleDataButtons({
  document,
  frameIds,
  csvList,
}: SampleDataProps & { csvList: string | null }) {
  return (
    <Flex wrap gap="size-100">
      <ActionButton onPress={() => void importSampleData(document, csvList)}>
        <Text>{text.importData}</Text>
      </ActionButton>
      <ActionButton onPress={() => void saveSampleDataJson(document, frameIds)}>
        <Text>{text.saveSample}</Text>
      </ActionButton>
      <ActionButton isDisabled={document.sampleData === undefined} onPress={restoreMadeUpData}>
        <Text>{text.useMadeUp}</Text>
      </ActionButton>
    </Flex>
  );
}

export function SampleDataFields({ document, frameIds }: SampleDataProps) {
  const lists = listSpecs(collectDataModel(document, frameIds));
  const [chosen, setChosen] = useState<string | null>(null);
  const csvList = lists.find((spec) => spec.label === chosen)?.label ?? lists[0]?.label ?? null;
  const options = Object.fromEntries(lists.map((spec) => [spec.label, spec.label]));
  return (
    <Flex direction="column" gap="size-100">
      <Heading level={3} margin={0}>
        {text.sampleHeading}
      </Heading>
      {lists.length === 0 ? (
        <Note>{text.noLists}</Note>
      ) : (
        <>
          <Note>{text.sampleNote}</Note>
          <ListSources document={document} lists={lists} />
          {lists.length > 1 && (
            <PickerProp<string>
              label={text.csvList}
              value={csvList}
              options={options}
              onChange={setChosen}
            />
          )}
          <SampleDataButtons document={document} frameIds={frameIds} csvList={csvList} />
        </>
      )}
    </Flex>
  );
}
