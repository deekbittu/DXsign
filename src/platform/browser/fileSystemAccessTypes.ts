// Type declarations for the parts of the File System Access API that DXH Studio uses.
// TypeScript's DOM library does not include the file picker functions yet.

export interface PickerAcceptType {
  description: string;
  accept: Record<string, string[]>;
}

export interface OpenFilePickerOptions {
  types?: PickerAcceptType[];
  excludeAcceptAllOption?: boolean;
  multiple?: boolean;
}

export interface SaveFilePickerOptions {
  types?: PickerAcceptType[];
  excludeAcceptAllOption?: boolean;
  suggestedName?: string;
}

export interface WindowWithFilePickers {
  showOpenFilePicker(options?: OpenFilePickerOptions): Promise<FileSystemFileHandle[]>;
  showSaveFilePicker(options?: SaveFilePickerOptions): Promise<FileSystemFileHandle>;
}

export interface HandlePermissions {
  queryPermission(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}

/** True when this browser offers the open and save file pickers (Chrome, Edge). */
export function hasFilePickers(target: object): target is WindowWithFilePickers {
  return 'showOpenFilePicker' in target && 'showSaveFilePicker' in target;
}

export function hasHandlePermissions(handle: object): handle is HandlePermissions {
  return 'queryPermission' in handle && 'requestPermission' in handle;
}
