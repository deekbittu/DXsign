// The design's styles by kind (fill, text, effect): rename in place or delete. Deleting a
// style leaves the layers that used it looking the same.
import { ActionButton, Flex, View } from '@adobe/react-spectrum';
import Delete from '@spectrum-icons/workflow/Delete';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { deleteStyleCommand, updateStyleCommand } from '../../document/library/libraryCommands';
import type { DxhStyle, StyleType } from '../../document/library/libraryTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { messages } from '../messages';
import { LibraryGroup } from './LibraryGroup';
import { NameField } from './NameField';

const text = messages.library;
const TYPES: readonly StyleType[] = ['fill', 'text', 'effect'];
const SWATCH = 'size-200';

function swatchColor(style: DxhStyle): string | undefined {
  if (style.type !== 'fill') return undefined;
  const first = style.paints[0];
  return first?.type === 'solid' ? first.color : undefined;
}

function StyleRow({ style }: { readonly style: DxhStyle }) {
  const color = swatchColor(style);
  return (
    <Flex alignItems="center" gap="size-100">
      {color ? (
        <View
          width={SWATCH}
          height={SWATCH}
          borderRadius="small"
          UNSAFE_style={{ background: color }}
        />
      ) : null}
      <NameField
        label={text.renameStyle(style.name)}
        value={style.name}
        onCommit={(name) => {
          runCommand(updateStyleCommand({ ...style, name }));
        }}
      />
      <ActionButton
        isQuiet
        aria-label={text.deleteStyle(style.name)}
        onPress={() => {
          runCommand(deleteStyleCommand(style.id));
        }}
      >
        <Delete />
      </ActionButton>
    </Flex>
  );
}

export function StylesList() {
  const styles = Object.values(useDocumentStore((state) => selectDocument(state).styles));
  return (
    <LibraryGroup title={text.styles} empty={styles.length === 0 ? text.noStyles : null}>
      {TYPES.map((type) => {
        const ofType = styles.filter((style) => style.type === type);
        return ofType.length === 0 ? null : (
          <Flex key={type} direction="column" gap="size-50">
            <span>{text.styleTypes[type]}</span>
            {ofType.map((style) => (
              <StyleRow key={style.id} style={style} />
            ))}
          </Flex>
        );
      })}
    </LibraryGroup>
  );
}
