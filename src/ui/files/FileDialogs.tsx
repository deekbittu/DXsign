// Shows whichever file dialog is open.
import { DialogContainer } from '@adobe/react-spectrum';
import { OpenProblemDialog } from './OpenProblemDialog';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { useFileDialogStore } from './fileDialogStore';

export function FileDialogs() {
  const dialog = useFileDialogStore((state) => state.dialog);
  const closeDialog = useFileDialogStore((state) => state.closeDialog);
  return (
    <DialogContainer onDismiss={closeDialog}>
      {dialog?.kind === 'unsaved' ? (
        <UnsavedChangesDialog
          documentName={dialog.documentName}
          proceed={dialog.proceed}
          discard={dialog.discard}
          close={closeDialog}
        />
      ) : null}
      {dialog?.kind === 'openProblem' ? (
        <OpenProblemDialog
          fileName={dialog.fileName}
          problemKey={dialog.key}
          where={dialog.where}
          details={dialog.details}
          close={closeDialog}
        />
      ) : null}
    </DialogContainer>
  );
}
