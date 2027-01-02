// Shown over the canvas while a board's page has nothing on it: says so, and adds a sticky
// note in the middle of the view or opens the templates. Pointer input outside the message
// still reaches the canvas, so the board's tools work as usual.
import { Button, ButtonGroup, View } from '@adobe/react-spectrum';
import { useTemplatesDialogStore } from './TemplatesDialog';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { useIsBoard } from '../../whiteboard/editing/boardMode';
import { addStickyInView } from '../../whiteboard/stickies/stickyActions';
import { EmptyState } from '../empty/EmptyState';
import { BoardIllustration } from '../empty/illustrations';
import { messages } from '../messages';

const text = messages.whiteboard.emptyBoard;

function usePageIsEmpty(): boolean {
  const pageId = useEditorStore((state) => state.currentPageId);
  return useDocumentStore((state) => {
    const page = selectVisibleDocument(state).pages.find((each) => each.id === pageId);
    return page !== undefined && page.childIds.length === 0;
  });
}

export function BoardEmptyState() {
  const isBoard = useIsBoard();
  const isEmpty = usePageIsEmpty();
  if (!isBoard || !isEmpty) return null;
  return (
    <View
      position="absolute"
      top="50%"
      left="50%"
      UNSAFE_style={{ transform: 'translate(-50%, -50%)' }}
    >
      <EmptyState
        illustration={<BoardIllustration />}
        title={text.title}
        next={
          <ButtonGroup>
            <Button variant="accent" onPress={addStickyInView}>
              {text.addSticky}
            </Button>
            <Button
              variant="secondary"
              onPress={() => {
                useTemplatesDialogStore.getState().setOpen(true);
              }}
            >
              {text.useTemplate}
            </Button>
          </ButtonGroup>
        }
      />
    </View>
  );
}
