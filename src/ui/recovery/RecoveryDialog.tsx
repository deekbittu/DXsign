// Offers to restore autosaved work when DXH Studio starts after a crash or a closed tab.
// An AlertDialog, because "Start fresh" permanently removes the saved copy.
import { useEffect, useState } from 'react';
import { AlertDialog, DialogContainer, Flex, Text } from '@adobe/react-spectrum';
import type { RecoverySnapshot } from '../../platform/platformAdapter';
import { messages } from '../messages';
import { formatTimeAgo } from './formatTimeAgo';
import { discardRecoveredWork, findRecoverableWork, restoreWork } from './recoveryActions';

export function RecoveryDialog() {
  const [snapshot, setSnapshot] = useState<RecoverySnapshot | null>(null);
  const text = messages.recovery;

  useEffect(() => {
    let isActive = true;
    void findRecoverableWork().then((found) => {
      if (isActive) setSnapshot(found);
    });
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <DialogContainer
      onDismiss={() => {
        setSnapshot(null);
      }}
      isDismissable={false}
    >
      {snapshot ? (
        <AlertDialog
          title={text.title}
          variant="confirmation"
          primaryActionLabel={text.restore}
          secondaryActionLabel={text.startFresh}
          onPrimaryAction={() => void restoreWork(snapshot)}
          onSecondaryAction={() => void discardRecoveredWork()}
        >
          <Flex direction="column" gap="size-100">
            <Text>{text.body(formatTimeAgo(new Date(snapshot.savedAt)))}</Text>
            <Text>{text.namedBody(snapshot.documentName)}</Text>
            <Text>{text.startFreshNote}</Text>
          </Flex>
        </AlertDialog>
      ) : null}
    </DialogContainer>
  );
}
