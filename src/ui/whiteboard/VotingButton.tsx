// Voting in the top bar: a button that opens the voting controls. Set who is voting and
// how many votes each person has, start voting (clicks then add votes to notes and
// shapes), see the results, end voting and clear the votes.
import {
  ActionButton,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogTrigger,
  Flex,
  Heading,
  NumberField,
  Text,
  TextField,
} from '@adobe/react-spectrum';
import CircleFilled from '@spectrum-icons/workflow/CircleFilled';
import { editCommand } from '../../document/commands/editCommand';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { runCommand } from '../../editor/tools/editorContext';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { votedElements, votesUsed, withoutAllVotes } from '../../whiteboard/voting/votes';
import { MAX_VOTES_EACH, useVotingStore } from '../../whiteboard/voting/votingStore';
import { messages } from '../messages';
import { VotingResults } from './VotingResults';

const text = messages.whiteboard.voting;

function startVoting() {
  const voting = useVotingStore.getState();
  if (voting.voter.trim() === '') voting.setVoter(useBoardStore.getState().authorName);
  voting.setActive(true);
  useEditorStore.getState().select([]);
  useEditorStore.getState().setTool('vote');
}

function endVoting() {
  useVotingStore.getState().setActive(false);
  useEditorStore.getState().setTool('move');
}

function clearVotes() {
  runCommand(editCommand(messages.commands.clearVotes, withoutAllVotes));
}

function VotesLeft() {
  const { voter, votesEach } = useVotingStore();
  const used = useDocumentStore((state) => votesUsed(selectVisibleDocument(state), voter.trim()));
  if (voter.trim() === '') return <Text>{text.needName}</Text>;
  const left = Math.max(0, votesEach - used);
  return <Text>{left === 0 ? text.outOfVotes : `${text.votesLeft(left)}. ${text.hint}`}</Text>;
}

function VotingControls() {
  const voting = useVotingStore();
  const hasVotes = useDocumentStore(
    (state) => votedElements(selectVisibleDocument(state)).length > 0,
  );
  return (
    <Flex direction="column" gap="size-150">
      <TextField label={text.votingAs} value={voting.voter} onChange={voting.setVoter} />
      <NumberField
        label={text.votesEach}
        value={voting.votesEach}
        minValue={1}
        maxValue={MAX_VOTES_EACH}
        onChange={(count) => {
          if (Number.isInteger(count)) voting.setVotesEach(count);
        }}
      />
      {voting.active ? <VotesLeft /> : null}
      <ButtonGroup>
        <Button
          variant={voting.active ? 'primary' : 'accent'}
          onPress={voting.active ? endVoting : startVoting}
        >
          {voting.active ? text.end : text.start}
        </Button>
        <Button variant="secondary" isDisabled={!hasVotes} onPress={clearVotes}>
          {text.clear}
        </Button>
      </ButtonGroup>
      <VotingResults />
    </Flex>
  );
}

export function VotingButton() {
  return (
    <DialogTrigger type="popover" placement="bottom end">
      <ActionButton isQuiet aria-label={text.open}>
        <CircleFilled />
      </ActionButton>
      <Dialog size="S">
        <Heading>{text.title}</Heading>
        <Content>
          <VotingControls />
        </Content>
      </Dialog>
    </DialogTrigger>
  );
}
