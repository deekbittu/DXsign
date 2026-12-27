// Checks the list helpers used by the fill, stroke and effect sections.
import { removeAt, replaceAt, updateAt } from './listEdits';

describe('list edits', () => {
  const list: readonly string[] = ['a', 'b', 'c'];

  it('replaces, removes and updates one item, leaving the original list alone', () => {
    expect(replaceAt(list, 1, 'x')).toEqual(['a', 'x', 'c']);
    expect(removeAt(list, 0)).toEqual(['b', 'c']);
    expect(updateAt(list, 2, (item) => item.toUpperCase())).toEqual(['a', 'b', 'C']);
    expect(list).toEqual(['a', 'b', 'c']);
  });
});
