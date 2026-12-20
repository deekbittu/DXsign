// Checks plain-language times such as "2 minutes ago".
import { formatTimeAgo } from './formatTimeAgo';

const NOW = new Date('2026-12-20T10:00:00Z');

describe('formatTimeAgo', () => {
  it('uses the largest sensible unit', () => {
    expect(formatTimeAgo(new Date('2026-12-20T09:58:00Z'), NOW)).toMatch(/2 minutes ago/);
    expect(formatTimeAgo(new Date('2026-12-20T07:00:00Z'), NOW)).toMatch(/3 hours ago/);
    expect(formatTimeAgo(new Date('2026-12-18T10:00:00Z'), NOW)).toMatch(/2 days ago/);
    expect(formatTimeAgo(new Date('2026-12-20T09:59:50Z'), NOW)).toMatch(/10 seconds ago/);
  });
});
