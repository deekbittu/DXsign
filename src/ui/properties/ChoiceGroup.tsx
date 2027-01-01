// A row of quiet toggle buttons where exactly one is chosen, with icons or text. Used for
// text alignment, Auto Layout direction and similar small choices.
import { ActionGroup, Item, Text } from '@adobe/react-spectrum';
import type { ReactElement } from 'react';

interface ChoiceGroupProps<Key extends string> {
  readonly label: string;
  readonly value: Key | null;
  readonly choices: Readonly<Record<Key, string>>;
  readonly icons?: Readonly<Record<Key, ReactElement>>;
  readonly onChange: (value: Key) => void;
  /** Extra class for groups that need tighter buttons to fit on one row. */
  readonly className?: string;
}

export function ChoiceGroup<Key extends string>({
  label,
  value,
  choices,
  icons,
  onChange,
  className,
}: ChoiceGroupProps<Key>) {
  const keys = Object.keys(choices) as Key[];
  return (
    <ActionGroup
      aria-label={label}
      selectionMode="single"
      disallowEmptySelection
      isQuiet
      density="compact"
      {...(className ? { UNSAFE_className: className } : {})}
      buttonLabelBehavior={icons ? 'hide' : 'show'}
      selectedKeys={value ? [value] : []}
      onSelectionChange={(selected) => {
        if (selected === 'all') return;
        const [key] = [...selected];
        const match = keys.find((option) => option === key);
        if (match) onChange(match);
      }}
    >
      {keys.map((key) => (
        <Item key={key} aria-label={choices[key]}>
          {icons ? icons[key] : null}
          <Text>{choices[key]}</Text>
        </Item>
      ))}
    </ActionGroup>
  );
}
