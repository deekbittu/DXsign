// The Settings dialog with its three sections, opened from a gear button.
import {
  ActionButton,
  Content,
  Dialog,
  DialogTrigger,
  Divider,
  Heading,
} from '@adobe/react-spectrum';
import Settings from '@spectrum-icons/workflow/Settings';
import { messages } from '../messages';
import { lazy, Suspense } from 'react';

const text = messages.settings;

// Settings load only when opened, keeping the start screen fast.
const SettingsTabs = lazy(() =>
  import('./SettingsTabs').then((module) => ({ default: module.SettingsTabs })),
);

export function SettingsButton() {
  return (
    <DialogTrigger type="modal" isDismissable>
      <ActionButton isQuiet aria-label={text.open}>
        <Settings />
      </ActionButton>
      <Dialog size="L">
        <Heading>{text.title}</Heading>
        <Divider />
        <Content>
          <Suspense fallback={null}>
            <SettingsTabs />
          </Suspense>
        </Content>
      </Dialog>
    </DialogTrigger>
  );
}
