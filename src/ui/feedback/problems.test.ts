// Checks that a new success toast replaces the previous one instead of queuing behind it.
import { showSuccessToast } from './problems';

const toasts = vi.hoisted(() => ({ positive: vi.fn() }));
vi.mock('@adobe/react-spectrum', () => ({ ToastQueue: toasts }));

describe('showSuccessToast', () => {
  it('closes the previous success toast before showing the next', () => {
    const closeFirst = vi.fn();
    toasts.positive.mockReturnValueOnce(closeFirst).mockReturnValueOnce(vi.fn());
    showSuccessToast('Saved Poster.dxh.');
    expect(closeFirst).not.toHaveBeenCalled();
    showSuccessToast('Saved Poster.dxh.');
    expect(closeFirst).toHaveBeenCalledTimes(1);
    expect(toasts.positive).toHaveBeenCalledTimes(2);
  });
});
