// Command that adds an asset, such as an image used by a fill, to the document.
import type { DxhAsset } from '../documentModel';
import type { Command } from './command';

export function addAssetCommand(label: string, asset: DxhAsset): Command {
  return {
    label,
    do: (document) => ({ ...document, assets: { ...document.assets, [asset.id]: asset } }),
    undo: (document) => ({
      ...document,
      assets: Object.fromEntries(Object.entries(document.assets).filter(([id]) => id !== asset.id)),
    }),
  };
}
