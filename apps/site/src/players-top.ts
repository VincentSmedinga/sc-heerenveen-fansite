import type { TopScorersTableRow } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'

/** How many places a small card of the page Spelers shows. */
export const topPlaces = 3

/** From this many players on one place the line says how many, and names nobody. */
const namelessFrom = 3

/** The first three places of a list of places; a place with several players is one place. */
export const firstPlaces = (rows: readonly TopScorersTableRow[]) => rows.slice(0, topPlaces)

/** Whether a place has too many players to name them: the line then reads "4 spelers". */
export const isCrowded = (row: Pick<TopScorersTableRow, 'players'>) => row.players.length >= namelessFrom

/** The words of a crowded place: "4 spelers". */
export const crowdedLabel = (row: Pick<TopScorersTableRow, 'players'>) => `${row.players.length} spelers`

/**
 * What both cards De nul gehouden say of a season without a clean sheet. A season that is over
 * (`over`, such as "1991/92") gets none any more; the current one does not have one yet.
 */
export const noCleanSheetSentence = (over?: string) =>
  over === undefined ? 'Nog niet de nul gehouden dit seizoen.' : `In ${over} hebben we de nul niet gehouden.`

/**
 * The sentence of both cards De nul gehouden of a season, in two parts so the small card can
 * bold the number: `count` ("7 keer") and what follows it, "de nul gehouden in 13 wedstrijden".
 * The lists Thuis and Uit under it name the matches (see `CleanSheetLists`). Without a clean
 * sheet there is no `count` and the sentence says so (see `noCleanSheetSentence`; `over` is the
 * season when it is over).
 */
export function cleanSheetsSentence(
  { played, sheets }: { played: number; sheets: number },
  over?: string,
): { count?: string; rest: string } {
  if (sheets === 0) {
    return { rest: noCleanSheetSentence(over) }
  }

  return {
    count: `${formatNumber(sheets)} keer`,
    rest: `de nul gehouden in ${formatNumber(played)} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}`,
  }
}
