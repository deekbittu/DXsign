// Top-bar button that plays the prototype, starting at the selected screen.
import { ActionButton, Tooltip, TooltipTrigger } from '@adobe/react-spectrum';
import Play from '@spectrum-icons/workflow/Play';
import { startPresentation } from '../../prototype/player/startPresentation';
import { messages } from '../messages';

export function PresentButton() {
  return (
    <TooltipTrigger>
      <ActionButton isQuiet aria-label={messages.prototype.present} onPress={startPresentation}>
        <Play />
      </ActionButton>
      <Tooltip>{messages.prototype.present}</Tooltip>
    </TooltipTrigger>
  );
}
