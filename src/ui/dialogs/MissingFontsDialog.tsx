// Shown after opening a design that uses fonts this computer doesn't have. Each missing
// family can be replaced by an available one (one undo step for all), or kept: kept text
// is drawn in IBM Plex Sans and keeps its font name, so it looks right where the font is.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Grid,
  Heading,
  Item,
  Picker,
  Text,
} from '@adobe/react-spectrum';
import { useMemo, useState } from 'react';
import { useDocumentStore } from '../../document/documentStore';
import { fontFamilies, useFontStore } from '../../fonts/fontStore';
import { missingFamilies, replaceFamiliesCommand } from '../../fonts/missingFonts';
import { FALLBACK_FAMILY } from '../../render/text/fontLibrary';
import { runCommand } from '../../editor/tools/editorContext';
import { messages } from '../messages';

const text = messages.missingFonts;

function useMissingFamilies(): { missing: string[]; available: string[] } {
  const document = useDocumentStore((state) => state.history.document);
  const faces = useFontStore((state) => state.faces);
  return useMemo(() => {
    const available = fontFamilies(faces);
    if (available.length === 0) return { missing: [], available };
    return { missing: missingFamilies(document, new Set(available)), available };
  }, [document, faces]);
}

interface ReplacementPickerProps {
  readonly family: string;
  readonly available: readonly string[];
  readonly value: string;
  readonly onChange: (family: string) => void;
}

function ReplacementPicker({ family, available, value, onChange }: ReplacementPickerProps) {
  return (
    <Picker
      aria-label={text.replacementFor(family)}
      selectedKey={value}
      items={available.map((name) => ({ name }))}
      onSelectionChange={(key) => {
        onChange(String(key));
      }}
    >
      {(item) => <Item key={item.name}>{item.name}</Item>}
    </Picker>
  );
}

interface ContentProps {
  readonly missing: readonly string[];
  readonly available: readonly string[];
  readonly onClose: () => void;
}

function MissingFontsContent({ missing, available, onClose }: ContentProps) {
  const [choices, setChoices] = useState<ReadonlyMap<string, string>>(
    () => new Map(missing.map((family) => [family, FALLBACK_FAMILY])),
  );
  const replace = () => {
    runCommand(replaceFamiliesCommand(text.replaceCommand, choices));
    onClose();
  };
  return (
    <Dialog size="M">
      <Heading>{text.title}</Heading>
      <Divider />
      <Content>
        <Text>{text.explanation}</Text>
        <Grid columns={['1fr', '1fr']} gap="size-150" alignItems="center" marginTop="size-200">
          {missing.flatMap((family) => [
            <Text key={`${family}-name`}>{family}</Text>,
            <ReplacementPicker
              key={`${family}-choice`}
              family={family}
              available={available}
              value={choices.get(family) ?? FALLBACK_FAMILY}
              onChange={(next) => {
                setChoices(new Map(choices).set(family, next));
              }}
            />,
          ])}
        </Grid>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={onClose}>
          {text.keep}
        </Button>
        <Button variant="accent" onPress={replace}>
          {text.replace}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function MissingFontsDialog() {
  const loadCount = useDocumentStore((state) => state.loadCount);
  const [dismissedAt, setDismissedAt] = useState(-1);
  const { missing, available } = useMissingFamilies();
  const close = () => {
    setDismissedAt(loadCount);
  };
  const isOpen = missing.length > 0 && dismissedAt !== loadCount;
  return (
    <DialogContainer onDismiss={close}>
      {isOpen ? (
        <MissingFontsContent
          key={missing.join('|')}
          missing={missing}
          available={available}
          onClose={close}
        />
      ) : null}
    </DialogContainer>
  );
}
