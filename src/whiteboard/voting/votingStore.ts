// The voting session, kept in the app and not in files: whether voting is on, who is
// voting ("Voting as", starting from the name in Settings) and how many votes each
// person has. The votes themselves are saved on the elements (`votes`).
import { create } from 'zustand';
import { useEditorStore } from '../../editor/editorStore';

export const DEFAULT_VOTES_EACH = 3;
export const MAX_VOTES_EACH = 20;

interface VotingState {
  active: boolean;
  voter: string;
  votesEach: number;
  setVoter: (voter: string) => void;
  setVotesEach: (votesEach: number) => void;
  setActive: (active: boolean) => void;
}

export const useVotingStore = create<VotingState>()((set) => ({
  active: false,
  voter: '',
  votesEach: DEFAULT_VOTES_EACH,
  setVoter: (voter) => {
    set({ voter });
  },
  setVotesEach: (votesEach) => {
    set({ votesEach });
  },
  setActive: (active) => {
    set({ active });
  },
}));

/**
 * Ends voting when another tool is picked, so clicks go back to selecting. Returns a
 * function that stops watching.
 */
export function endVotingWithTool(): () => void {
  return useEditorStore.subscribe((state, previous) => {
    if (previous.tool === 'vote' && state.tool !== 'vote')
      useVotingStore.getState().setActive(false);
  });
}
