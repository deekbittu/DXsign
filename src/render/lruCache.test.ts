// Checks that the cache keeps recently used entries and stays within its capacity.
import { LruCache } from './lruCache';

describe('LruCache', () => {
  it('drops the entry used longest ago when full', () => {
    const cache = new LruCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(2);
  });
});
