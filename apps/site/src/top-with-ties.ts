/** A list that ends at a number of places, and what shares the place at the edge. */
export type TopWithTies<T> = {
  shown: T[]
  /** The items at the edge when they are too many to show, with their count. */
  tied?: undefined | { count: number; items: T[] }
}

/**
 * The top of `items`, which are sorted by their count from high to low, as the page Gegevens
 * tonen has it: the first `places`, and the items that were counted as often as the last of
 * them when those are together at most `tiesAtMost`. A larger group is left out of the list,
 * to be said in words. A list of no more than `places` items is whole.
 */
export function topWithTies<T>(
  items: readonly T[],
  countOf: (item: T) => number,
  places = 5,
  tiesAtMost = 3,
): TopWithTies<T> {
  const last = items[places - 1]

  if (last === undefined || items.length === places) {
    return { shown: [...items] }
  }

  const edge = countOf(last)
  const tied = items.filter((item) => countOf(item) === edge)

  return tied.length <= tiesAtMost
    ? { shown: items.filter((item) => countOf(item) >= edge) }
    : { shown: items.filter((item) => countOf(item) > edge), tied: { count: edge, items: tied } }
}
