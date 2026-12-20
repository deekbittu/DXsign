// Settings → Storage: how much space DXH Studio uses, and ways to free it.
import { useEffect, useState } from 'react';
import { AlertDialog, Button, DialogTrigger, Flex, Text } from '@adobe/react-spectrum';
import { getPlatform } from '../../platform/getPlatform';
import type { StorageUsage } from '../../platform/platformAdapter';
import { getProblemReporter, showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';
import { formatBytes } from './formatBytes';

const text = messages.settings;

async function readUsage(): Promise<StorageUsage | null> {
  try {
    return await getPlatform().storage.getUsage();
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Settings → Storage');
    return null;
  }
}

async function runStorageAction(action: () => Promise<void>, successText: string): Promise<void> {
  try {
    await action();
    showSuccessToast(successText);
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Settings → Storage');
  }
}

function RemoveAutosavesButton({ onDone }: { onDone: () => void }) {
  const confirm = text.removeAutosavesConfirm;
  return (
    <DialogTrigger>
      <Button variant="negative" style="outline">
        {text.removeAutosaves}
      </Button>
      <AlertDialog
        variant="destructive"
        title={confirm.title}
        primaryActionLabel={confirm.confirm}
        cancelLabel={confirm.cancel}
        onPrimaryAction={() =>
          void runStorageAction(() => getPlatform().recovery.clear(), text.autosavesRemoved).then(
            onDone,
          )
        }
      >
        {confirm.body}
      </AlertDialog>
    </DialogTrigger>
  );
}

export function StorageSettings() {
  const [usage, setUsage] = useState<StorageUsage | null | undefined>(undefined);
  const [refreshCount, setRefreshCount] = useState(0);
  const refresh = () => {
    setRefreshCount((count) => count + 1);
  };

  useEffect(() => {
    let isActive = true;
    void readUsage().then((result) => {
      if (isActive) setUsage(result);
    });
    return () => {
      isActive = false;
    };
  }, [refreshCount]);

  return (
    <Flex direction="column" gap="size-200" alignItems="start">
      {usage === undefined ? null : (
        <Text>
          {usage
            ? text.storageUsed(formatBytes(usage.usedBytes), formatBytes(usage.availableBytes))
            : text.storageUnknown}
        </Text>
      )}
      <Text>{text.removeAutosavesHelp}</Text>
      <RemoveAutosavesButton onDone={refresh} />
      <Button
        variant="secondary"
        onPress={() =>
          void runStorageAction(
            () => getPlatform().recentFiles.clear(),
            text.recentFilesCleared,
          ).then(refresh)
        }
      >
        {text.clearRecentFiles}
      </Button>
    </Flex>
  );
}
