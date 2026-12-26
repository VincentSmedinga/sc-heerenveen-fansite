import { formatNumber } from '@fansite/design-system/number'

// The one rule for a list that stops at a place (#2611), for every top five of the site:
// see the rule on a shared place in showing-data.mdx.

/** How many places a top five has. */
export const topFivePlaces = 5

/** The largest group on one place that may take a list over its number of places. */
const namesOnTheEdge = 3

/** What a cut ranking shows, and the group on the edge that it leaves to a sentence. */
export type TopCut<T> = { left: T[]; shown: T[] }

/**
 * Cuts a ranking after `places` places. `items` are in the order of the places. A group that
 * shares a place and takes the list over `places` names stays when it has at most three names;
 * a larger one is `left` out, for a sentence (`restSentence`). An item is one name, or as many
 * as `namesOf` says. When the first group is left out, `shown` is empty.
 */
export function cutTopPlaces<T>(
  items: readonly T[],
  placeOf: (item: T) => number,
  { namesOf = () => 1, places = topFivePlaces }: { namesOf?: (item: T) => number; places?: number } = {},
): TopCut<T> {
  const shown: T[] = []
  let names = 0

  for (let from = 0; from < items.length;) {
    const place = placeOf(items[from]!)

    if (place > places) {
      break
    }

    let to = from + 1

    while (to < items.length && placeOf(items[to]!) === place) {
      to += 1
    }

    const group = items.slice(from, to)
    const size = group.reduce((sum, item) => sum + namesOf(item), 0)

    if (names + size > places && size > namesOnTheEdge) {
      return { left: group, shown }
    }

    shown.push(...group)
    names += size
    from = to
  }

  return { left: [], shown }
}

/** A number with its word, such as `één doelpunt` or `4 doelpunten`. */
export const amountOf = (count: number, one: string, many: string) =>
  count === 1 ? `één ${one}` : `${formatNumber(count)} ${many}`

/**
 * The sentence for the names a cut list leaves out, such as `en 8 spelers met één kaart`. It
 * has no "en" when nothing stands above it.
 */
export const restSentence = ({
  after,
  amount,
  count,
  noun = 'spelers',
}: {
  /** Whether names stand above the sentence. */
  after: boolean
  /** What each of them has, such as `amountOf` gives it. */
  amount: string
  count: number
  noun?: string
}) => `${after ? 'en ' : ''}${formatNumber(count)} ${noun} met ${amount}`
