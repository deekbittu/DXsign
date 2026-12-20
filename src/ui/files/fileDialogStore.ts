// The file dialog that is open, if any: "save your changes first?" or a problem opening a file.
import { create } from 'zustand';
import type { ReadProblemDescription } from '../../io/describeReadProblem';
import type { ProblemKey } from '../messages';

export type FileDialog =
  | {
      readonly kind: 'unsaved';
      readonly documentName: string;
      readonly proceed: () => Promise<void>;
    }
  | {
      readonly kind: 'openProblem';
      readonly fileName: string;
      readonly key: ProblemKey;
      readonly where: string;
      readonly details: string;
    };

interface FileDialogState {
  dialog: FileDialog | null;
  openDialog: (dialog: FileDialog) => void;
  closeDialog: () => void;
}

export const useFileDialogStore = create<FileDialogState>()((set) => ({
  dialog: null,
  openDialog: (dialog) => {
    set({ dialog });
  },
  closeDialog: () => {
    set({ dialog: null });
  },
}));

export function openProblemDialog(
  fileName: string,
  description: ReadProblemDescription,
  details: string,
) {
  useFileDialogStore.getState().openDialog({
    kind: 'openProblem',
    fileName,
    key: description.key,
    where: description.where,
    details,
  });
}
