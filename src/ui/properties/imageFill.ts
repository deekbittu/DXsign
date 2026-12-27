// Lets the user pick an image and use it as a fill of the selected layers. The image is
// embedded in the document as an asset; adding it and using it is one undo step.
import { addAssetCommand } from '../../document/commands/addAsset';
import { combineCommands } from '../../document/commands/combineCommands';
import { createId } from '../../document/createId';
import type { DxhAsset } from '../../document/documentModel';
import type { DxhNode, ImagePaint } from '../../document/nodes/nodeTypes';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast } from '../feedback/problems';
import { messages } from '../messages';
import { bytesToBase64, detectImageType, MAX_IMAGE_BYTES } from '../../io/import/imageBytes';
import { replaceAt } from './listEdits';
import { commitCommand, selectedChangesCommand } from './selectionEdits';

const IMAGE_PICKER = {
  description: messages.properties.imagePickerDescription,
  extensions: ['.png', '.jpg', '.jpeg', '.webp'],
  mimeType: 'image/*',
} as const;

async function pickImageAsset(): Promise<DxhAsset | null> {
  const file = await getPlatform().files.openBinaryFile(IMAGE_PICKER);
  if (!file) return null;
  const mimeType = detectImageType(file.bytes);
  if (!mimeType || file.bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(`${file.name} is not a supported image under the size limit`);
  }
  return { id: createId('asset'), name: file.name, mimeType, data: bytesToBase64(file.bytes) };
}

function imagePaint(assetId: string): ImagePaint {
  return { type: 'image', assetId, scaleMode: 'fill', opacity: 1, visible: true };
}

/** Uses the image as fill number `index`, or adds it on top when `index` is null. */
function withImage(node: DxhNode, assetId: string, index: number | null): Partial<DxhNode> {
  const fill = imagePaint(assetId);
  const current = node.fills[index ?? -1];
  if (index === null || !current) return { fills: [...node.fills, fill] };
  const keepFit = current.type === 'image' ? { scaleMode: current.scaleMode } : {};
  return { fills: replaceAt(node.fills, index, { ...fill, ...keepFit }) };
}

export async function chooseImageFill(index: number | null): Promise<void> {
  try {
    const asset = await pickImageAsset();
    if (!asset) return;
    const label = messages.commands.addImage;
    const useImage = selectedChangesCommand(label, (node) => withImage(node, asset.id, index));
    if (useImage) commitCommand(combineCommands(label, [addAssetCommand(label, asset), useImage]));
  } catch (error) {
    showProblemToast(getProblemReporter().report('imageUnreadable', error, 'Image fill'));
  }
}
