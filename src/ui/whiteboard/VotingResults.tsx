// Voting results: the voted notes and shapes, most votes first, each with its count.
import { Flex, Heading, Text } from '@adobe/react-spectrum';
import { useShallow } from 'zustand/react/shallow';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { votedElements } from '../../whiteboard/voting/votes';
import { messages } from '../messages';

const text = messages.whiteboard.voting;
const MAX_RESULTS = 10;

export function VotingResults() {
  const results = useDocumentStore(
    useShallow((state) =>
      votedElements(selectVisibleDocument(state))
        .slice(0, MAX_RESULTS)
        .map((element) => `${element.name}\u0000${String(element.votes?.length ?? 0)}`),
    ),
  );
  return (
    <Flex direction="column" gap="size-50">
      <Heading level={4} margin={0}>
        {text.results}
      </Heading>
      {results.length === 0 ? <Text>{text.noVotes}</Text> : null}
      {results.map((row, index) => {
        const [name = '', count = '0'] = row.split('\u0000');
        return (
          <Flex key={`${String(index)}-${name}`} justifyContent="space-between" gap="size-100">
            <Text>{name}</Text>
            <Text>{text.voteCount(Number(count))}</Text>
          </Flex>
        );
      })}
    </Flex>
  );
}
