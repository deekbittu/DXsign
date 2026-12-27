// Font family, weight and italic for the selected text layers. Families come from the
// bundled, uploaded and local fonts; a family the design uses but this computer lacks is
// listed as missing so it stays visible.
import { Flex, Item, Picker, ToggleButton } from '@adobe/react-spectrum';
import TextItalic from '@spectrum-icons/workflow/TextItalic';
import { useMemo } from 'react';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { ensureFamilyLoaded } from '../../fonts/addFonts';
import { familyWeights, fontFamilies, useFontStore } from '../../fonts/fontStore';
import { messages } from '../messages';
import { commitChange, sharedValue } from './selectionEdits';

const text = messages.textProperties;
const label = (field: string) => messages.commands.changeProperty(field);

function nearestWeight(weights: readonly number[], wanted: number): number {
  return weights.reduce(
    (best, weight) => (Math.abs(weight - wanted) < Math.abs(best - wanted) ? weight : best),
    weights[0] ?? wanted,
  );
}

function FamilyPicker({ nodes }: { readonly nodes: readonly TextNode[] }) {
  const faces = useFontStore((state) => state.faces);
  const family = sharedValue(nodes, (node) => node.fontFamily);
  const items = useMemo(() => {
    const families = fontFamilies(faces);
    const listed = family === null || families.includes(family) ? families : [family, ...families];
    return listed.map((name) => ({
      key: name,
      text: families.includes(name) ? name : text.missing(name),
    }));
  }, [faces, family]);
  return (
    <Picker
      label={text.font}
      selectedKey={family}
      placeholder={messages.properties.mixed}
      width="100%"
      items={items}
      onSelectionChange={(key) => {
        const fontFamily = String(key);
        void ensureFamilyLoaded(fontFamily);
        const weights = familyWeights(faces, fontFamily);
        commitChange(label(text.font), (node) =>
          node.type === 'text'
            ? { fontFamily, fontWeight: nearestWeight(weights, node.fontWeight) }
            : null,
        );
      }}
    >
      {(item) => <Item key={item.key}>{item.text}</Item>}
    </Picker>
  );
}

function WeightPicker({ nodes }: { readonly nodes: readonly TextNode[] }) {
  const faces = useFontStore((state) => state.faces);
  const family = sharedValue(nodes, (node) => node.fontFamily);
  const weight = sharedValue(nodes, (node) => node.fontWeight);
  const weights = family ? familyWeights(faces, family) : [];
  const options = weight !== null && !weights.includes(weight) ? [weight, ...weights] : weights;
  return (
    <Picker
      label={text.weight}
      selectedKey={weight === null ? null : String(weight)}
      placeholder={messages.properties.mixed}
      width="100%"
      minWidth={0}
      items={options.map((value) => ({
        key: String(value),
        text: text.weights[value] ?? String(value),
      }))}
      onSelectionChange={(key) => {
        const fontWeight = Number(key);
        commitChange(label(text.weight), (node) => (node.type === 'text' ? { fontWeight } : null));
      }}
    >
      {(item) => <Item key={item.key}>{item.text}</Item>}
    </Picker>
  );
}

export function TextFontFields({ nodes }: { readonly nodes: readonly TextNode[] }) {
  const italic = sharedValue(nodes, (node) => node.italic);
  return (
    <>
      <FamilyPicker nodes={nodes} />
      <Flex gap="size-100" alignItems="end">
        <WeightPicker nodes={nodes} />
        <ToggleButton
          aria-label={text.italic}
          isSelected={italic === true}
          onChange={(isSelected) => {
            commitChange(label(text.italic), (node) =>
              node.type === 'text' ? { italic: isSelected } : null,
            );
          }}
        >
          <TextItalic />
        </ToggleButton>
      </Flex>
    </>
  );
}
