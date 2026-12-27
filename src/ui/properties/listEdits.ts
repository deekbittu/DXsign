// Small helpers for editing lists of fills, strokes and effects without changing the
// original list, so every edit can be undone.

export function replaceAt<Item>(list: readonly Item[], index: number, item: Item): Item[] {
  return list.map((current, position) => (position === index ? item : current));
}

export function removeAt<Item>(list: readonly Item[], index: number): Item[] {
  return list.filter((_, position) => position !== index);
}

export function updateAt<Item>(
  list: readonly Item[],
  index: number,
  update: (item: Item) => Item,
): Item[] {
  return list.map((current, position) => (position === index ? update(current) : current));
}
