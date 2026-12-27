// A small least-recently-used cache: holds at most `capacity` entries and drops the one
// used longest ago when full, so caches never grow without limit. `onEvict` frees values
// that hold memory outside JavaScript, such as CanvasKit images and paths.
export class LruCache<Key, Value> {
  private readonly entries = new Map<Key, Value>();

  constructor(
    private readonly capacity: number,
    private readonly onEvict?: (value: Value) => void,
  ) {}

  get(key: Key): Value | undefined {
    const value = this.entries.get(key);
    if (value === undefined) return undefined;
    this.entries.delete(key);
    this.entries.set(key, value);
    return value;
  }

  set(key: Key, value: Value): void {
    const previous = this.entries.get(key);
    if (previous !== undefined && previous !== value) this.onEvict?.(previous);
    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size <= this.capacity) return;
    const oldest = this.entries.keys().next();
    if (oldest.done) return;
    const evicted = this.entries.get(oldest.value);
    this.entries.delete(oldest.value);
    if (evicted !== undefined) this.onEvict?.(evicted);
  }

  /** Removes every entry, passing each to `onEvict`. */
  clear(): void {
    if (this.onEvict) for (const value of this.entries.values()) this.onEvict(value);
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }
}
