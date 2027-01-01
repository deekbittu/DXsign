// The Code section of the Inspect panel: pick a language (and units for web code), read
// the code generated on this device for the selected layer, and copy it with one button.
import { ActionButton, Flex, Text } from '@adobe/react-spectrum';
import Copy from '@spectrum-icons/workflow/Copy';
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import type { CodeLanguage } from '../../inspect/code/codeShared';
import { layerCode, usesWebUnits } from '../../inspect/code/layerCode';
import type { WebUnit } from '../../inspect/code/units';
import { useInspectStore } from '../../inspect/editing/inspectState';
import { messages } from '../messages';
import { PickerProp, PropertySection } from '../properties/fields';
import { copyValue } from './copyValue';

const text = messages.inspect.code;

function CodePickers() {
  const language = useInspectStore((state) => state.codeLanguage);
  const unit = useInspectStore((state) => state.webUnit);
  return (
    <Flex gap="size-100">
      <PickerProp<CodeLanguage>
        label={text.language}
        value={language}
        options={text.languages}
        onChange={(next) => {
          useInspectStore.getState().setCodeLanguage(next);
        }}
      />
      {usesWebUnits(language) ? (
        <PickerProp<WebUnit>
          label={text.units}
          value={unit}
          options={text.unitNames}
          onChange={(next) => {
            useInspectStore.getState().setWebUnit(next);
          }}
        />
      ) : null}
    </Flex>
  );
}

export function CodeSection({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectVisibleDocument);
  const language = useInspectStore((state) => state.codeLanguage);
  const unit = useInspectStore((state) => state.webUnit);
  const code = useMemo(
    () => layerCode(document, node, language, unit),
    [document, node, language, unit],
  );
  return (
    <PropertySection title={text.heading}>
      <CodePickers />
      <pre
        className="dxh-inspect-code"
        aria-label={text.label(text.languages[language])}
        tabIndex={0}
      >
        <code>{code}</code>
      </pre>
      <ActionButton
        onPress={() => {
          void copyValue(text.heading, code, text.copied);
        }}
      >
        <Copy />
        <Text>{text.copy}</Text>
      </ActionButton>
    </PropertySection>
  );
}
